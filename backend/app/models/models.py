from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Date, ForeignKey
from app.database.db import Base

class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True)
    name = Column(String(120), nullable=False)
    sku = Column(String(40), unique=True, nullable=False)
    category = Column(String(60), nullable=False)
    price = Column(Float, nullable=False)
    stock = Column(Integer, default=0)
    reorder_level = Column(Integer, default=15)
    lead_time_days = Column(Integer, default=7)

class Movement(Base):
    """type is 'sale' (outgoing) or 'restock' (incoming)"""
    __tablename__ = "movements"
    id = Column(Integer, primary_key=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    type = Column(String(10), nullable=False)
    quantity = Column(Integer, nullable=False)
    created_at = Column(DateTime, default=datetime.now)

class DashboardSnapshot(Base):
    __tablename__ = "dashboard_snapshots"

    snapshot_date = Column(Date, primary_key=True)
    total_products = Column(Integer, nullable=False)
    inventory_value = Column(Float, nullable=False)
    low_stock_items = Column(Integer, nullable=False)
