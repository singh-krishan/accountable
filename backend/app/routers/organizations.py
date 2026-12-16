from typing import Annotated

from fastapi import APIRouter, Body, Request
from sqlalchemy import insert, update

from backend.app import clock
from backend.app.db import contacts, deals, organizations
from backend.app.errors import NotFound
from backend.app.routers.common import fetch, transaction
from backend.app.routers.queries import contact_rows, deal_rows, organization_rows
from backend.app.schemas import OrganizationIn
from backend.app.services import deletes

router = APIRouter(prefix="/api/organizations", tags=["organizations"])


def _one(conn, org_id: int) -> dict:
    rows = organization_rows(conn, organizations.c.id == org_id)
    if not rows:
        raise NotFound("Organization")
    return rows[0]


@router.get("")
def list_organizations(request: Request) -> list[dict]:
    with transaction(request) as conn:
        return organization_rows(conn)


@router.post("", status_code=201)
def create_organization(request: Request, body: OrganizationIn) -> dict:
    now = clock.now()
    with transaction(request) as conn:
        org_id = conn.execute(
            insert(organizations)
            .values(**body.model_dump(), created_at=now, updated_at=now)
            .returning(organizations.c.id)
        ).scalar_one()
        return _one(conn, org_id)


@router.get("/{org_id}")
def get_organization(request: Request, org_id: int) -> dict:
    with transaction(request) as conn:
        org = _one(conn, org_id)
        org["contacts"] = contact_rows(conn, contacts.c.organization_id == org_id)
        org["deals"] = deal_rows(conn, deals.c.organization_id == org_id)
        return org


@router.patch("/{org_id}")
def update_organization(request: Request, org_id: int, body: Annotated[dict, Body()]) -> dict:
    with transaction(request) as conn:
        current = fetch(conn, organizations, org_id, "Organization")
        data = OrganizationIn.model_validate(current | body)
        conn.execute(
            update(organizations)
            .where(organizations.c.id == org_id)
            .values(**data.model_dump(), updated_at=clock.now())
        )
        return _one(conn, org_id)


@router.get("/{org_id}/delete-impact")
def organization_delete_impact(request: Request, org_id: int) -> dict:
    with transaction(request) as conn:
        return deletes.impact(conn, "organization", org_id)


@router.delete("/{org_id}")
def delete_organization(request: Request, org_id: int) -> dict:
    with transaction(request) as conn:
        return deletes.delete_record(conn, "organization", org_id)
