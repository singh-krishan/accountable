import pytest

from backend.tests import factories as f


@pytest.fixture
def ids(engine):
    with engine.begin() as conn:
        acme = f.org(conn, "Acme", industry="Software")
        ada = f.contact(conn, "Ada", organization_id=acme, status="customer", email="ada@acme.example")
        f.contact(conn, "Lee", status="lead")
        deal = f.deal(conn, "Big deal", organization_id=acme, contact_id=ada, stage="proposal", value=10000)
        f.activity(conn, deal_id=deal, description="Called")
    return {"acme": acme, "ada": ada, "deal": deal}


# Organizations ------------------------------------------------------------------


def test_organizations_crud(client, ids):
    listed = client.get("/api/organizations").json()
    assert listed[0] | {} == listed[0] and listed[0]["contact_count"] == 1
    assert listed[0]["open_deal_count"] == 1 and listed[0]["open_value"] == 10000

    created = client.post("/api/organizations", json={"name": "  Beta  ", "website": "beta.example"})
    assert created.status_code == 201
    body = created.json()
    assert body["name"] == "Beta" and body["website"] == "https://beta.example"

    updated = client.patch(f"/api/organizations/{body['id']}", json={"industry": "Retail"}).json()
    assert updated["industry"] == "Retail" and updated["name"] == "Beta"

    detail = client.get(f"/api/organizations/{ids['acme']}").json()
    assert [c["name"] for c in detail["contacts"]] == ["Ada"]
    assert [d["name"] for d in detail["deals"]] == ["Big deal"]


def test_organization_needs_a_name(client):
    res = client.post("/api/organizations", json={"name": "   "})
    assert res.status_code == 422
    assert res.json() == {"errors": {"name": "Name is required."}}


def test_organization_website_must_look_like_one(client):
    res = client.post("/api/organizations", json={"name": "X", "website": "not a site"})
    assert res.json()["errors"]["website"].startswith("Enter a web address")


def test_organization_delete_impact_and_delete(client, ids):
    impact = client.get(f"/api/organizations/{ids['acme']}/delete-impact").json()
    assert (impact["contacts"], impact["deals"], impact["deals_value"], impact["activities"]) == (1, 1, 10000, 1)
    assert client.delete(f"/api/organizations/{ids['acme']}").status_code == 200
    assert client.get(f"/api/organizations/{ids['acme']}").status_code == 404
    assert [c["name"] for c in client.get("/api/contacts").json()] == ["Lee"]
    assert client.get("/api/deals").json() == []


# Contacts -------------------------------------------------------------------------


def test_contacts_list_filter_and_detail(client, ids):
    everyone = client.get("/api/contacts").json()
    assert [c["name"] for c in everyone] == ["Ada", "Lee"]
    assert everyone[0]["organization_name"] == "Acme"
    assert [c["name"] for c in client.get("/api/contacts?status=lead").json()] == ["Lee"]
    assert client.get("/api/contacts?status=nobody").status_code == 422
    detail = client.get(f"/api/contacts/{ids['ada']}").json()
    assert [d["name"] for d in detail["deals"]] == ["Big deal"]


def test_contact_create_update_and_validation(client, ids):
    res = client.post("/api/contacts", json={"name": "", "email": "nope"})
    assert res.status_code == 422
    assert set(res.json()["errors"]) == {"name", "email"}
    created = client.post(
        "/api/contacts", json={"name": "Max", "organization_id": ids["acme"], "status": "qualified"}
    ).json()
    assert created["organization_name"] == "Acme"
    updated = client.patch(
        f"/api/contacts/{created['id']}", json={"status": "customer", "organization_id": None}
    ).json()
    assert updated["status"] == "customer" and updated["organization_id"] is None
    assert client.post("/api/contacts", json={"name": "Ghost", "organization_id": 999}).status_code == 422


def test_moving_a_contact_releases_their_deals_at_the_old_organization(client, ids):
    """Spec concern 5: a deal's main contact works at the deal's organization."""
    other = client.post("/api/organizations", json={"name": "Other"}).json()["id"]
    client.patch(f"/api/contacts/{ids['ada']}", json={"organization_id": other})
    deal = client.get(f"/api/deals/{ids['deal']}").json()
    assert deal["organization_id"] == ids["acme"] and deal["contact_id"] is None
    # The deal can still be edited, and its activities stay with it.
    assert client.patch(f"/api/deals/{ids['deal']}", json={"value": 12000}).status_code == 200
    assert [e["description"] for e in client.get(f"/api/deals/{ids['deal']}/timeline").json()] == ["Called"]
    # Deleting the contact's new organization leaves the old one's deal alone.
    assert client.get(f"/api/organizations/{other}/delete-impact").json()["deals"] == 0


def test_a_contact_staying_put_keeps_their_deals(client, ids):
    client.patch(f"/api/contacts/{ids['ada']}", json={"job_title": "CTO"})
    assert client.get(f"/api/deals/{ids['deal']}").json()["contact_id"] == ids["ada"]


def test_a_contact_leaving_every_organization_keeps_no_deals(client, ids):
    client.patch(f"/api/contacts/{ids['ada']}", json={"organization_id": None})
    assert client.get(f"/api/deals/{ids['deal']}").json()["contact_id"] is None


