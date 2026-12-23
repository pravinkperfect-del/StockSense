from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.db import get_db
from app.models.models import Product, Movement, DashboardSnapshot
from app.services import inventory as inv
from datetime import date
from app.schemas.schemas import ProductIn, MovementIn

router = APIRouter(prefix="/api")

def find(db, pid, lock=False):
    q = db.query(Product).filter(Product.id == pid)
    p = (q.with_for_update() if lock else q).first()
    if not p: raise HTTPException(404, "Product not found")
    return p

def save(db, data, p):
    if db.query(Product).filter(Product.sku == data.sku, Product.id != p.id).first():
        raise HTTPException(409, "SKU already exists")
    for k, v in data.model_dump().items(): setattr(p, k, v)
    db.add(p); db.commit()
    return inv.product_out(p)

@router.get("/products")
def products(db: Session = Depends(get_db)):
    return [inv.product_out(p) for p in db.query(Product).order_by(Product.id)]

@router.post("/products", status_code=201)
def add(data: ProductIn, db: Session = Depends(get_db)):
    return save(db, data, Product())

@router.put("/products/{pid}")
def update(pid: int, data: ProductIn, db: Session = Depends(get_db)):
    return save(db, data, find(db, pid))

@router.delete("/products/{pid}", status_code=204)
def delete(pid: int, db: Session = Depends(get_db)):
    p = find(db, pid)
    db.query(Movement).filter(Movement.product_id == pid).delete()
    db.delete(p); db.commit()

def move(db, data, kind):
    p = find(db, data.product_id, lock=True)
    if kind == "sale" and data.quantity > p.stock:
        raise HTTPException(400, "Not enough stock")
    p.stock += -data.quantity if kind == "sale" else data.quantity
    db.add(Movement(product_id=p.id, type=kind, quantity=data.quantity)); db.commit()
    return inv.product_out(p)

@router.get("/sales")
def sales_records(db: Session = Depends(get_db)):
    rows = (db.query(Movement, Product).join(Product, Product.id == Movement.product_id)
            .filter(Movement.type == "sale").order_by(Movement.created_at.desc()))
    return [{"id": m.id, "name": p.name, "sku": p.sku, "quantity": m.quantity,
             "created_at": m.created_at.isoformat()} for m, p in rows]

@router.post("/sales", status_code=201)
def sale(data: MovementIn, db: Session = Depends(get_db)):
    return move(db, data, "sale")

@router.post("/restock", status_code=201)
def restock(data: MovementIn, db: Session = Depends(get_db)):
    return move(db, data, "restock")

@router.get("/alerts")
def alerts(db: Session = Depends(get_db)):
    return [inv.product_out(p) for p in db.query(Product) if inv.status(p) != "In Stock"]

@router.get("/forecast/{pid}")
def forecast(pid: int, db: Session = Depends(get_db)):
    return inv.forecast(db, find(db, pid))

@router.get("/recommendations")
def recommendations(db: Session = Depends(get_db)):
    rows = [inv.forecast(db, p) for p in db.query(Product)]
    return sorted([r for r in rows if r["reorder_quantity"]], key=lambda r: r["days_of_stock_left"] or 0)

@router.get("/dashboard")
def dashboard(db: Session = Depends(get_db)):
    from datetime import date, datetime, timedelta

    items = db.query(Product).all()
    now = datetime.now()
    keys = inv.month_keys(6) + [(now.year, now.month)]
    sales = inv.monthly(db, "sale", keys)

    after = db.query(Movement).all()

    # Existing chart calculation
    stock = [
        sum(p.stock for p in items) + sum(
            m.quantity if m.type == "sale" else -m.quantity
            for m in after
            if (m.created_at.year, m.created_at.month) > k
        )
        for k in keys
    ]

    sold = {
        p.id: sum(inv.monthly(db, "sale", keys[-3:], p.id))
        for p in items
    }

    ranked = [
        {"name": p.name, "sold_last_3_months": sold[p.id]}
        for p in sorted(items, key=lambda p: -sold[p.id])
    ]

    # Current dashboard values
    total_products = len(items)
    inventory_value = sum(p.price * p.stock for p in items)
    products_sold = sum(
        m.quantity for m in after if m.type == "sale"
    )
    low_stock_items = sum(
        inv.status(p) != "In Stock" for p in items
    )

    # Calculate current and previous month
    today = date.today()
    month_start = today.replace(day=1)
    previous_month_start = (
        month_start - timedelta(days=1)
    ).replace(day=1)

    current_start = datetime.combine(month_start, datetime.min.time())
    next_month_start = datetime.combine(
        (month_start.replace(day=28) + timedelta(days=4)).replace(day=1),
        datetime.min.time()
    )
    previous_start = datetime.combine(
        previous_month_start, datetime.min.time()
    )

    current_month_sales = sum(
        m.quantity for m in after
        if m.type == "sale"
        and current_start <= m.created_at < next_month_start
    )

    previous_month_sales = sum(
        m.quantity for m in after
        if m.type == "sale"
        and previous_start <= m.created_at < current_start
    )

    # Save or update today's snapshot
    snapshot = db.query(DashboardSnapshot).filter(
        DashboardSnapshot.snapshot_date == today
    ).first()

    if snapshot:
        snapshot.total_products = total_products
        snapshot.inventory_value = inventory_value
        snapshot.low_stock_items = low_stock_items
    else:
        snapshot = DashboardSnapshot(
            snapshot_date=today,
            total_products=total_products,
            inventory_value=inventory_value,
            low_stock_items=low_stock_items
        )
        db.add(snapshot)

    db.commit()

    # Get the latest snapshot from the previous month
    previous_snapshot = db.query(DashboardSnapshot).filter(
        DashboardSnapshot.snapshot_date >= previous_month_start,
        DashboardSnapshot.snapshot_date < month_start
    ).order_by(
        DashboardSnapshot.snapshot_date.desc()
    ).first()

    # Calculate percentage change
    def percentage_change(current, previous):
        if previous is None or previous == 0:
            return None
        return round(((current - previous) / previous) * 100, 1)

    changes = {
        "total_products": percentage_change(
            total_products,
            previous_snapshot.total_products if previous_snapshot else None
        ),
        "inventory_value": percentage_change(
            inventory_value,
            previous_snapshot.inventory_value if previous_snapshot else None
        ),
        "products_sold": percentage_change(
            current_month_sales,
            previous_month_sales
        ),
        "low_stock_items": percentage_change(
            low_stock_items,
            previous_snapshot.low_stock_items if previous_snapshot else None
        )
    }

    return {
        "total_products": total_products,
        "inventory_value": inventory_value,
        "products_sold": products_sold,
        "low_stock_items": low_stock_items,
        "changes": changes,
        "chart": [
            {
                "month": f"{y}-{m:02}",
                "sales": s,
                "stock": t
            }
            for (y, m), s, t in zip(keys, sales, stock)
        ],
        "fast_selling": ranked[:3],
        "slow_moving": ranked[::-1][:3]
    }