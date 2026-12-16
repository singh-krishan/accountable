"""Sample data: 6 organizations, 15 contacts, 25 deals and 30 activities (spec section 3.7).

Every date is worked out from the day the seed runs, so overdue follow-ups, late deals and the
12-month charts look right whenever it runs. There is no randomness: the same day gives the
same data.

Reset the database to the sample data with: npm run seed
"""

import calendar
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, delete, insert

from backend.app import clock
from backend.app.db import activities, contacts, deals, organizations
from backend.app.services.stages import STAGE_PROBABILITY, STAGES, stage_change_text

ORGANIZATIONS = [
    (
        "Alder & Finch Manufacturing",
        "https://alderfinch.example",
        "Manufacturing",
        "Family-run maker of packaging machinery. Two plants, about 400 staff.",
    ),
    (
        "Brightwater Health",
        "https://brightwaterhealth.example",
        "Healthcare",
        "Regional group of clinics. Buying decisions go through the operations board.",
    ),
    (
        "Copperline Logistics",
        "https://copperline.example",
        "Logistics",
        "Haulage and warehousing across the north. Fleet of about 120 vans.",
    ),
    (
        "Kestrel Software",
        "https://kestrel.example",
        "Software",
        "Product studio with around 60 developers. Renews tools every January.",
    ),
    (
        "Juniper Retail Group",
        "https://juniperretail.example",
        "Retail",
        "Twenty-eight stores. Head office wants better footfall figures.",
    ),
    (
        "Saltmarsh Hotels",
        "https://saltmarshhotels.example",
        "Hospitality",
        "Four coastal hotels. Busy season runs May to September.",
    ),
]

# name, email, phone, job title, organization (or None), status
CONTACTS = [
    (
        "Dana Okafor",
        "dana.okafor@copperline.example",
        "+1 312 555 0142",
        "Head of Operations",
        "Copperline Logistics",
        "customer",
    ),
    (
        "Owen Price",
        "owen.price@copperline.example",
        "+1 312 555 0178",
        "Fleet Manager",
        "Copperline Logistics",
        "qualified",
    ),
    (
        "Priya Raman",
        "priya.raman@brightwaterhealth.example",
        "+1 617 555 0110",
        "Director of Clinical Services",
        "Brightwater Health",
        "customer",
    ),
    (
        "Grace Liu",
        "grace.liu@brightwaterhealth.example",
        "+1 617 555 0133",
        "IT Lead",
        "Brightwater Health",
        "qualified",
    ),
    ("Nora Quinn", "nora.quinn@brightwaterhealth.example", None, "Practice Manager", "Brightwater Health", "lead"),
    (
        "Tom Whitaker",
        "tom.whitaker@alderfinch.example",
        "+1 414 555 0191",
        "Plant Director",
        "Alder & Finch Manufacturing",
        "customer",
    ),
    (
        "Hannah Cole",
        "hannah.cole@alderfinch.example",
        "+1 414 555 0127",
        "Quality Manager",
        "Alder & Finch Manufacturing",
        "qualified",
    ),
    (
        "Ben Carter",
        "ben.carter@alderfinch.example",
        None,
        "Maintenance Engineer",
        "Alder & Finch Manufacturing",
        "lead",
    ),
    (
        "Lena Fischer",
        "lena.fischer@kestrel.example",
        "+1 206 555 0165",
        "Engineering Manager",
        "Kestrel Software",
        "customer",
    ),
    ("Amir Haddad", "amir.haddad@kestrel.example", "+1 206 555 0102", "CTO", "Kestrel Software", "lead"),
    (
        "Marcus Bell",
        "marcus.bell@juniperretail.example",
        "+1 503 555 0158",
        "Head of Stores",
        "Juniper Retail Group",
        "customer",
    ),
    ("Chloe Martin", "chloe.martin@juniperretail.example", None, "Marketing Lead", "Juniper Retail Group", "lead"),
    (
        "Sofia Alvarez",
        "sofia.alvarez@saltmarshhotels.example",
        "+1 305 555 0181",
        "General Manager",
        "Saltmarsh Hotels",
        "qualified",
    ),
    ("Ravi Menon", "ravi.menon@saltmarshhotels.example", "+1 305 555 0119", "IT Manager", "Saltmarsh Hotels", "lead"),
    ("Jonah Reyes", "jonah@reyesconsulting.example", "+1 415 555 0173", "Independent consultant", None, "lead"),
]

