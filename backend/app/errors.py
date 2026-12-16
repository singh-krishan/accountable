"""Errors the services raise, and how the API reports them."""

from collections.abc import Mapping, Sequence
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import ValidationError

LABELS = {
    "name": "Name",
    "organization_id": "Organization",
    "contact_id": "Contact",
    "deal_id": "Deal",
    "stage": "Stage",
    "value": "Value",
    "probability": "Probability",
    "close_date": "Close date",
    "email": "Email",
    "website": "Website",
    "status": "Status",
    "kind": "Type",
    "description": "Description",
    "occurred_at": "Date",
    "follow_up_date": "Follow-up date",
    "index": "Position",
}


class FieldErrors(Exception):
    """One or more fields are wrong. Reported as 422 {"errors": {field: message}}."""

    def __init__(self, errors: dict[str, str]):
        super().__init__(errors)
        self.errors = errors


class NotFound(Exception):
    def __init__(self, what: str):
        super().__init__(what)
        self.what = what


class Refused(Exception):
    """The request is understood but not allowed, such as editing a stage change."""


def _message(err: dict) -> str:
    field = str(err["loc"][-1]) if err.get("loc") else ""
    label = LABELS.get(field, field.replace("_", " ").capitalize())
    kind = err.get("type", "")
    if kind in {"missing", "string_too_short"} or (kind.endswith("_type") and err.get("input") is None):
        return f"{label} is required."
    if kind == "value_error":
        return str(err.get("ctx", {}).get("error", err["msg"]))
    if kind in {"greater_than_equal", "less_than_equal"}:
        limit = err.get("ctx", {})
        if field == "probability":
            return "Probability must be between 0 and 100."
        if "ge" in limit:
            return f"{label} must be {limit['ge']} or more."
        return f"{label} must be {limit['le']} or less."
    if kind in {"int_parsing", "int_from_float", "int_type"}:
        return f"{label} must be a whole number."
    if kind in {
        "date_from_datetime_parsing",
        "date_parsing",
        "date_type",
        "datetime_from_date_parsing",
        "datetime_parsing",
    }:
        return f"{label} must be a date."
    if kind == "literal_error" or kind == "enum":
        return f"Choose a {label.lower()} from the list."
    return err.get("msg", "This value is not valid.")


def errors_from_pydantic(errors: Sequence[Mapping[str, Any]]) -> dict[str, str]:
    out: dict[str, str] = {}
    for err in errors:
        loc = [p for p in err.get("loc", ()) if p != "body"]
        field = str(loc[-1]) if loc else "body"
        out.setdefault(field, _message({**err, "loc": loc}))
    return out


def install(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def _request_invalid(_req: Request, exc: RequestValidationError):
        return JSONResponse({"errors": errors_from_pydantic(exc.errors())}, status_code=422)

    @app.exception_handler(ValidationError)
    async def _model_invalid(_req: Request, exc: ValidationError):
        return JSONResponse({"errors": errors_from_pydantic(exc.errors())}, status_code=422)

    @app.exception_handler(FieldErrors)
    async def _fields(_req: Request, exc: FieldErrors):
        return JSONResponse({"errors": exc.errors}, status_code=422)

    @app.exception_handler(NotFound)
    async def _not_found(_req: Request, exc: NotFound):
        return JSONResponse({"detail": f"{exc.what} not found."}, status_code=404)

    @app.exception_handler(Refused)
    async def _refused(_req: Request, exc: Refused):
        return JSONResponse({"detail": str(exc)}, status_code=409)
