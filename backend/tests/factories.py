"""Small helpers to build records for tests."""

from datetime import date

from sqlalchemy import insert, select

from backend.app.db import activities, contacts, organizations
from backend.app.services import deals as deal_service
from backend.tests.conftest import NOW, TODAY


def org(conn, name="Acme", **values) -> int:
    return conn.execute(
        insert(organizations).values(name=name, created_at=NOW, updated_at=NOW, **values)
    ).inserted_primary_key[0]


def contact(conn, name="Ada", organization_id=None, status="lead", **values) -> int:
    return conn.execute(
        insert(contacts).values(
            name=name, organization_id=organization_id, status=status, created_at=NOW, updated_at=NOW, **values
        )
    ).inserted_primary_key[0]


def deal(
    conn, name="Deal", organization_id=None, stage="new", value=1000, contact_id=None, close_date=None, probability=None
) -> int:
    if organization_id is None:
        organization_id = org(conn, f"Org for {name}")
    return deal_service.create_deal(
        conn,
        {
            "name": name,
            "organization_id": organization_id,
            "contact_id": contact_id,
            "stage": stage,
            "value": value,
            "close_date": close_date,
            "probability": probability,
        },
        today=TODAY,
        now=NOW,
    )


def activity(
    conn,
    kind="note",
    contact_id=None,
    deal_id=None,
    description="Note",
    occurred_at=NOW,
    follow_up_date: date | None = None,
    done=False,
) -> int:
    return conn.execute(
        insert(activities).values(
            kind=kind,
            contact_id=contact_id,
            deal_id=deal_id,
            description=description,
            occurred_at=occurred_at,
            follow_up_date=follow_up_date,
            done=done,
            created_at=NOW,
            updated_at=NOW,
        )
    ).inserted_primary_key[0]


def get(conn, table, record_id):
    return conn.execute(select(table).where(table.c.id == record_id)).mappings().first()


def count(conn, table) -> int:
    return len(conn.execute(select(table.c.id)).all())
