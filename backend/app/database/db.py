import os
import ssl
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase

load_dotenv()
engine = create_engine(os.getenv("DATABASE_URL", "mysql+pymysql://root:root@localhost:3306/stocksense"), pool_pre_ping=True,
                       # hosted databases such as TiDB Cloud require an encrypted connection
                       connect_args={"ssl": ssl.create_default_context()} if os.getenv("DB_SSL") == "true" else {})
SessionLocal = sessionmaker(bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
