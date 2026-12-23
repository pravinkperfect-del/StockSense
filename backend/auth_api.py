import hashlib, hmac, os, re, secrets, sqlite3, time
from pathlib import Path
from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel
from sqlalchemy import Column, Double, Integer, String
from sqlalchemy.exc import IntegrityError
from app.database.db import Base, SessionLocal, engine

OLD_DB = Path(__file__).with_name("users.db")
SESSION_SECONDS = 7 * 24 * 3600
ITERATIONS = 600_000
router = APIRouter(prefix="/auth", tags=["auth"])

class User(Base):
    __tablename__ = "auth_users"
    id = Column(Integer, primary_key=True)
    email = Column(String(254), unique=True, nullable=False)
    password = Column(String(200), nullable=False)

class LoginSession(Base):
    __tablename__ = "auth_sessions"
    token = Column(String(64), primary_key=True)
    user_id = Column(Integer, nullable=False)
    expires = Column(Double, nullable=False)

def hash_password(password, salt=None):
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)
    return f"{salt.hex()}${digest.hex()}"

def check_password(password, stored):
    salt = bytes.fromhex(stored.split("$")[0])
    return hmac.compare_digest(hash_password(password, salt), stored)

def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()

def init_db():
    Base.metadata.create_all(engine, tables=[User.__table__, LoginSession.__table__])
    with SessionLocal.begin() as db:
        if db.query(User).first():
            return
        rows = []
        if OLD_DB.exists():  # keep the account you already had in users.db
            old = sqlite3.connect(OLD_DB)
            rows = old.execute("SELECT email, password FROM users").fetchall()
            old.close()
        if not rows:
            rows = [(os.getenv("ADMIN_EMAIL", "admin@stocksense.com").lower(),
                     hash_password(os.getenv("ADMIN_PASSWORD", "admin123")))]
        db.add_all(User(email=e, password=p) for e, p in rows)

init_db()

def current_user(authorization: str = Header(default="")):
    token = authorization.removeprefix("Bearer ").strip()
    with SessionLocal() as db:
        session = db.get(LoginSession, token_hash(token))
        user = db.get(User, session.user_id) if session and session.expires > time.time() else None
        if not user:
            raise HTTPException(401, "Please sign in again.")
        return {"id": user.id, "email": user.email, "password": user.password, "token": token}

class Login(BaseModel):
    email: str
    password: str

class Account(BaseModel):
    email: str
    current_password: str
    new_password: str = ""

@router.post("/login")
def login(body: Login):
    with SessionLocal.begin() as db:
        user = db.query(User).filter_by(email=body.email.strip().lower()).first()
        if not user or not check_password(body.password, user.password):
            raise HTTPException(401, "Wrong email or password.")
        token = secrets.token_urlsafe(32)
        db.add(LoginSession(token=token_hash(token), user_id=user.id, expires=time.time() + SESSION_SECONDS))
        return {"token": token, "email": user.email}

@router.get("/me")
def me(user=Depends(current_user)):
    return {"email": user["email"]}

@router.put("/account")
def update_account(body: Account, user=Depends(current_user)):
    email = body.email.strip().lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(400, "Enter a valid email address.")
    if not check_password(body.current_password, user["password"]):
        raise HTTPException(400, "Current password is wrong.")
    if body.new_password and len(body.new_password) < 8:
        raise HTTPException(400, "New password needs at least 8 characters.")
    password = hash_password(body.new_password) if body.new_password else user["password"]
    try:
        with SessionLocal.begin() as db:
            row = db.get(User, user["id"])
            row.email, row.password = email, password
            if body.new_password:
                db.query(LoginSession).filter(
                    LoginSession.user_id == user["id"],
                    LoginSession.token != token_hash(user["token"])).delete()
    except IntegrityError:
        raise HTTPException(400, "That email is already in use.")
    return {"email": email}

@router.post("/logout")
def logout(user=Depends(current_user)):
    with SessionLocal.begin() as db:
        db.query(LoginSession).filter_by(token=token_hash(user["token"])).delete()
    return {"ok": True}