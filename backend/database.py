from collections.abc import Generator
from sqlite3 import Connection as SQLiteConnection

from sqlalchemy import URL, create_engine, event, inspect
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from config import settings


class Base(DeclarativeBase):
    pass


engine = create_engine(
    URL.create("sqlite", database=str(settings.database_path)),
    connect_args={"check_same_thread": False},
)


@event.listens_for(engine, "connect")
def enable_sqlite_foreign_keys(connection: SQLiteConnection, _: object) -> None:
    cursor = connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    database = SessionLocal()
    try:
        yield database
    finally:
        database.close()


def create_db_and_tables() -> None:
    inspector = inspect(engine)
    if "chats" in inspector.get_table_names():
        chat_columns = {column["name"] for column in inspector.get_columns("chats")}
        if "user_id" in chat_columns:
            legacy_tables = ("documents", "messages", "chats", "users")
            with engine.connect() as connection:
                row_counts = {
                    table: connection.exec_driver_sql(f"SELECT COUNT(*) FROM {table}").scalar_one()
                    for table in legacy_tables
                    if table in inspector.get_table_names()
                }

                if any(row_counts.values()):
                    raise RuntimeError(
                        "The legacy database contains data and cannot be rebuilt automatically. "
                        "Back up and migrate it before starting Readora."
                    )

                connection.exec_driver_sql("PRAGMA foreign_keys=OFF")
                connection.commit()
                try:
                    with connection.begin():
                        for table in legacy_tables:
                            if table in row_counts:
                                connection.exec_driver_sql(f"DROP TABLE {table}")
                finally:
                    connection.exec_driver_sql("PRAGMA foreign_keys=ON")
                    connection.commit()

    if "documents" in inspector.get_table_names():
        document_columns = {column["name"] for column in inspector.get_columns("documents")}
        if "stored_filename" not in document_columns:
            with engine.begin() as connection:
                connection.exec_driver_sql(
                    "ALTER TABLE documents ADD COLUMN stored_filename VARCHAR(255) NOT NULL DEFAULT ''"
                )
                connection.exec_driver_sql(
                    "UPDATE documents SET stored_filename = filename WHERE stored_filename = ''"
                )

    Base.metadata.create_all(bind=engine)
