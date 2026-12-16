from typing import Annotated, Literal

from fastapi import APIRouter, Body, Request
from sqlalchemy import insert, select, update

from backend.app import clock
from backend.app.db import contacts, deals, organizations
from backend.app.errors import FieldErrors, NotFound
from backend.app.routers.common import fetch, transaction
from backend.app.routers.queries import contact_rows, deal_rows
from backend.app.schemas import ContactIn
from backend.app.services import deletes, timeline

router = APIRouter(prefix="/api/contacts", tags=["contacts"])


def _one(conn, contact_id: int) -> dict:
    rows = contact_rows(conn, contacts.c.id == contact_id)
    if not rows:
        raise NotFound("Contact")
    return rows[0]


def _check_organization(conn, org_id: int | None) -> None:
    if (
        org_id is not None
        and conn.execute(select(organizations.c.id).where(organizations.c.id == org_id)).first() is None
    ):
        raise FieldErrors({"organization_id": "Choose an organization from the list."})


@router.get("")
def list_contacts(request: Request, status: Literal["lead", "qualified", "customer"] | None = None) -> list[dict]:
    with transaction(request) as conn:
        return contact_rows(conn, contacts.c.status == status if status else None)


@router.post("", status_code=201)
def create_contact(request: Request, body: ContactIn) -> dict:
    now = clock.now()
    with transaction(request) as conn:
        _check_organization(conn, body.organization_id)
        contact_id = conn.execute(
            insert(contacts).values(**body.model_dump(), created_at=now, updated_at=now).returning(contacts.c.id)
        ).scalar_one()
        return _one(conn, contact_id)


@router.get("/{contact_id}")
def get_contact(request: Request, contact_id: int) -> dict:
    with transaction(request) as conn:
        contact = _one(conn, contact_id)
        contact["deals"] = deal_rows(conn, deals.c.contact_id == contact_id)
        return contact


@router.patch("/{contact_id}")
def update_contact(request: Request, contact_id: int, body: Annotated[dict, Body()]) -> dict:
    with transaction(request) as conn:
        current = fetch(conn, contacts, contact_id, "Contact")
        data = ContactIn.model_validate(current | body)
        _check_organization(conn, data.organization_id)
        now = clock.now()
        conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**data.model_dump(), updated_at=now))
        _release_deals_elsewhere(conn, contact_id, data.organization_id, now)
        return _one(conn, contact_id)


def _release_deals_elsewhere(conn, contact_id: int, organization_id: int | None, now) -> None:
    """A deal's main contact must work at the deal's organization (spec concern 5).

    So when a contact moves to another organization, or to none, they stop being the main
    contact of deals at their old one. The deals and their activities stay where they are.
    """
    elsewhere = deals.c.contact_id == contact_id
    if organization_id is not None:
        elsewhere = elsewhere & (deals.c.organization_id != organization_id)
    conn.execute(update(deals).where(elsewhere).values(contact_id=None, updated_at=now))


@router.get("/{contact_id}/timeline")
def contact_timeline(request: Request, contact_id: int) -> list[dict]:
    with transaction(request) as conn:
        fetch(conn, contacts, contact_id, "Contact")
        return timeline.contact_timeline(conn, contact_id)


@router.get("/{contact_id}/delete-impact")
def contact_delete_impact(request: Request, contact_id: int) -> dict:
    with transaction(request) as conn:
        return deletes.impact(conn, "contact", contact_id)


@router.delete("/{contact_id}")
def delete_contact(request: Request, contact_id: int) -> dict:
    with transaction(request) as conn:
        return deletes.delete_record(conn, "contact", contact_id)
