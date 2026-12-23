"""Loads sales_data.csv into StockSense. WARNING: replaces all products and sales."""
import csv
from datetime import datetime
from pathlib import Path
from app.database.db import Base, engine, SessionLocal
from app.models.models import Product, Movement

rows = list(csv.DictReader(open(Path(__file__).with_name("sales_data.csv"), encoding="utf-8")))
months = sorted({r["date"][:7] for r in rows})

Base.metadata.create_all(engine)
with SessionLocal.begin() as db:
    db.query(Movement).delete()
    db.query(Product).delete()
    skus = {}
    for r in rows:
        skus.setdefault(r["sku"], []).append(r)
    for i, (sku, sales) in enumerate(skus.items()):
        daily = sum(int(r["quantity"]) for r in sales) / (len(months) * 30)
        # The file has no stock levels: these are assumed, 3 to 45 days of cover
        cover = [3, 6, 20, 30, 45][i % 5]
        p = Product(name=sales[0]["name"][:120], sku=sku, category="Other", price=float(sales[0]["price"]),
                    stock=round(daily * cover), reorder_level=round(daily * 7))
        db.add(p); db.flush()
        db.add_all(Movement(product_id=p.id, type="sale", quantity=int(r["quantity"]),
                            created_at=datetime.fromisoformat(r["date"] + "T12:00")) for r in sales)
print(f"Imported {len(skus)} products and {len(rows)} daily sales")
