from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.db import get_db
from app.models.models import Product, Movement
from app.schemas.schemas import ProductIn, MovementIn
from app.services import inventory as inv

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
    items = db.query(Product).all()
    now = datetime.now()
    keys = inv.month_keys(6) + [(now.year, now.month)]
    sales = inv.monthly(db, "sale", keys)
    # rebuild month-end stock by walking back from today's stock
    after = db.query(Movement).all()
    stock = [sum(p.stock for p in items) + sum(
        m.quantity if m.type == "sale" else -m.quantity
        for m in after if (m.created_at.year, m.created_at.month) > k) for k in keys]
    sold = {p.id: sum(inv.monthly(db, "sale", keys[-3:], p.id)) for p in items}
    ranked = [{"name": p.name, "sold_last_3_months": sold[p.id]} for p in sorted(items, key=lambda p: -sold[p.id])]
    return {"total_products": len(items),
            "inventory_value": sum(p.price * p.stock for p in items),
            "products_sold": sum(m.quantity for m in after if m.type == "sale"),
            "low_stock_items": sum(inv.status(p) != "In Stock" for p in items),
            "chart": [{"month": f"{y}-{m:02}", "sales": s, "stock": t} for (y, m), s, t in zip(keys, sales, stock)],
            "fast_selling": ranked[:3], "slow_moving": ranked[::-1][:3]}
