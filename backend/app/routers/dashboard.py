from fastapi import APIRouter, Request

from backend.app import clock
from backend.app.routers.common import transaction
from backend.app.services import dashboard

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("")
def get_dashboard(request: Request) -> dict:
    with transaction(request) as conn:
        return dashboard.build(conn, clock.today())
