from datetime import date, datetime

from sqlalchemy import update

from backend.app.db import deals
from backend.app.services import dashboard
from backend.app.services import deals as deal_service
from backend.tests import factories as f
from backend.tests.conftest import NOW, TODAY


def close(conn, deal_id, stage, when):
    conn.execute(update(deals).where(deals.c.id == deal_id).values(stage=stage, close_date=when))


def test_headline_figures(conn):
    org = f.org(conn)
    f.deal(conn, "A", organization_id=org, stage="new", value=10000)  # expected 1000
    f.deal(
        conn, "B", organization_id=org, stage="negotiation", value=20000, close_date=date(2026, 12, 1)
    )  # late, 15000
    won = f.deal(conn, "W", organization_id=org, stage="negotiation", value=5000)
    lost = f.deal(conn, "L", organization_id=org, stage="proposal", value=7000)
    close(conn, won, "won", date(2026, 11, 3))
    close(conn, lost, "lost", date(2026, 10, 3))
    totals = dashboard.build(conn, TODAY)["totals"]
    assert totals == {
        "open_value": 30000,
        "open_count": 2,
        "expected": 16000,
        "late_count": 1,
        "won_value": 5000,
        "won_count": 1,
        "lost_count": 1,
        "win_rate": 50,
    }


def test_twelve_months_including_empty_ones(conn):
    org = f.org(conn)
    for value, when, stage in [
        (1000, date(2026, 1, 31), "won"),
        (2000, date(2026, 12, 2), "won"),
        (3000, date(2026, 12, 5), "won"),
        (9, date(2026, 6, 1), "lost"),
        (8000, date(2025, 12, 31), "won"),
    ]:  # outside the 12 months
        close(conn, f.deal(conn, organization_id=org, value=value), stage, when)
    months = dashboard.build(conn, TODAY)["months"]
    assert [m["month"] for m in months] == [f"2026-{m:02d}" for m in range(1, 13)]
    assert [m["label"] for m in months][:2] == ["Jan", "Feb"]
    assert months[0] == {"month": "2026-01", "label": "Jan", "revenue": 1000, "won": 1, "lost": 0}
    assert months[11]["revenue"] == 5000 and months[11]["won"] == 2
    assert months[5]["lost"] == 1 and months[5]["revenue"] == 0
    assert sum(m["revenue"] for m in months) == 6000


def test_funnel_counts_lost_deals_up_to_their_last_stage(conn):
    org = f.org(conn)
    f.deal(conn, "Open", organization_id=org, stage="qualified", value=100)
    won = f.deal(conn, "Won", organization_id=org, stage="negotiation", value=1000)
    deal_service.move_deal(conn, won, "won", 0, today=TODAY, now=NOW)
    lost = f.deal(conn, "Lost", organization_id=org, stage="proposal", value=10)
    deal_service.move_deal(conn, lost, "lost", 0, today=TODAY, now=NOW)
    funnel = {s["stage"]: (s["value"], s["count"]) for s in dashboard.build(conn, TODAY)["funnel"]}
    assert funnel == {
        "new": (1110, 3),
        "qualified": (1110, 3),
        "proposal": (1010, 2),
        "negotiation": (1000, 1),
        "won": (1000, 1),
    }


def test_funnel_leaves_out_deals_created_before_the_12_months(conn):
    org = f.org(conn)
    old = f.deal(conn, organization_id=org, value=500)
    conn.execute(update(deals).where(deals.c.id == old).values(created_at=datetime(2025, 12, 31, 9)))
    assert dashboard.build(conn, TODAY)["funnel"][0]["count"] == 0


def test_follow_ups_overdue_and_upcoming(conn):
    ada = f.contact(conn, "Ada")
    for days, done in [(-3, False), (-10, False), (0, False), (14, False), (15, False), (2, True), (-1, True)]:
        f.activity(
            conn,
            contact_id=ada,
            description=f"due {days}",
            follow_up_date=date.fromordinal(TODAY.toordinal() + days),
            done=done,
        )
    f.activity(conn, contact_id=ada, description="no follow-up")
    follow_ups = dashboard.build(conn, TODAY)["follow_ups"]
    assert [a["description"] for a in follow_ups["overdue"]] == ["due -10", "due -3"]
    assert [a["description"] for a in follow_ups["upcoming"]] == ["due 0", "due 14"]
    assert follow_ups["overdue"][0]["contact_name"] == "Ada"


def test_recent_activity_is_the_latest_ten(conn):
    ada = f.contact(conn, "Ada")
    for day in range(1, 13):
        f.activity(conn, contact_id=ada, description=f"day {day}", occurred_at=datetime(2026, 11, day, 9))
    recent = dashboard.build(conn, TODAY)["recent"]
    assert [a["description"] for a in recent] == [f"day {d}" for d in range(12, 2, -1)]


def test_a_deal_marked_won_shows_straight_away(client, engine):
    with engine.begin() as conn:
        deal = f.deal(conn, organization_id=f.org(conn), stage="negotiation", value=4200)
    before = client.get("/api/dashboard").json()["totals"]
    client.post(f"/api/deals/{deal}/move", json={"stage": "won", "index": 0})
    after = client.get("/api/dashboard").json()
    assert after["totals"]["won_value"] == before["won_value"] + 4200
    assert after["months"][-1]["revenue"] == 4200
    assert after["recent"][0]["description"] == "Moved from Negotiation to Won"


def test_dashboard_on_the_sample_data(seeded, client):
    data = client.get("/api/dashboard").json()
    assert data["today"] == "2026-12-07"
    assert data["totals"]["open_count"] == 8 and data["totals"]["late_count"] == 2
    assert len(data["recent"]) == 10
