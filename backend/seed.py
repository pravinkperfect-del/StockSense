"""Demo data. WARNING: drops and recreates the StockSense tables."""
from datetime import datetime
from app.database.db import Base, engine, SessionLocal
from app.models.models import Product, Movement
from app.services.inventory import month_keys

Base.metadata.drop_all(engine); Base.metadata.create_all(engine)
db = SessionLocal()
rows = [("Wireless Headphones","Electronics",2499,145,[60,65,70,72,78,85]),
        ("Smart Watch Pro","Electronics",4999,12,[50,70,90,100,120,135]),
        ("Office Chair","Furniture",5499,86,[20,18,15,12,10,8]),
        ("Mechanical Keyboard","Accessories",3299,5,[30,32,35,33,38,40]),
        ("USB-C Hub","Accessories",1299,64,[40,42,41,45,44,46])]
for i, (name, cat, price, stock, sales) in enumerate(rows, 1):
    p = Product(name=name, sku=f"PRD-{i:03}", category=cat, price=price, stock=stock, reorder_level=15 if stock == 12 else 10)
    db.add(p); db.flush()
    for (y, m), q in zip(month_keys(6), sales):
        db.add(Movement(product_id=p.id, type="sale", quantity=q, created_at=datetime(y, m, 15)))
db.commit(); print("Seeded")
