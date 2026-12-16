"""Pipeline stages and what happens when a deal changes stage (spec D-3, D-4)."""

from datetime import date, datetime

from sqlalchemy import Connection, insert

from backend.app.db import STAGES, activities

OPEN_STAGES = STAGES[:4]
CLOSED_STAGES = ("won", "lost")
STAGE_ORDER = {stage: i for i, stage in enumerate(STAGES)}
STAGE_PROBABILITY = {"new": 10, "qualified": 25, "proposal": 50, "negotiation": 75, "won": 100, "lost": 0}
STAGE_LABELS = {
    "new": "New",
    "qualified": "Qualified",
    "proposal": "Proposal",
    "negotiation": "Negotiation",
    "won": "Won",
    "lost": "Lost",
}


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def stage_change_fields(new_stage: str, today: date) -> dict:
    """The fields a deal takes when it moves to `new_stage`: its usual probability, and
    today's date as the close date if the stage is Won or Lost."""
    fields: dict = {"stage": new_stage, "probability": STAGE_PROBABILITY[new_stage]}
    if new_stage in CLOSED_STAGES:
        fields["close_date"] = today
    return fields


def stage_change_text(from_stage: str, to_stage: str) -> str:
    return f"Moved from {STAGE_LABELS[from_stage]} to {STAGE_LABELS[to_stage]}"


def record_stage_change(conn: Connection, deal_id: int, from_stage: str, to_stage: str, now: datetime) -> None:
    conn.execute(
        insert(activities).values(
            kind="stage_change",
            deal_id=deal_id,
            description=stage_change_text(from_stage, to_stage),
            occurred_at=now,
            from_stage=from_stage,
            to_stage=to_stage,
            done=False,
            created_at=now,
            updated_at=now,
        )
    )