def test_contact_timeline_and_delete(client, ids):
    timeline = client.get(f"/api/contacts/{ids['ada']}/timeline").json()
    assert [e["description"] for e in timeline] == ["Called"]
    assert client.get(f"/api/contacts/{ids['ada']}/delete-impact").json()["deals"] == 1
    client.delete(f"/api/contacts/{ids['ada']}")
    assert client.get("/api/deals").json() == []


# Deals ------------------------------------------------------------------------------


def test_deals_list_has_names_expected_and_late(client, ids):
    deal = client.get("/api/deals").json()[0]
    assert deal["organization_name"] == "Acme" and deal["contact_name"] == "Ada"
    assert deal["expected"] == 5000 and deal["late"] is False


def test_deal_needs_its_required_fields(client):
    res = client.post("/api/deals", json={"name": ""})
    assert res.status_code == 422
    assert set(res.json()["errors"]) == {"name", "organization_id", "stage", "value"}


def test_deal_value_and_probability_limits(client, ids):
    base = {"name": "X", "organization_id": ids["acme"], "stage": "new"}
    assert client.post("/api/deals", json=base | {"value": -1}).json()["errors"]["value"] == "Value must be 0 or more."
    assert (
        client.post("/api/deals", json=base | {"value": 1.5}).json()["errors"]["value"]
        == "Value must be a whole number."
    )
    res = client.post("/api/deals", json=base | {"value": 1, "probability": 101})
    assert res.json()["errors"]["probability"] == "Probability must be between 0 and 100."


def test_deal_stage_change_through_the_form(client, ids):
    deal = client.patch(f"/api/deals/{ids['deal']}", json={"stage": "won"}).json()
    assert (deal["stage"], deal["probability"], deal["close_date"]) == ("won", 100, "2026-12-07")
    timeline = client.get(f"/api/deals/{ids['deal']}/timeline").json()
    assert timeline[0]["description"] == "Moved from Proposal to Won"


def test_deal_form_resends_unchanged_fields_without_side_effects(client, ids):
    current = client.get(f"/api/deals/{ids['deal']}").json()
    form = {
        k: current[k] for k in ("name", "organization_id", "contact_id", "stage", "value", "probability", "close_date")
    }
    assert client.patch(f"/api/deals/{ids['deal']}", json=form | {"name": "Renamed"}).json()["name"] == "Renamed"
    assert client.get(f"/api/deals/{ids['deal']}/timeline").json()[0]["kind"] == "note"


def test_move_endpoint(client, ids):
    res = client.post(f"/api/deals/{ids['deal']}/move", json={"stage": "negotiation", "index": 0})
    assert res.status_code == 200
    body = res.json()
    assert body["deal"]["stage"] == "negotiation" and body["deal"]["probability"] == 75
    assert set(body["columns"]) == {"proposal", "negotiation"}
    assert client.post(f"/api/deals/{ids['deal']}/move", json={"stage": "nowhere", "index": 0}).status_code == 422


def test_deal_delete(client, ids):
    assert client.get(f"/api/deals/{ids['deal']}/delete-impact").json()["activities"] == 1
    client.delete(f"/api/deals/{ids['deal']}")
    assert client.get(f"/api/deals/{ids['deal']}").status_code == 404


# Activities -------------------------------------------------------------------------


def test_activity_create_edit_and_delete(client, ids):
    body = {
        "kind": "call",
        "contact_id": ids["ada"],
        "description": "Rang Ada",
        "occurred_at": "2026-12-07T08:30",
        "follow_up_date": "2026-12-10",
    }
    created = client.post("/api/activities", json=body)
    assert created.status_code == 201
    activity = created.json()
    assert activity["contact_name"] == "Ada" and activity["editable"] is True
    done = client.patch(f"/api/activities/{activity['id']}", json={"done": True}).json()
    assert done["done"] is True and done["description"] == "Rang Ada"
    assert client.delete(f"/api/activities/{activity['id']}").status_code == 200


def test_activity_needs_type_description_and_date(client, ids):
    res = client.post("/api/activities", json={"contact_id": ids["ada"]})
    assert set(res.json()["errors"]) == {"kind", "description", "occurred_at"}


def test_activity_needs_exactly_one_parent(client, ids):
    body = {"kind": "note", "description": "x", "occurred_at": "2026-12-07T08:30"}
    assert client.post("/api/activities", json=body).status_code == 422
    both = body | {"contact_id": ids["ada"], "deal_id": ids["deal"]}
    assert client.post("/api/activities", json=both).status_code == 422


def test_stage_changes_cannot_be_edited_or_deleted(client, ids):
    client.patch(f"/api/deals/{ids['deal']}", json={"stage": "negotiation"})
    entry = client.get(f"/api/deals/{ids['deal']}/timeline").json()[0]
    assert entry["kind"] == "stage_change"
    assert client.patch(f"/api/activities/{entry['id']}", json={"description": "x"}).status_code == 409
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 409


# Missing records ----------------------------------------------------------------------


@pytest.mark.parametrize(
    "method, url",
    [
        ("get", "/api/organizations/999"),
        ("get", "/api/contacts/999"),
        ("get", "/api/deals/999"),
        ("patch", "/api/deals/999"),
        ("delete", "/api/contacts/999"),
        ("get", "/api/deals/999/timeline"),
        ("delete", "/api/activities/999"),
    ],
)
def test_missing_records_give_404(client, method, url):
    kwargs = {"json": {}} if method == "patch" else {}
    assert getattr(client, method)(url, **kwargs).status_code == 404
