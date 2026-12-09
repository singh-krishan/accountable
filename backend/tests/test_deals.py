from datetime import date

import pytest

from backend.app.db import deals
from backend.app.errors import FieldErrors, NotFound
from backend.app.services import deals as service
from backend.tests import factories as f
from backend.tests.conftest import NOW, TODAY


def test_expected_revenue_is_value_times_probability_rounded():
    assert service.expected_revenue(10000, 25) == 2500
    assert service.expected_revenue(9500, 10) == 950
    assert service.expected_revenue(27500, 25) == 6875
    assert service.expected_revenue(1, 50) == 1  # half a dollar rounds up
    assert service.expected_revenue(1, 49) == 0


@pytest.mark.parametrize(
    "stage, close, late",
    [
        ("proposal", date(2026, 12, 6), True),
        ("proposal", date(2026, 12, 7), False),  # due today is not late yet
        ("negotiation", date(2027, 1, 1), False),
        ("won", date(2026, 1, 1), False),  # closed deals are never late
        ("lost", date(2026, 1, 1), False),
        ("new", None, False),
    ],
)
def test_late_means_open_and_past_its_close_date(stage, close, late):
    assert service.is_late(stage, close, TODAY) is late


def test_the_main_contact_must_work_at_the_deals_organization(conn):
    acme, other = f.org(conn, "Acme"), f.org(conn, "Other")
    outsider = f.contact(conn, "Out", organization_id=other)
    with pytest.raises(FieldErrors) as err:
        f.deal(conn, organization_id=acme, contact_id=outsider)
    assert "contact_id" in err.value.errors


def test_the_organization_must_exist(conn):
    with pytest.raises(FieldErrors) as err:
        f.deal(conn, organization_id=999)
    assert "organization_id" in err.value.errors


def test_changing_the_organization_clears_the_main_contact(conn):
    acme, other = f.org(conn, "Acme"), f.org(conn, "Other")
    ada = f.contact(conn, organization_id=acme)
    deal = f.deal(conn, organization_id=acme, contact_id=ada)
    service.update_deal(conn, deal, {"organization_id": other}, today=TODAY, now=NOW)
    row = f.get(conn, deals, deal)
    assert row["organization_id"] == other
    assert row["contact_id"] is None


def test_changing_the_organization_with_a_contact_there_keeps_it(conn):
    acme, other = f.org(conn, "Acme"), f.org(conn, "Other")
    ada, bob = f.contact(conn, "Ada", organization_id=acme), f.contact(conn, "Bob", organization_id=other)
    deal = f.deal(conn, organization_id=acme, contact_id=ada)
    service.update_deal(conn, deal, {"organization_id": other, "contact_id": bob}, today=TODAY, now=NOW)
    assert f.get(conn, deals, deal)["contact_id"] == bob


def test_a_deal_created_as_won_gets_todays_close_date(conn):
    deal = f.deal(conn, stage="won")
    assert f.get(conn, deals, deal)["close_date"] == TODAY


def test_updating_a_missing_deal_is_not_found(conn):
    with pytest.raises(NotFound):
        service.update_deal(conn, 404, {"name": "x"}, today=TODAY, now=NOW)
