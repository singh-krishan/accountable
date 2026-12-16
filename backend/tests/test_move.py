from backend.app.db import deals
from backend.app.services import deals as service
from backend.tests import factories as f
from backend.tests.conftest import NOW, TODAY


def column(conn, stage):
    """Names top to bottom, and positions, for one column."""
    ids = service.column_ids(conn, stage)
    rows = [f.get(conn, deals, i) for i in ids]
    return [r["name"] for r in rows], [r["position"] for r in rows]


def board(conn, org, **columns):
    """Create deals so each column reads top to bottom as given."""
    ids = {}
    for stage, names in columns.items():
        for name in reversed(names):  # each new deal goes on top
            ids[name] = f.deal(conn, name, organization_id=org, stage=stage)
    return ids


def test_a_new_deal_goes_to_the_top_of_its_column(conn):
    org = f.org(conn)
    f.deal(conn, "First", organization_id=org, stage="new")
    f.deal(conn, "Second", organization_id=org, stage="new")
    assert column(conn, "new") == (["Second", "First"], [0, 1])


def test_reordering_within_a_column(conn):
    org = f.org(conn)
    ids = board(conn, org, proposal=["A", "B", "C", "D"])
    changed = service.move_deal(conn, ids["A"], "proposal", 2, today=TODAY, now=NOW)
    assert changed == ["proposal"]
    assert column(conn, "proposal") == (["B", "C", "A", "D"], [0, 1, 2, 3])
    service.move_deal(conn, ids["D"], "proposal", 0, today=TODAY, now=NOW)
    assert column(conn, "proposal") == (["D", "B", "C", "A"], [0, 1, 2, 3])


def test_reordering_is_not_a_stage_change(conn):
    org = f.org(conn)
    ids = board(conn, org, proposal=["A", "B"])
    service.move_deal(conn, ids["A"], "proposal", 1, today=TODAY, now=NOW)
    row = f.get(conn, deals, ids["A"])
    assert row["stage"] == "proposal"
    assert f.count(conn, deals) == 2
    from backend.app.db import activities

    assert f.count(conn, activities) == 0


def test_moving_to_a_place_in_another_column(conn):
    org = f.org(conn)
    ids = board(conn, org, qualified=["A", "B", "C"], proposal=["X", "Y"])
    changed = service.move_deal(conn, ids["B"], "proposal", 1, today=TODAY, now=NOW)
    assert changed == ["qualified", "proposal"]
    assert column(conn, "qualified") == (["A", "C"], [0, 1])
    assert column(conn, "proposal") == (["X", "B", "Y"], [0, 1, 2])
    row = f.get(conn, deals, ids["B"])
    assert (row["stage"], row["probability"]) == ("proposal", 50)


def test_an_index_past_the_end_puts_the_card_last(conn):
    org = f.org(conn)
    ids = board(conn, org, new=["A"], proposal=["X", "Y"])
    service.move_deal(conn, ids["A"], "proposal", 99, today=TODAY, now=NOW)
    assert column(conn, "proposal") == (["X", "Y", "A"], [0, 1, 2])


def test_a_deal_moved_into_won_or_lost_goes_to_the_top(conn):
    org = f.org(conn)
    ids = board(conn, org, negotiation=["A", "B"], won=["W1", "W2", "W3"])
    service.move_deal(conn, ids["A"], "won", 3, today=TODAY, now=NOW)
    assert column(conn, "won")[0] == ["A", "W1", "W2", "W3"]
    assert f.get(conn, deals, ids["A"])["close_date"] == TODAY


def test_reordering_inside_won_stays_where_dropped(conn):
    org = f.org(conn)
    ids = board(conn, org, won=["W1", "W2", "W3"])
    service.move_deal(conn, ids["W1"], "won", 2, today=TODAY, now=NOW)
    assert column(conn, "won")[0] == ["W2", "W3", "W1"]


def test_editing_the_stage_in_the_form_puts_the_deal_on_top_of_the_new_column(conn):
    org = f.org(conn)
    ids = board(conn, org, new=["A", "B"], proposal=["X"])
    service.update_deal(conn, ids["B"], {"stage": "proposal"}, today=TODAY, now=NOW)
    assert column(conn, "proposal") == (["B", "X"], [0, 1])
    assert column(conn, "new") == (["A"], [0])
