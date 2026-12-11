from datetime import datetime

from backend.app.services import deals as deal_service
from backend.app.services import timeline
from backend.tests import factories as f
from backend.tests.conftest import NOW, TODAY


def test_a_contacts_timeline_includes_activities_on_their_deals(conn):
    org = f.org(conn)
    ada = f.contact(conn, "Ada", organization_id=org)
    bob = f.contact(conn, "Bob", organization_id=org)
    deal = f.deal(conn, "Big deal", organization_id=org, contact_id=ada)
    other = f.deal(conn, "Bob deal", organization_id=org, contact_id=bob)
    f.activity(conn, contact_id=ada, description="On Ada", occurred_at=datetime(2026, 12, 1, 9))
    f.activity(conn, deal_id=deal, description="On her deal", occurred_at=datetime(2026, 12, 3, 9))
    f.activity(conn, deal_id=other, description="Not hers", occurred_at=datetime(2026, 12, 4, 9))
    entries = timeline.contact_timeline(conn, ada)
    assert [e["description"] for e in entries] == ["On her deal", "On Ada"]
    assert entries[0]["deal_name"] == "Big deal"


def test_timelines_are_newest_first_with_stage_changes(conn):
    deal = f.deal(conn, stage="proposal")
    f.activity(conn, deal_id=deal, description="Old call", kind="call", occurred_at=datetime(2026, 11, 1, 9))
    f.activity(conn, deal_id=deal, description="Newer note", occurred_at=datetime(2026, 12, 6, 9))
    deal_service.update_deal(conn, deal, {"stage": "negotiation"}, today=TODAY, now=NOW)
    entries = timeline.deal_timeline(conn, deal)
    assert [e["description"] for e in entries] == ["Moved from Proposal to Negotiation", "Newer note", "Old call"]
    assert [e["editable"] for e in entries] == [False, True, True]


def test_the_timeline_follows_a_change_of_main_contact(conn):
    org = f.org(conn)
    ada, bob = f.contact(conn, "Ada", organization_id=org), f.contact(conn, "Bob", organization_id=org)
    deal = f.deal(conn, organization_id=org, contact_id=ada)
    f.activity(conn, deal_id=deal, description="Deal note")
    deal_service.update_deal(conn, deal, {"contact_id": bob}, today=TODAY, now=NOW)
    assert timeline.contact_timeline(conn, ada) == []
    assert [e["description"] for e in timeline.contact_timeline(conn, bob)] == ["Deal note"]
