import pytest
from sqlalchemy import insert, select

from backend.app.db import activities, contacts, deals, organizations
from backend.app.errors import NotFound
from backend.app.services import deletes
from backend.tests import factories as f


@pytest.fixture
def world(conn):
    """Two organizations. Acme has two contacts, three deals and activities on each."""
    acme, other = f.org(conn, "Acme"), f.org(conn, "Other")
    ada = f.contact(conn, "Ada", organization_id=acme)
    bob = f.contact(conn, "Bob", organization_id=acme)
    zed = f.contact(conn, "Zed", organization_id=other)
    d1 = f.deal(conn, "Ada deal", organization_id=acme, contact_id=ada, value=1000)
    d2 = f.deal(conn, "Ada deal 2", organization_id=acme, contact_id=ada, value=2000)
    d3 = f.deal(conn, "Acme no contact", organization_id=acme, value=4000)
    d4 = f.deal(conn, "Other deal", organization_id=other, contact_id=zed, value=8000)
    for contact_id in (ada, bob, zed):
        f.activity(conn, contact_id=contact_id)
    for deal_id in (d1, d1, d2, d3, d4):
        f.activity(conn, deal_id=deal_id)
    return {"acme": acme, "other": other, "ada": ada, "bob": bob, "zed": zed, "d1": d1, "d2": d2, "d3": d3, "d4": d4}


def names(conn, table):
    return sorted(conn.execute(select(table.c.name)).scalars())


def test_organization_impact_counts_everything_that_goes(conn, world):
    assert deletes.impact(conn, "organization", world["acme"]) == {
        "kind": "organization",
        "id": world["acme"],
        "name": "Acme",
        "contacts": 2,
        "deals": 3,
        "deals_value": 7000,
        "activities": 6,
        "deal_names": ["Acme no contact", "Ada deal 2", "Ada deal"],
    }


def test_deleting_an_organization_removes_exactly_its_records(conn, world):
    deletes.delete_record(conn, "organization", world["acme"])
    assert names(conn, organizations) == ["Other"]
    assert names(conn, contacts) == ["Zed"]
    assert names(conn, deals) == ["Other deal"]
    assert f.count(conn, activities) == 2


def test_contact_impact_counts_their_deals_and_activities(conn, world):
    assert deletes.impact(conn, "contact", world["ada"]) == {
        "kind": "contact",
        "id": world["ada"],
        "name": "Ada",
        "contacts": 0,
        "deals": 2,
        "deals_value": 3000,
        "activities": 4,
        "deal_names": ["Ada deal 2", "Ada deal"],
    }


def test_deleting_a_contact_removes_their_main_contact_deals(conn, world):
    deletes.delete_record(conn, "contact", world["ada"])
    assert names(conn, contacts) == ["Bob", "Zed"]
    assert names(conn, deals) == ["Acme no contact", "Other deal"]
    assert f.count(conn, activities) == 4


def test_deal_impact_and_delete(conn, world):
    assert deletes.impact(conn, "deal", world["d1"])["activities"] == 2
    deletes.delete_record(conn, "deal", world["d1"])
    assert "Ada deal" not in names(conn, deals)
    assert f.count(conn, activities) == 6
    assert len(names(conn, contacts)) == 3


def test_a_contact_who_moved_takes_their_old_deals_with_them(conn, world):
    """Data written before a move cleared the main contact (or by hand) can still have a deal whose
    main contact works elsewhere. The cascade would delete it with the contact, so the impact counts it."""
    from sqlalchemy import update

    conn.execute(update(contacts).where(contacts.c.id == world["zed"]).values(organization_id=world["acme"]))
    impact = deletes.impact(conn, "organization", world["acme"])
    assert impact["contacts"] == 3 and impact["deals"] == 4
    deletes.delete_record(conn, "organization", world["acme"])
    assert names(conn, deals) == []


def test_missing_records_are_not_found(conn):
    with pytest.raises(NotFound):
        deletes.impact(conn, "deal", 404)


def test_a_failure_part_way_leaves_nothing_changed(engine):
    with engine.begin() as conn:
        org = f.org(conn, "Acme")
        f.deal(conn, organization_id=org)
    with pytest.raises(RuntimeError), engine.begin() as conn:
        deletes.delete_record(conn, "organization", org)
        raise RuntimeError("power cut")
    with engine.connect() as conn:
        assert f.count(conn, organizations) == 1
        assert f.count(conn, deals) == 1


def test_stage_changes_go_with_their_deal(conn):
    from backend.tests.conftest import NOW

    org = f.org(conn)
    deal = f.deal(conn, organization_id=org)
    conn.execute(
        insert(activities).values(
            kind="stage_change",
            deal_id=deal,
            description="Moved",
            occurred_at=NOW,
            from_stage="new",
            to_stage="won",
            done=False,
            created_at=NOW,
            updated_at=NOW,
        )
    )
    deletes.delete_record(conn, "deal", deal)
    assert f.count(conn, activities) == 0