# Open deals: name, organization, contact, stage, value, close date in days from today.
OPEN_DEALS = [
    ("Warehouse sensors pilot", "Copperline Logistics", "Dana Okafor", "new", 18000, 70),
    ("Front desk tablets", "Saltmarsh Hotels", "Sofia Alvarez", "new", 9500, 54),
    ("Clinic scheduling rollout", "Brightwater Health", "Priya Raman", "qualified", 42000, 44),
    ("Store footfall analytics", "Juniper Retail Group", "Marcus Bell", "qualified", 27500, -9),  # late
    ("Plant maintenance contract", "Alder & Finch Manufacturing", "Tom Whitaker", "proposal", 64000, 12),
    ("Developer seats renewal", "Kestrel Software", "Lena Fischer", "proposal", 31000, 34),
    ("Fleet tracking upgrade", "Copperline Logistics", "Dana Okafor", "negotiation", 88000, -5),  # late
    ("Guest Wi-Fi refresh", "Saltmarsh Hotels", "Ravi Menon", "negotiation", 23000, 15),
]

# Closed deals: name, organization, contact, stage, value, (months ago, day of month), last open stage.
CLOSED_DEALS = [
    ("Ward tablets phase 2", "Brightwater Health", "Priya Raman", "won", 14000, (0, 3), "negotiation"),
    ("Line sensors retrofit", "Alder & Finch Manufacturing", "Tom Whitaker", "won", 30000, (1, 21), "negotiation"),
    ("Annual support plan", "Kestrel Software", "Lena Fischer", "won", 22000, (1, 6), "negotiation"),
    ("POS integration", "Juniper Retail Group", "Marcus Bell", "won", 18500, (2, 14), "negotiation"),
    ("Route planning licences", "Copperline Logistics", "Owen Price", "won", 26000, (3, 25), "negotiation"),
    ("Patient portal", "Brightwater Health", "Grace Liu", "won", 18000, (3, 4), "negotiation"),
    ("Spa booking system", "Saltmarsh Hotels", "Sofia Alvarez", "won", 9800, (4, 19), "negotiation"),
    ("Quality audit tooling", "Alder & Finch Manufacturing", "Hannah Cole", "won", 21000, (5, 8), "negotiation"),
    ("CI pipeline seats", "Kestrel Software", "Lena Fischer", "won", 16000, (6, 24), "negotiation"),
    ("Loyalty app", "Juniper Retail Group", "Marcus Bell", "won", 22000, (6, 3), "negotiation"),
    ("Dock scheduling", "Copperline Logistics", "Dana Okafor", "won", 15500, (8, 16), "negotiation"),
    ("Staff rota module", "Saltmarsh Hotels", "Ravi Menon", "won", 11000, (9, 27), "negotiation"),
    ("Starter licences", "Kestrel Software", "Lena Fischer", "won", 12000, (11, 22), "negotiation"),
    ("Shelf labels trial", "Juniper Retail Group", "Chloe Martin", "lost", 19000, (2, 2), "proposal"),
    ("Conference AV", "Saltmarsh Hotels", "Sofia Alvarez", "lost", 8000, (4, 11), "new"),
    ("Forklift telemetry", "Copperline Logistics", "Owen Price", "lost", 30000, (7, 20), "negotiation"),
    ("Security review", "Kestrel Software", "Amir Haddad", "lost", 22000, (10, 17), "proposal"),
]

