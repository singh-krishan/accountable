from datetime import date

import pytest
from sqlalchemy import select

from backend.app.db import activities, deals
from backend.app.services import deals as service
from backend.app.services.stages import STAGE_PROBABILITY, stage_change_fields
from backend.tests import factories as f
from backend.tests.conftest import NOW, TODAY


def test_each_stage_has_its_usual_probability():
    assert STAGE_PROBABILITY == {"new": 10, "qualified": 25, "proposal": 50, "negotiation": 75, "won": 100, "lost": 0}


def test_a_new_deal_starts_with_its_stage_probability(conn):
    deal = f.deal(conn, stage="proposal")
    assert f.get(conn, deals, deal)["probability"] == 50


def test_a_new_deal_can_start_with_a_probability_set_by_hand(conn):
    deal = f.deal(conn, stage="proposal", probability=60)
    assert f.get(conn, deals, deal)["probability"] == 60


@pytest.mark.parametrize("stage", ["new", "qualified", "proposal", "negotiation"])
def test_open_stages_do_not_set_a_close_date(stage):
    assert "close_date" not in stage_change_fields(stage, TODAY)


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_won_and_lost_set_the_close_date_to_today(conn, stage):
    deal = f.deal(conn, stage="negotiation", close_date=date(2027, 3, 1))
    service.update_deal(conn, deal, {"stage": stage}, today=TODAY, now=NOW)
    row = f.get(conn, deals, deal)
    assert row["close_date"] == TODAY
    assert row["probability"] == STAGE_PROBABILITY[stage]


def test_moving_back_to_an_open_stage_keeps_the_close_date(conn):
    deal = f.deal(conn, stage="negotiation")
    service.update_deal(conn, deal, {"stage": "won"}, today=TODAY, now=NOW)
    service.update_deal(conn, deal, {"stage": "negotiation"}, today=date(2026, 12, 20), now=NOW)
    row = f.get(conn, deals, deal)
    assert row["close_date"] == TODAY
    assert row["probability"] == 75


def test_a_stage_change_records_a_timeline_entry(conn):
    deal = f.deal(conn, stage="proposal")
    service.update_deal(conn, deal, {"stage": "negotiation"}, today=TODAY, now=NOW)
    entry = conn.execute(select(activities).where(activities.c.deal_id == deal)).mappings().one()
    assert entry["kind"] == "stage_change"
    assert entry["description"] == "Moved from Proposal to Negotiation"
    assert (entry["from_stage"], entry["to_stage"]) == ("proposal", "negotiation")
    assert entry["occurred_at"] == NOW


def test_a_probability_set_by_hand_is_kept_until_the_stage_changes(conn):
    deal = f.deal(conn, stage="proposal")
    service.update_deal(conn, deal, {"probability": 65}, today=TODAY, now=NOW)
    service.update_deal(conn, deal, {"name": "Renamed", "value": 5000}, today=TODAY, now=NOW)
    assert f.get(conn, deals, deal)["probability"] == 65
    service.move_deal(conn, deal, "proposal", 0, today=TODAY, now=NOW)  # reordering is not a stage change
    assert f.get(conn, deals, deal)["probability"] == 65
    service.update_deal(conn, deal, {"stage": "negotiation"}, today=TODAY, now=NOW)
    assert f.get(conn, deals, deal)["probability"] == 75


def test_a_probability_typed_in_the_same_edit_as_a_stage_change_is_kept(conn):
    deal = f.deal(conn, stage="proposal")
    service.update_deal(conn, deal, {"stage": "negotiation", "probability": 90}, today=TODAY, now=NOW)
    assert f.get(conn, deals, deal)["probability"] == 90


def test_no_entry_when_the_stage_does_not_change(conn):
    deal = f.deal(conn, stage="proposal")
    service.update_deal(conn, deal, {"stage": "proposal", "value": 7}, today=TODAY, now=NOW)
    assert f.count(conn, activities) == 0
