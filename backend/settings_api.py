"""Settings endpoints for StockSense (FastAPI), stored in your database."""
import json
from pathlib import Path

from fastapi import APIRouter
from pydantic import BaseModel, Field
from sqlalchemy import Column, Integer, Text

from app.database.db import Base, SessionLocal, engine

router = APIRouter(tags=["settings"])
OLD_FILE = Path(__file__).with_name("settings.json")

class SettingsRow(Base):
    __tablename__ = "app_settings"
    id = Column(Integer, primary_key=True)
    data = Column(Text, nullable=False)

Base.metadata.create_all(engine, tables=[SettingsRow.__table__])

class Settings(BaseModel):
    name: str = Field("Admin User", min_length=1, max_length=60)
    role: str = Field("Store Manager", min_length=1, max_length=60)
    companyName: str = Field("", max_length=60)
    defaultMinStock: int = Field(10, ge=0, le=100000)
    showBadge: bool = True
    showDot: bool = True

def _as_dict(model: Settings) -> dict:
    return model.model_dump() if hasattr(model, "model_dump") else model.dict()

def _save(model: Settings) -> None:
    with SessionLocal.begin() as db:
        db.merge(SettingsRow(id=1, data=json.dumps(_as_dict(model))))

def _load() -> Settings:
    with SessionLocal() as db:
        row = db.get(SettingsRow, 1)
        if row:
            return Settings(**json.loads(row.data))
    return Settings()

def _import_old_file() -> None:  # keep the settings you already saved
    with SessionLocal() as db:
        if db.get(SettingsRow, 1):
            return
    if OLD_FILE.exists():
        _save(Settings(**json.loads(OLD_FILE.read_text(encoding="utf-8"))))

_import_old_file()

@router.get("/settings", response_model=Settings)
def get_settings():
    return _load()

@router.put("/settings", response_model=Settings)
def update_settings(body: Settings):
    _save(body)
    return body