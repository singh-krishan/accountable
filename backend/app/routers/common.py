"""Helpers shared by the routers."""

from collections.abc import Generator
from contextlib import contextmanager

from fastapi import Request
from sqlalchemy import Connection, Table, select

from backend.app.errors import NotFound


@contextmanager
def transaction(request: Request) -> Generator[Connection]:
    """One transaction per request, committed before the response is sent."""
    with request.app.state.engine.begin() as conn:
        yield conn


def fetch(conn: Connection, table: Table, record_id: int, label: str) -> dict:
    row = conn.execute(select(table).where(table.c.id == record_id)).mappings().first()
    if row is None:
        raise NotFound(label)
    return dict(row)
