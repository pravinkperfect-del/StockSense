import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database.db import Base, engine
from app.routes.api import router
from settings_api import router as settings_router
from auth_api import router as auth_router
from settings_api import router as settings_router


# On the host, set FRONTEND_URL to the Vercel address
ORIGINS = ["http://localhost:5173", "http://localhost:3000"]
ORIGINS += [u.strip().rstrip("/") for u in os.getenv("FRONTEND_URL", "").split(",") if u.strip()]

Base.metadata.create_all(engine)
app = FastAPI(title="StockSense API")
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS,
                   allow_methods=["*"], allow_headers=["*"])
app.include_router(router)
app.include_router(settings_router)
app.include_router(settings_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
