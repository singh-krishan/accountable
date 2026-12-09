from datetime import date, datetime

import pytest
from fastapi.testclient import TestClient

from backend.app import clock, seed
from backend.app.db import make_engine, metadata

TODAY = date(2026, 12, 7)
NOW = datetime(2026, 12, 7, 9, 0)


@pytest.fixture(autouse=True)
def fixed_clock(monkeypatch):
    """Every test runs on 7 December 2026 at 9:00."""
    monkeypatch.setattr(clock, "today", lambda: TODAY)
    monkeypatch.setattr(clock, "now", lambda: NOW)


@pytest.fixture
def engine(tmp_path):
    engine = make_engine(tmp_path / "test.db")
    metadata.create_all(engine)
    yield engine
    engine.dispose()


@pytest.fixture
def conn(engine):
    with engine.begin() as connection:
        yield connection


@pytest.fixture
def seeded(engine):
    with engine.begin() as connection:
        seed.load(connection, TODAY, NOW)
    return engine


@pytest.fixture
def client(engine):
    from backend.app.main import create_app

    with TestClient(create_app(engine=engine)) as test_client:
        yield test_client
