from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from .config import settings

class Base(DeclarativeBase):
    pass

# Supabase Session Pooler is recommended for this synchronous SQLAlchemy demo.
# sslmode=require is enforced by the DATABASE_URL; disable psycopg server-side
# prepared statements for compatibility with PgBouncer transaction pooling.
engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    pool_recycle=1800,
    connect_args={'prepare_threshold': None},
)
Session = sessionmaker(bind=engine, expire_on_commit=False)

def db():
    with Session() as session:
        yield session
