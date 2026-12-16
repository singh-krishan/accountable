from typing import Annotated

from fastapi import APIRouter, Body, Request
from sqlalchemy import delete, insert, select, update

from backend.app import clock
from backend.app.db import activities, contacts, deals
from backend.app.errors import FieldErrors, Refused
from backend.app.routers.common import fetch, transaction
from backend.app.schemas import ActivityIn, ActivityPatch
from backend.app.services.timeline import entry_query, to_entry

router = APIRouter(prefix="/api/activities", tags=["activities"])


def _one(conn, activity_id: int) -> dict:
    return to_entry(conn.execute(entry_query().where(activities.c.id == activity_id)).mappings().one())


def _editable(conn, activity_id: int) -> dict:
    current = fetch(conn, activities, activity_id, "Activity")
    if current["kind"] == "stage_change":
        raise Refused("Stage changes are kept as a record and can't be edited or deleted.")
    return current


@router.post("", status_code=201)
def create_activity(request: Request, body: ActivityIn) -> dict:
    if (body.contact_id is None) == (body.deal_id is None):
        raise FieldErrors({"contact_id": "Log an activity on either a contact or a deal."})
    with transaction(request) as conn:
        table, record_id, field = (
            (contacts, body.contact_id, "contact_id") if body.contact_id else (deals, body.deal_id, "deal_id")
        )
        if conn.execute(select(table.c.id).where(table.c.id == record_id)).first() is None:
            raise FieldErrors({field: "That record no longer exists."})
        now = clock.now()
        activity_id = conn.execute(
            insert(activities).values(**body.model_dump(), created_at=now, updated_at=now).returning(activities.c.id)
        ).scalar_one()
        return _one(conn, activity_id)


@router.patch("/{activity_id}")
def update_activity(request: Request, activity_id: int, body: Annotated[dict, Body()]) -> dict:
    with transaction(request) as conn:
        current = _editable(conn, activity_id)
        data = ActivityPatch.model_validate(current | body)
        conn.execute(
            update(activities).where(activities.c.id == activity_id).values(**data.model_dump(), updated_at=clock.now())
        )
        return _one(conn, activity_id)


@router.delete("/{activity_id}")
def delete_activity(request: Request, activity_id: int) -> dict:
    with transaction(request) as conn:
        _editable(conn, activity_id)
        conn.execute(delete(activities).where(activities.c.id == activity_id))
        return {"id": activity_id}
