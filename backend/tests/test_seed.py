from datetime import date, datetime

from sqlalchemy import select

from backend.app import seed
from backend.app.db import activities, contacts, deals, organizations
from backend.app.services import dashboard
from backend.app.services.deals import is_late
from backend.tests import factories as f
from backend.tests.conftest import NOW, TODAY


def rows(conn, table):
    return list(conn.execute(select(table)).mappings())


def test_counts(seeded):
    with seeded.connect() as conn:
        assert f.count(conn, organizations) == 6
        assert f.count(conn, contacts) == 15
        assert f.count(conn, deals) == 25
        logged = [a for a in rows(conn, activities) if a["kind"] != "stage_change"]
        assert len(logged) == 30


def test_every_status_stage_and_activity_type(seeded):
    with seeded.connect() as conn:
        assert {c["status"] for c in rows(conn, contacts)} == {"lead", "qualified", "customer"}
        assert any(c["organization_id"] is None for c in rows(conn, contacts))
        assert {d["stage"] for d in rows(conn, deals)} == {"new", "qualified", "proposal", "negotiation", "won", "lost"}
        assert {a["kind"] for a in rows(conn, activities)} == {"note", "call", "email", "stage_change"}
        assert len({o["industry"] for o in rows(conn, organizations)}) == 6


def test_late_deals_and_follow_ups_due_and_overdue(seeded):
    with seeded.connect() as conn:
        all_deals = rows(conn, deals)
        assert sum(is_late(d["stage"], d["close_date"], TODAY) for d in all_deals) >= 2
        assert any(
            d["stage"] in ("new", "qualified", "proposal", "negotiation") and d["close_date"] > TODAY for d in all_deals
        )
        follow_ups = dashboard.build(conn, TODAY)["follow_ups"]
        assert 3 <= len(follow_ups["overdue"]) <= 4
        assert 3 <= len(follow_ups["upcoming"]) <= 4
        assert any(a["done"] for a in rows(conn, activities))


def test_won_deals_in_at_least_9_of_the_last_12_months(seeded):
    with seeded.connect() as conn:
        months = dashboard.build(conn, TODAY)["months"]
    assert sum(1 for m in months if m["won"]) >= 9


def test_every_main_contact_works_at_the_deals_organization(seeded):
    with seeded.connect() as conn:
        org_of = {c["id"]: c["organization_id"] for c in rows(conn, contacts)}
        for d in rows(conn, deals):
            assert d["contact_id"] is None or org_of[d["contact_id"]] == d["organization_id"]


def test_dates_follow_the_day_it_runs(engine):
    later = date(2027, 3, 1)
    with engine.begin() as conn:
        seed.load(conn, later, datetime(2027, 3, 1, 9))
        fleet = conn.execute(select(deals).where(deals.c.name == "Fleet tracking upgrade")).mappings().one()
        assert fleet["close_date"] == date(2027, 2, 24)
        assert all(d["close_date"] <= later for d in rows(conn, deals) if d["stage"] in ("won", "lost"))
        assert sum(1 for m in dashboard.build(conn, later)["months"] if m["won"]) >= 9


def test_the_same_day_gives_the_same_data_and_reseeding_resets(engine):
    def snapshot():
        with engine.connect() as conn:
            return [
                [tuple(v for k, v in r.items() if k != "id" and not k.endswith("_id")) for r in rows(conn, t)]
                for t in (organizations, contacts, deals, activities)
            ]

    with engine.begin() as conn:
        seed.load(conn, TODAY, NOW)
    first = snapshot()
    with engine.begin() as conn:
        f.org(conn, "Added by hand")
        seed.load(conn, TODAY, NOW)
    assert snapshot() == first


def test_board_positions_have_no_gaps(seeded):
    with seeded.connect() as conn:
        for stage in ("new", "qualified", "proposal", "negotiation", "won", "lost"):
            positions = sorted(d["position"] for d in rows(conn, deals) if d["stage"] == stage)
            assert positions == list(range(len(positions)))


def test_won_column_is_newest_first(seeded):
    with seeded.connect() as conn:
        won = sorted((d for d in rows(conn, deals) if d["stage"] == "won"), key=lambda d: d["position"])
        closes = [d["close_date"] for d in won]
        assert closes == sorted(closes, reverse=True)
