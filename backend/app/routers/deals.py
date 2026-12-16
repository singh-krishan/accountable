from typing import Annotated

from fastapi import APIRouter, Body, Request

from backend.app import clock
from backend.app.db import deals
from backend.app.errors import NotFound
from backend.app.routers.common import fetch, transaction
from backend.app.routers.queries import deal_rows
from backend.app.schemas import DealIn, MoveIn
from backend.app.services import deals as service
from backend.app.services import deletes, timeline

router = APIRouter(prefix="/api/deals", tags=["deals"])


def _one(conn, deal_id: int) -> dict:
    rows = deal_rows(conn, deals.c.id == deal_id)
    if not rows:
        raise NotFound("Deal")
    return rows[0]


@router.get("")
def list_deals(request: Request) -> list[dict]:
    with transaction(request) as conn:
        return deal_rows(conn)


@router.post("", status_code=201)
def create_deal(request: Request, body: DealIn) -> dict:
    with transaction(request) as conn:
        deal_id = service.create_deal(conn, body.model_dump(), today=clock.today(), now=clock.now())
        return _one(conn, deal_id)


@router.get("/{deal_id}")
def get_deal(request: Request, deal_id: int) -> dict:
    with transaction(request) as conn:
        return _one(conn, deal_id)


@router.patch("/{deal_id}")
def update_deal(request: Request, deal_id: int, body: Annotated[dict, Body()]) -> dict:
    with transaction(request) as conn:
        current = fetch(conn, deals, deal_id, "Deal")
        # Check the edited record as a whole, then pass on only the fields the request named,
        # so the service can tell a probability typed by hand from one left alone.
        checked = DealIn.model_validate(current | body).model_dump()
        changes = {key: checked[key] for key in body if key in checked}
        service.update_deal(conn, deal_id, changes, today=clock.today(), now=clock.now())
        return _one(conn, deal_id)


@router.post("/{deal_id}/move")
def move_deal(request: Request, deal_id: int, body: MoveIn) -> dict:
    """Returns the deals in every column the move changed, top to bottom."""
    with transaction(request) as conn:
        stages = service.move_deal(conn, deal_id, body.stage, body.index, today=clock.today(), now=clock.now())
        return {"deal": _one(conn, deal_id), "columns": {s: deal_rows(conn, deals.c.stage == s) for s in stages}}


@router.get("/{deal_id}/timeline")
def deal_timeline(request: Request, deal_id: int) -> list[dict]:
    with transaction(request) as conn:
        fetch(conn, deals, deal_id, "Deal")
        return timeline.deal_timeline(conn, deal_id)


@router.get("/{deal_id}/delete-impact")
def deal_delete_impact(request: Request, deal_id: int) -> dict:
    with transaction(request) as conn:
        return deletes.impact(conn, "deal", deal_id)


@router.delete("/{deal_id}")
def delete_deal(request: Request, deal_id: int) -> dict:
    with transaction(request) as conn:
        return deletes.delete_record(conn, "deal", deal_id)
