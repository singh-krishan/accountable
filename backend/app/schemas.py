"""What the API accepts. Responses are plain dicts built in the routers."""

import re
from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, StringConstraints, field_validator


def _blank_to_none(value):
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


Required = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
Optional = Annotated[str | None, BeforeValidator(_blank_to_none)]
OptionalId = Annotated[int | None, BeforeValidator(_blank_to_none)]
OptionalDate = Annotated[date | None, BeforeValidator(_blank_to_none)]

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityKind = Literal["note", "call", "email"]

EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
WEBSITE = re.compile(r"^https?://[^\s/]+\.[^\s/]+(/\S*)?$", re.IGNORECASE)


class Input(BaseModel):
    model_config = ConfigDict(extra="ignore")


class OrganizationIn(Input):
    name: Required
    website: Optional = None
    industry: Optional = None
    notes: Optional = None

    @field_validator("website")
    @classmethod
    def _website(cls, value: str | None) -> str | None:
        if value is None:
            return None
        if not re.match(r"^https?://", value, re.IGNORECASE):
            value = "https://" + value
        if not WEBSITE.match(value):
            raise ValueError("Enter a web address, such as example.com.")
        return value


class ContactIn(Input):
    name: Required
    email: Optional = None
    phone: Optional = None
    job_title: Optional = None
    organization_id: OptionalId = None
    status: Status = "lead"

    @field_validator("email")
    @classmethod
    def _email(cls, value: str | None) -> str | None:
        if value is not None and not EMAIL.match(value):
            raise ValueError("Enter an email address, such as name@example.com.")
        return value


class DealIn(Input):
    name: Required
    organization_id: int
    contact_id: OptionalId = None
    stage: Stage
    value: Annotated[int, Field(ge=0, strict=False)]
    probability: Annotated[int | None, BeforeValidator(_blank_to_none), Field(ge=0, le=100)] = None
    close_date: OptionalDate = None


class MoveIn(Input):
    stage: Stage
    index: Annotated[int, Field(ge=0)]


class ActivityIn(Input):
    kind: ActivityKind
    contact_id: OptionalId = None
    deal_id: OptionalId = None
    description: Required
    occurred_at: datetime
    follow_up_date: OptionalDate = None
    done: bool = False


class ActivityPatch(Input):
    kind: ActivityKind
    description: Required
    occurred_at: datetime
    follow_up_date: OptionalDate = None
    done: bool = False
