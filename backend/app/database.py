from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.config import settings

db_url = settings.DATABASE_URL.strip()

# Normalize mysql:// -> mysql+pymysql:// if pasted directly from cloud providers like Aiven
if db_url.startswith("mysql://"):
    db_url = "mysql+pymysql://" + db_url[len("mysql://"):]

connect_args = {}
if "ssl-mode=" in db_url or "aivencloud.com" in db_url:
    # Strip ?ssl-mode=... query param (unsupported by PyMySQL) and enable TLS via connect_args
    base_url, _, _ = db_url.partition("?")
    db_url = base_url
    connect_args["ssl"] = {"check_hostname": False}

engine = create_engine(
    db_url,
    pool_pre_ping=True,
    pool_recycle=3600,
    connect_args=connect_args,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
