from sqlalchemy import create_engine, MetaData
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import QueuePool
import os
from dotenv import load_dotenv
from functools import lru_cache
import time

load_dotenv()

# Database configuration - Aiven MySQL
# Set these in your .env file or they will use localhost defaults
DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "3306")
DB_NAME = os.getenv("DB_NAME", "R2")
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "password")

# Use PyMySQL driver for Aiven MySQL connection
DATABASE_URL = f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"

# Create engine with settings optimized for maximum speed
engine = create_engine(
    DATABASE_URL, 
    echo=False,
    # Ultra-optimized connection pooling for maximum speed
    poolclass=QueuePool,
    pool_size=15,                    # Optimized for 20 teams (40 users)
    max_overflow=20,                 # Burst capacity for peak moments
    pool_timeout=5,                  # Ultra-fast timeout
    pool_recycle=900,                # Recycle connections every 15 minutes
    pool_pre_ping=False,             # Disable pre-ping for maximum speed
    # Optimized connection settings for speed
    connect_args={
        "connect_timeout": 5,        # Faster connection timeout
        "read_timeout": 15,          # Faster read timeout
        "write_timeout": 15,         # Faster write timeout
        "autocommit": False,         # Disable autocommit
        "charset": "utf8mb4",        # Use UTF-8 charset
        "use_unicode": True,         # Use unicode
        "init_command": "SET SESSION wait_timeout=28800, interactive_timeout=28800, sql_mode='STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO'",
        # Performance optimizations
        "local_infile": 0,           # Disable local infile for security/speed
        "use_unicode": True,         # Use unicode
    },
    # Performance optimizations
    pool_reset_on_return='commit',   # Commit instead of rollback for speed
    isolation_level="READ_COMMITTED", # Use read committed isolation
    # Query optimizations
    future=True,                     # Use SQLAlchemy 2.0 style
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()