# Activities: kind, on ("deal" or "contact", name), description, days ago, hour,
# follow-up in days from today (or None), done.
ACTIVITIES = [
    ("email", ("deal", "Store footfall analytics"), "Sent the NDA to Marcus for signature.", 12, 10, -7, False),
    (
        "email",
        ("deal", "Fleet tracking upgrade"),
        "Dana asked for revised pricing for 40 vans before the board meets.",
        9,
        14,
        -6,
        False,
    ),
    ("call", ("contact", "Priya Raman"), "Priya wants pilot dates agreed with the clinic leads.", 6, 11, -3, False),
    (
        "call",
        ("deal", "Plant maintenance contract"),
        "Tom has read the proposal and wants to go through the service levels.",
        4,
        9,
        1,
        False,
    ),
    (
        "email",
        ("deal", "Guest Wi-Fi refresh"),
        "Ravi asked for the access point survey from our site visit.",
        2,
        16,
        3,
        False,
    ),
    (
        "note",
        ("contact", "Lena Fischer"),
        "Seat count looks higher this year. Check before the renewal quote.",
        3,
        15,
        7,
        False,
    ),
    (
        "call",
        ("deal", "Warehouse sensors pilot"),
        "Dana is keen to see the sensors working at the Leeds depot.",
        5,
        13,
        11,
        False,
    ),
    (
        "call",
        ("deal", "Clinic scheduling rollout"),
        "Discovery call with Priya and Grace. Three clinics in the first wave.",
        20,
        10,
        -14,
        True,
    ),
    ("email", ("deal", "Developer seats renewal"), "Sent last year's usage report to Lena.", 15, 9, -10, True),
    (
        "call",
        ("contact", "Amir Haddad"),
        "Intro call. Amir is reviewing tooling budgets for next year.",
        25,
        15,
        -18,
        True,
    ),
    ("call", ("deal", "Guest Wi-Fi refresh"), "Ravi wants the rollout split across two weekends.", 1, 16, None, False),
    (
        "email",
        ("deal", "Clinic scheduling rollout"),
        "Sent the clinic scheduling deck and pricing tiers.",
        2,
        11,
        None,
        False,
    ),
    ("note", ("contact", "Marcus Bell"), "Marcus is on leave until the 9th. Legal has the NDA.", 3, 15, None, False),
    ("call", ("deal", "Fleet tracking upgrade"), "Walked Dana through the van install plan.", 5, 14, None, False),
    (
        "note",
        ("deal", "Front desk tablets"),
        "Sofia wants tablets for check-in at all four hotels.",
        8,
        12,
        None,
        False,
    ),
    ("email", ("contact", "Chloe Martin"), "Chloe asked for case studies from other retailers.", 10, 10, None, False),
    ("note", ("contact", "Jonah Reyes"), "Jonah refers small manufacturers to us now and then.", 18, 17, None, False),
    ("call", ("contact", "Nora Quinn"), "Nora asked how other practices handle no-shows.", 13, 11, None, False),
    (
        "note",
        ("contact", "Ben Carter"),
        "Ben will be the day-to-day contact for the maintenance work.",
        16,
        14,
        None,
        False,
    ),
    (
        "email",
        ("deal", "Plant maintenance contract"),
        "Sent the proposal with three service levels.",
        11,
        9,
        None,
        False,
    ),
    (
        "call",
        ("contact", "Grace Liu"),
        "Grace confirmed single sign-on is a must for the clinic rollout.",
        22,
        16,
        None,
        False,
    ),
    ("note", ("deal", "Warehouse sensors pilot"), "Pilot would cover one depot for eight weeks.", 30, 10, None, False),
    ("call", ("deal", "Ward tablets phase 2"), "Priya signed off phase 2 for the remaining wards.", 4, 10, None, False),
    ("email", ("deal", "Line sensors retrofit"), "Sent the signed order back to Tom.", 18, 12, None, False),
    ("note", ("deal", "Annual support plan"), "Renewed for another year at the same price.", 32, 9, None, False),
    (
        "call",
        ("deal", "Shelf labels trial"),
        "Juniper chose a cheaper supplier for the shelf labels.",
        66,
        15,
        None,
        False,
    ),
    (
        "note",
        ("deal", "Forklift telemetry"),
        "Lost on price. Owen says to try again next budget round.",
        220,
        11,
        None,
        False,
    ),
    ("email", ("contact", "Hannah Cole"), "Sent Hannah the audit checklist template.", 40, 10, None, False),
    ("call", ("contact", "Owen Price"), "Owen is happy with the route planning so far.", 50, 14, None, False),
    ("note", ("contact", "Sofia Alvarez"), "Sofia prefers calls before 10am.", 60, 9, None, False),
]


def _at(day: date, hour: int) -> datetime:
    return datetime.combine(day, time(hour, 0))


def months_ago(today: date, months: int, day: int) -> date:
    """`day` of the month `months` before today's, never after today."""
    year, month = today.year, today.month - months
    while month < 1:
        month += 12
        year -= 1
    result = date(year, month, min(day, calendar.monthrange(year, month)[1]))
    return min(result, today)


