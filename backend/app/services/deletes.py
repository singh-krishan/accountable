"""What a delete takes with it, and the delete itself (spec R-DEL-1 to R-DEL-3).

The same function works out the ids for the confirmation and for the delete, so the counts
the confirmation shows are exactly what goes. Everything is removed explicitly in the
caller's transaction; the foreign-key cascades are only a safety net.
"""

from dataclasses import dataclass, field

from sqlalchemy import Connection, delete, or_, select

from backend.app.db import activities, contacts, deals, organizations
from backend.app.errors import NotFound

KINDS = {"organization": organizations, "contact": contacts, "deal": deals}


@dataclass
class Doomed:
    kind: str
    id: int
    name: str
    contact_ids: list[int] = field(default_factory=list)
    deal_ids: list[int] = field(default_factory=list)
    deal_value: int = 0
    deal_names: list[str] = field(default_factory=list)
    activity_ids: list[int] = field(default_factory=list)

    def impact(self) -> dict:
        return {
            "kind": self.kind,
            "id": self.id,
            "name": self.name,
            "contacts": len(self.contact_ids),
            "deals": len(self.deal_ids),
            "deals_value": self.deal_value,
            "deal_names": self.deal_names,
            "activities": len(self.activity_ids),
        }


def _ids(conn: Connection, query) -> list[int]:
    return list(conn.execute(query).scalars())


def find(conn: Connection, kind: str, record_id: int) -> Doomed:
    table = KINDS[kind]
    row = conn.execute(select(table.c.name).where(table.c.id == record_id)).first()
    if row is None:
        raise NotFound(kind.capitalize())
    doomed = Doomed(kind, record_id, row.name)

    if kind == "organization":
        doomed.contact_ids = _ids(conn, select(contacts.c.id).where(contacts.c.organization_id == record_id))
        # Its own deals. A deal's main contact always works at the deal's organization, so the
        # second test finds nothing extra; it keeps the counts true for any older data where they
        # don't match, because the foreign-key cascade would delete those deals with the contact.
        doomed.deal_ids = _ids(
            conn,
            select(deals.c.id).where(
                or_(deals.c.organization_id == record_id, deals.c.contact_id.in_(doomed.contact_ids))
            ),
        )
    elif kind == "contact":
        doomed.deal_ids = _ids(conn, select(deals.c.id).where(deals.c.contact_id == record_id))
    else:
        doomed.deal_ids = [record_id]

    contact_ids = doomed.contact_ids + ([record_id] if kind == "contact" else [])
    doomed.activity_ids = _ids(
        conn,
        select(activities.c.id).where(
            or_(activities.c.contact_id.in_(contact_ids), activities.c.deal_id.in_(doomed.deal_ids))
        ),
    )
    if kind != "deal":
        # The confirmation names the deals, most valuable first (spec concern 4).
        rows = conn.execute(
            select(deals.c.name, deals.c.value)
            .where(deals.c.id.in_(doomed.deal_ids))
            .order_by(deals.c.value.desc(), deals.c.name)
        ).all()
        doomed.deal_value = sum(r.value for r in rows)
        doomed.deal_names = [r.name for r in rows]
    return doomed


def impact(conn: Connection, kind: str, record_id: int) -> dict:
    return find(conn, kind, record_id).impact()


def delete_record(conn: Connection, kind: str, record_id: int) -> dict:
    """Delete a record and everything listed in its impact. Run inside one transaction."""
    doomed = find(conn, kind, record_id)
    if doomed.activity_ids:
        conn.execute(delete(activities).where(activities.c.id.in_(doomed.activity_ids)))
    deal_ids = [i for i in doomed.deal_ids if not (kind == "deal" and i == record_id)]
    if deal_ids:
        conn.execute(delete(deals).where(deals.c.id.in_(deal_ids)))
    if doomed.contact_ids:
        conn.execute(delete(contacts).where(contacts.c.id.in_(doomed.contact_ids)))
    table = KINDS[kind]
    conn.execute(delete(table).where(table.c.id == record_id))
    return doomed.impact()
