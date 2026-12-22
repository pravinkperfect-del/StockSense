from pydantic import BaseModel, Field

class ProductIn(BaseModel):
    name: str
    sku: str
    category: str
    price: float = Field(gt=0)
    stock: int = Field(0, ge=0)
    reorder_level: int = Field(15, ge=0)
    lead_time_days: int = Field(7, ge=0)

class MovementIn(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)
