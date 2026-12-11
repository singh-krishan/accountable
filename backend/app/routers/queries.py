"""Read queries shared by several routers: the rows each table and record page shows."""

from sqlalchemy import Connection, func, select

from backend.app import clock
from backend.app.db import contacts, deals, organizations
from backend.app.services.deals import expected_revenue, is_late
from backend.app.services.stages import OPEN_STAGES, STAGE_ORDER


def organization_rows(conn: Connection, where=None) -> list[dict]:
    contact_count = select(func.count()).where(contacts.c.organization_id == organizations.c.id).scalar_subquery()
    open_deals = (deals.c.organization_id == organizations.c.id) & deals.c.stage.in_(OPEN_STAGES)
    open_count = select(func.count()).where(open_deals).scalar_subquery()
    open_value = select(func.coalesce(func.sum(deals.c.value), 0)).where(open_deals).scalar_subquery()
    query = select(
        organizations,
        contact_count.label("contact_count"),
        open_count.label("open_deal_count"),
        open_value.label("open_value"),
    ).order_by(organizations.c.name)
    if where is not None:
        query = query.where(where)
    return [dict(r) for r in conn.execute(query).mappings()]


def contact_rows(conn: Connection, where=None) -> list[dict]:
    query = (
        select(contacts, organizations.c.name.label("organization_name"))
        .select_from(contacts.outerjoin(organizations, contacts.c.organization_id == organizations.c.id))
        .order_by(contacts.c.name)
    )
    if where is not None:
        query = query.where(where)
    return [dict(r) for r in conn.execute(query).mappings()]


def deal_rows(conn: Connection, where=None) -> list[dict]:
    """Deals in board order: by stage, then top to bottom."""
    query = (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .select_from(
            deals.join(organizations, deals.c.organization_id == organizations.c.id).outerjoin(
                contacts, deals.c.contact_id == contacts.c.id
            )
        )
    )
    if where is not None:
        query = query.where(where)
    today = clock.today()
    rows = []
    for r in conn.execute(query).mappings():
        row = dict(r)
        row["expected"] = expected_revenue(row["value"], row["probability"])
        row["late"] = is_late(row["stage"], row["close_date"], today)
        rows.append(row)
    rows.sort(key=lambda d: (STAGE_ORDER[d["stage"]], d["position"], d["id"]))
    return rows
