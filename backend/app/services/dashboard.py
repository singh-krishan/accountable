"""The dashboard's figures, worked out from the database on every request (spec DB-1 to DB-7)."""

from datetime import date, timedelta
from typing import TypedDict

from sqlalchemy import Connection, and_, select

from backend.app.db import activities, deals
from backend.app.seed import months_ago, window_start
from backend.app.services.deals import expected_revenue, is_late
from backend.app.services.stages import OPEN_STAGES, STAGE_ORDER
from backend.app.services.timeline import entry_query, to_entry

MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
FUNNEL_STAGES = ("new", "qualified", "proposal", "negotiation", "won")
UPCOMING_DAYS = 14


class FunnelStep(TypedDict):
    stage: str
    value: int
    count: int


RECENT_COUNT = 10


def _month_key(day: date) -> str:
    return f"{day.year:04d}-{day.month:02d}"


def months(today: date) -> list[dict]:
    """The last 12 months, this one included, oldest first."""
    out = []
    for ago in range(11, -1, -1):
        first = months_ago(today, ago, 1)
        out.append(
            {"month": _month_key(first), "label": MONTH_LABELS[first.month - 1], "revenue": 0, "won": 0, "lost": 0}
        )
    return out


def last_open_stages(conn: Connection) -> dict[int, str]:
    """For each lost deal, the stage it was in just before Lost (from its stage changes)."""
    query = (
        select(activities.c.deal_id, activities.c.from_stage)
        .where(and_(activities.c.kind == "stage_change", activities.c.to_stage == "lost"))
        .order_by(activities.c.occurred_at, activities.c.id)
    )
    return {row.deal_id: row.from_stage for row in conn.execute(query)}  # the latest one wins


def build(conn: Connection, today: date) -> dict:
    all_deals = list(conn.execute(select(deals)).mappings())
    start = window_start(today)

    open_deals = [d for d in all_deals if d["stage"] in OPEN_STAGES]
    series = months(today)
    by_month = {m["month"]: m for m in series}
    won_value = won_count = lost_count = 0
    for d in all_deals:
        if d["stage"] not in ("won", "lost") or d["close_date"] is None:
            continue
        month = by_month.get(_month_key(d["close_date"]))
        if month is None or d["close_date"] > today:
            continue
        if d["stage"] == "won":
            month["won"] += 1
            month["revenue"] += d["value"]
            won_value += d["value"]
            won_count += 1
        else:
            month["lost"] += 1
            lost_count += 1

    # A deal reaches a stage if it is there now or has passed it. Lost deals count up to the
    # stage they were in before Lost; one lost straight from creation counts as New.
    last_open = last_open_stages(conn)
    funnel: list[FunnelStep] = [{"stage": s, "value": 0, "count": 0} for s in FUNNEL_STAGES]
    for d in all_deals:
        if d["created_at"].date() < start:
            continue
        reached = STAGE_ORDER[last_open.get(d["id"], "new")] if d["stage"] == "lost" else STAGE_ORDER[d["stage"]]
        for step in funnel:
            if STAGE_ORDER[step["stage"]] <= reached:
                step["value"] += d["value"]
                step["count"] += 1

    follow_up_rows = conn.execute(
        entry_query()
        .where(
            and_(
                activities.c.follow_up_date.is_not(None),
                activities.c.done.is_(False),
                activities.c.kind != "stage_change",
                activities.c.follow_up_date <= today + timedelta(days=UPCOMING_DAYS),
            )
        )
        .order_by(None)
        .order_by(activities.c.follow_up_date, activities.c.id)
    ).mappings()
    follow_ups = [to_entry(r) for r in follow_up_rows]

    recent = [to_entry(r) for r in conn.execute(entry_query().limit(RECENT_COUNT)).mappings()]

    closed = won_count + lost_count
    return {
        "today": today,
        "totals": {
            "open_value": sum(d["value"] for d in open_deals),
            "open_count": len(open_deals),
            "expected": sum(expected_revenue(d["value"], d["probability"]) for d in open_deals),
            "late_count": sum(1 for d in open_deals if is_late(d["stage"], d["close_date"], today)),
            "won_value": won_value,
            "won_count": won_count,
            "lost_count": lost_count,
            "win_rate": round(100 * won_count / closed) if closed else None,
        },
        "months": series,
        "funnel": funnel,
        "follow_ups": {
            "overdue": [f for f in follow_ups if f["follow_up_date"] < today],
            "upcoming": [f for f in follow_ups if f["follow_up_date"] >= today],
        },
        "recent": recent,
    }
