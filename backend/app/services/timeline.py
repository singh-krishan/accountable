"""Timelines for contacts and deals, newest first (spec A-3, A-4)."""

from sqlalchemy import Connection, or_, select

from backend.app.db import activities, contacts, deals


def entry_query():
    """Activities with the names of what they belong to."""
    return (
        select(
            activities,
            deals.c.name.label("deal_name"),
            contacts.c.name.label("contact_name"),
        )
        .select_from(
            activities.outerjoin(deals, activities.c.deal_id == deals.c.id).outerjoin(
                contacts, activities.c.contact_id == contacts.c.id
            )
        )
        .order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    )


def to_entry(row) -> dict:
    entry = dict(row)
    entry["editable"] = entry["kind"] != "stage_change"
    return entry


def contact_timeline(conn: Connection, contact_id: int) -> list[dict]:
    """The contact's own activities, plus those on deals where they are the main contact."""
    their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
    query = entry_query().where(or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(their_deals)))
    return [to_entry(r) for r in conn.execute(query).mappings()]


def deal_timeline(conn: Connection, deal_id: int) -> list[dict]:
    query = entry_query().where(activities.c.deal_id == deal_id)
    return [to_entry(r) for r in conn.execute(query).mappings()]
