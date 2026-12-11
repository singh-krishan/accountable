"""The database: four tables in SQLite, through SQLAlchemy Core (spec section 3.3)."""

from pathlib import Path

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Engine,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    and_,
    create_engine,
    event,
    inspect,
    or_,
)

STAGES = ("new", "qualified", "proposal", "negotiation", "won", "lost")
STATUSES = ("lead", "qualified", "customer")
ACTIVITY_KINDS = ("note", "call", "email", "stage_change")

metadata = MetaData()


def _timestamps() -> list[Column]:
    return [
        Column("created_at", DateTime, nullable=False),
        Column("updated_at", DateTime, nullable=False),
    ]


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    *_timestamps(),
)

_contact_status = Column("status", String, nullable=False, default="lead")
contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="CASCADE"), index=True),
    _contact_status,
    *_timestamps(),
    CheckConstraint(_contact_status.in_(STATUSES), name="ck_contact_status"),
)

_deal_stage = Column("stage", String, nullable=False)
_deal_value = Column("value", Integer, nullable=False)
_deal_probability = Column("probability", Integer, nullable=False)
deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False, index=True),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="CASCADE"), index=True),
    _deal_stage,
    _deal_value,
    _deal_probability,
    Column("close_date", Date),
    Column("position", Integer, nullable=False, default=0),
    *_timestamps(),
    CheckConstraint(_deal_stage.in_(STAGES), name="ck_deal_stage"),
    CheckConstraint(_deal_value >= 0, name="ck_deal_value"),
    CheckConstraint(and_(_deal_probability >= 0, _deal_probability <= 100), name="ck_deal_probability"),
)

_act_kind = Column("kind", String, nullable=False)
_act_contact = Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="CASCADE"), index=True)
_act_deal = Column("deal_id", Integer, ForeignKey("deals.id", ondelete="CASCADE"), index=True)
activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    _act_kind,
    _act_contact,
    _act_deal,
    Column("description", Text, nullable=False, default=""),
    Column("occurred_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, default=False),
    Column("from_stage", String),
    Column("to_stage", String),
    *_timestamps(),
    CheckConstraint(_act_kind.in_(ACTIVITY_KINDS), name="ck_activity_kind"),
    # Exactly one of contact and deal.
    CheckConstraint(
        or_(and_(_act_contact.is_(None), _act_deal.is_not(None)), and_(_act_contact.is_not(None), _act_deal.is_(None))),
        name="ck_activity_one_parent",
    ),
    # Stage changes always belong to a deal.
    CheckConstraint(or_(_act_kind != "stage_change", _act_deal.is_not(None)), name="ck_stage_change_on_deal"),
)


def make_engine(path: Path | str) -> Engine:
    engine = create_engine(f"sqlite:///{path}")

    # SQLite leaves foreign keys off unless each connection turns them on. A PRAGMA has no
    # SQLAlchemy Core form, so this is the one statement written out (SQLAlchemy's own recipe).
    @event.listens_for(engine, "connect")
    def _on_connect(dbapi_conn, _record):
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return engine


def init_db(engine: Engine) -> bool:
    """Create the tables, and fill a brand-new database with the sample data.

    Only a database without tables counts as new, so one you have emptied by hand stays empty.
    Returns True if it seeded.
    """
    from backend.app import seed  # local import: seed uses the tables above

    is_new = not inspect(engine).has_table("organizations")
    metadata.create_all(engine)
    if is_new:
        with engine.begin() as conn:
            seed.load(conn)
    return is_new