def window_start(today: date) -> date:
    """First day of the 12-month window the dashboard covers."""
    return months_ago(today, 11, 1)


def load(conn: Connection, today: date | None = None, now: datetime | None = None) -> None:
    """Empty the tables and fill them with the sample data."""
    today = today or clock.today()
    now = now or clock.now()
    for table in (activities, deals, contacts, organizations):
        conn.execute(delete(table))

    org_ids: dict[str, int] = {}
    for i, (name, website, industry, notes) in enumerate(ORGANIZATIONS):
        created = _at(today - timedelta(days=400 - i * 10), 9)
        org_ids[name] = conn.execute(
            insert(organizations)
            .values(name=name, website=website, industry=industry, notes=notes, created_at=created, updated_at=created)
            .returning(organizations.c.id)
        ).scalar_one()

    contact_ids: dict[str, int] = {}
    for i, (name, email, phone, title, org, status) in enumerate(CONTACTS):
        created = _at(today - timedelta(days=380 - i * 12), 10)
        contact_ids[name] = conn.execute(
            insert(contacts)
            .values(
                name=name,
                email=email,
                phone=phone,
                job_title=title,
                organization_id=org_ids[org] if org else None,
                status=status,
                created_at=created,
                updated_at=created,
            )
            .returning(contacts.c.id)
        ).scalar_one()

    deal_ids: dict[str, int] = {}
    positions = {stage: 0 for stage in STAGES}
    stage_history: list[tuple[str, str, str, datetime]] = []

    def add_deal(name, org, contact, stage, value, close, created, path):
        deal_ids[name] = conn.execute(
            insert(deals)
            .values(
                name=name,
                organization_id=org_ids[org],
                contact_id=contact_ids[contact],
                stage=stage,
                value=value,
                probability=STAGE_PROBABILITY[stage],
                close_date=close,
                position=positions[stage],
                created_at=created,
                updated_at=created,
            )
            .returning(deals.c.id)
        ).scalar_one()
        positions[stage] += 1
        stage_history.extend((name, a, b, when) for a, b, when in path)

    for i, (name, org, contact, stage, value, close_in) in enumerate(OPEN_DEALS):
        steps = STAGES.index(stage)
        created = _at(today - timedelta(days=24 + steps * 12 + i), 9)
        path = [
            (STAGES[s], STAGES[s + 1], _at(today - timedelta(days=24 + (steps - s - 1) * 12 + i - 10), 11))
            for s in range(steps)
        ]
        add_deal(name, org, contact, stage, value, today + timedelta(days=close_in), created, path)

    start = window_start(today)
    for name, org, contact, stage, value, (ago, day), last_open in CLOSED_DEALS:
        close = months_ago(today, ago, day)
        created_day = max(start, close - timedelta(days=45))
        steps = STAGES.index(last_open)
        span = (close - created_day).days
        path = [
            (STAGES[s], STAGES[s + 1], _at(created_day + timedelta(days=span * (s + 1) // (steps + 2)), 11))
            for s in range(steps)
        ]
        path.append((last_open, stage, _at(close, 15)))
        add_deal(name, org, contact, stage, value, close, _at(created_day, 9), path)

    for name, from_stage, to_stage, when in stage_history:
        conn.execute(
            insert(activities).values(
                kind="stage_change",
                deal_id=deal_ids[name],
                description=stage_change_text(from_stage, to_stage),
                occurred_at=when,
                from_stage=from_stage,
                to_stage=to_stage,
                done=False,
                created_at=when,
                updated_at=when,
            )
        )

    for kind, (target, name), text, days_ago, hour, follow_up, done in ACTIVITIES:
        when = _at(today - timedelta(days=days_ago), hour)
        conn.execute(
            insert(activities).values(
                kind=kind,
                deal_id=deal_ids[name] if target == "deal" else None,
                contact_id=contact_ids[name] if target == "contact" else None,
                description=text,
                occurred_at=when,
                follow_up_date=today + timedelta(days=follow_up) if follow_up is not None else None,
                done=done,
                created_at=when,
                updated_at=when,
            )
        )


def main() -> None:
    from backend.app.config import db_path
    from backend.app.db import make_engine, metadata

    path = db_path()
    engine = make_engine(path)
    metadata.create_all(engine)
    with engine.begin() as conn:
        load(conn)
    print(f"Reset {path} to the sample data.")


if __name__ == "__main__":
    main()
