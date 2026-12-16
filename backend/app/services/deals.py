"""Deals: creating, changing and moving them on the board (spec D-1 to D-6, P-2, P-5, P-6)."""

from datetime import date, datetime

from sqlalchemy import Connection, RowMapping, insert, select, update

from backend.app.db import STAGES, contacts, deals, organizations
from backend.app.errors import FieldErrors, NotFound
from backend.app.services.stages import (
    CLOSED_STAGES,
    STAGE_PROBABILITY,
    is_open,
    record_stage_change,
    stage_change_fields,
)

EDITABLE = ("name", "organization_id", "contact_id", "stage", "value", "probability", "close_date")


def expected_revenue(value: int, probability: int) -> int:
    """Value × probability, rounded to whole dollars (halves round up)."""
    return (value * probability + 50) // 100


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    """Still open after its expected close date (spec D-2)."""
    return is_open(stage) and close_date is not None and close_date < today


def get_deal(conn: Connection, deal_id: int) -> RowMapping:
    row = conn.execute(select(deals).where(deals.c.id == deal_id)).mappings().first()
    if row is None:
        raise NotFound("Deal")
    return row


def check_links(conn: Connection, organization_id: int, contact_id: int | None) -> None:
    """The organization must exist, and the main contact must belong to it (spec concern 5)."""
    org = conn.execute(select(organizations.c.id).where(organizations.c.id == organization_id)).first()
    if org is None:
        raise FieldErrors({"organization_id": "Choose an organization from the list."})
    if contact_id is None:
        return
    contact = conn.execute(select(contacts.c.organization_id).where(contacts.c.id == contact_id)).first()
    if contact is None:
        raise FieldErrors({"contact_id": "Choose a contact from the list."})
    if contact.organization_id != organization_id:
        raise FieldErrors({"contact_id": "The main contact must work at the deal's organization."})


def column_ids(conn: Connection, stage: str, exclude: int | None = None) -> list[int]:
    """The deal ids in one board column, top to bottom."""
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    return [i for i in conn.execute(query).scalars() if i != exclude]


def write_positions(conn: Connection, ids: list[int]) -> None:
    """Number a column 0..n-1 from the top, so positions never have gaps or repeats."""
    for position, deal_id in enumerate(ids):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=position))


def create_deal(conn: Connection, data: dict, *, today: date, now: datetime) -> int:
    """Add a deal at the top of its stage's column (spec P-5)."""
    check_links(conn, data["organization_id"], data.get("contact_id"))
    stage = data["stage"]
    values = {
        "name": data["name"],
        "organization_id": data["organization_id"],
        "contact_id": data.get("contact_id"),
        "stage": stage,
        "value": data["value"],
        "probability": data["probability"] if data.get("probability") is not None else STAGE_PROBABILITY[stage],
        "close_date": data.get("close_date"),
        "position": 0,
        "created_at": now,
        "updated_at": now,
    }
    if stage in CLOSED_STAGES and values["close_date"] is None:
        values["close_date"] = today
    others = column_ids(conn, stage)
    deal_id = conn.execute(insert(deals).values(**values).returning(deals.c.id)).scalar_one()
    write_positions(conn, [deal_id, *others])
    return deal_id


def update_deal(conn: Connection, deal_id: int, changes: dict, *, today: date, now: datetime) -> None:
    """Apply an edit from the deal form.

    A change of stage resets the probability and, for Won or Lost, the close date, unless the
    same edit also set them to something new by hand. The deal goes to the top of its new column.
    """
    old = get_deal(conn, deal_id)
    changes = {k: v for k, v in changes.items() if k in EDITABLE}
    merged = {k: old[k] for k in EDITABLE} | changes

    if merged["organization_id"] != old["organization_id"] and "contact_id" not in changes:
        merged["contact_id"] = None  # a contact from the old organization no longer fits
    check_links(conn, merged["organization_id"], merged["contact_id"])

    stage_changed = merged["stage"] != old["stage"]
    if stage_changed:
        defaults = stage_change_fields(merged["stage"], today)
        if changes.get("probability", old["probability"]) == old["probability"]:
            merged["probability"] = defaults["probability"]
        if "close_date" in defaults and changes.get("close_date", old["close_date"]) == old["close_date"]:
            merged["close_date"] = defaults["close_date"]

    conn.execute(update(deals).where(deals.c.id == deal_id).values(**merged, updated_at=now))

    if stage_changed:
        record_stage_change(conn, deal_id, old["stage"], merged["stage"], now)
        write_positions(conn, [deal_id, *column_ids(conn, merged["stage"], exclude=deal_id)])
        write_positions(conn, column_ids(conn, old["stage"]))


def move_deal(conn: Connection, deal_id: int, stage: str, index: int, *, today: date, now: datetime) -> list[str]:
    """Put a deal at `index` in the column for `stage` (spec P-2).

    Moving within a column only reorders it. Moving to another column also changes the stage
    (spec D-3). A deal moved into Won or Lost goes to the top, so it is among the latest shown
    (spec P-6). Returns the stages whose columns changed.
    """
    if stage not in STAGES:
        raise FieldErrors({"stage": "Choose a stage from the list."})
    old = get_deal(conn, deal_id)
    target = column_ids(conn, stage, exclude=deal_id)
    moving_across = stage != old["stage"]
    if moving_across and stage in CLOSED_STAGES:
        index = 0
    index = max(0, min(index, len(target)))
    target.insert(index, deal_id)

    if moving_across:
        conn.execute(
            update(deals).where(deals.c.id == deal_id).values(**stage_change_fields(stage, today), updated_at=now)
        )
        record_stage_change(conn, deal_id, old["stage"], stage, now)
    write_positions(conn, target)
    if moving_across:
        write_positions(conn, column_ids(conn, old["stage"]))
        return [old["stage"], stage]
    return [stage]
