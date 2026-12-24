import math
from datetime import datetime
import numpy as np
from app.models.models import Product, Movement

def status(p):
    if p.stock <= p.reorder_level / 2:
        return "Critical"
    if p.stock <= p.reorder_level:
        return "Low Stock"
    return "In Stock"

def product_out(p):
    data = {
        c.name: getattr(p, c.name)
        for c in p.__table__.columns
    }
    return {**data, "status": status(p)}

def month_keys(n):
    """Last n months, including the current month."""
    now = datetime.now()
    i = now.year * 12 + now.month - 1

    return [
        (k // 12, k % 12 + 1)
        for k in range(i - n + 1, i + 1)
    ]

def monthly(db, kind, keys, product_id=None):
    q = db.query(Movement).filter(Movement.type == kind)

    if product_id:
        q = q.filter(Movement.product_id == product_id)

    totals = dict.fromkeys(keys, 0)

    for m in q:
        k = (m.created_at.year, m.created_at.month)

        if k in totals:
            totals[k] += m.quantity

    return [totals[k] for k in keys]

def forecast(db, p):
    keys = month_keys(6)
    history = monthly(db, "sale", keys, p.id)

    first = next((i for i, v in enumerate(history) if v), None)
    used = history[first:] if first is not None else []

    if len(used) >= 2:
        slope, base = np.polyfit(range(len(used)), used, 1)
        predicted = max(
            0,
            round(float(slope * len(used) + base))
        )
    else:
        predicted = used[0] if used else 0
    target = (
        predicted * (p.lead_time_days + 30) / 30
        + predicted * 0.2
    )
    reorder = max(0, math.ceil(target - p.stock))
    days_left = (
        int(p.stock / (predicted / 30))
        if predicted else None
    )
    return {
        "product_id": p.id,
        "name": p.name,
        "stock": p.stock,
        "history": [
            {
                "month": f"{y}-{m:02}",
                "sold": v
            }
            for (y, m), v in zip(keys, history)
        ],
        "predicted_demand": predicted,
        "days_of_stock_left": days_left,
        "reorder_quantity": reorder,
        "order_now": (
            days_left is not None
            and days_left <= p.lead_time_days
        )
    }
