def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_the_reset_endpoint_is_off_unless_the_e2e_tests_ask_for_it(client):
    assert client.post("/api/test/reset").status_code in (404, 405)
