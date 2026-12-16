import pytest
from sqlalchemy import delete, select, text
from sqlalchemy.exc import IntegrityError

from backend.app.db import activities, deals, init_db, make_engine, organizations
from backend.tests import factories as f


def test_foreign_keys_are_on(conn):
    assert conn.execute(text("PRAGMA foreign_keys")).scalar_one() == 1


def test_foreign_key_cascade_is_a_safety_net(conn):
    org = f.org(conn)
    f.deal(conn, organization_id=org)
    conn.execute(delete(organizations).where(organizations.c.id == org))
    assert f.count(conn, deals) == 0


def test_a_new_database_gets_tables_and_sample_data(tmp_path):
    engine = make_engine(tmp_path / "new.db")
    assert init_db(engine) is True
    with engine.connect() as conn:
        assert f.count(conn, organizations) == 6


def test_an_existing_database_is_never_reseeded(tmp_path):
    engine = make_engine(tmp_path / "kept.db")
    init_db(engine)
    with engine.begin() as conn:
        for table in (activities, deals):
            conn.execute(delete(table))
        conn.execute(delete(organizations))
    assert init_db(engine) is False
    with engine.connect() as conn:
        assert f.count(conn, organizations) == 0


def test_changes_survive_a_restart(tmp_path):
    path = tmp_path / "restart.db"
    first = make_engine(path)
    init_db(first)
    with first.begin() as conn:
        f.org(conn, "Kept after restart")
    first.dispose()

    second = make_engine(path)
    init_db(second)
    with second.connect() as conn:
        names = conn.execute(select(organizations.c.name)).scalars().all()
    assert "Kept after restart" in names


@pytest.mark.parametrize(
    "parents",
    [{"contact_id": None, "deal_id": None}, "both"],
)
def test_an_activity_belongs_to_exactly_one_contact_or_deal(conn, parents):
    org = f.org(conn)
    contact = f.contact(conn, organization_id=org)
    deal = f.deal(conn, organization_id=org)
    values = {"contact_id": contact, "deal_id": deal} if parents == "both" else parents
    with pytest.raises(IntegrityError):
        f.activity(conn, contact_id=values["contact_id"], deal_id=values["deal_id"])


def test_stage_changes_need_a_deal(conn):
    contact = f.contact(conn)
    with pytest.raises(IntegrityError):
        f.activity(conn, kind="stage_change", contact_id=contact)
