"""The FastAPI app. Run with: uvicorn backend.app.main:create_app --factory"""

from fastapi import FastAPI
from sqlalchemy import Engine

from backend.app import errors, seed
from backend.app.config import db_path, reset_endpoint_enabled
from backend.app.db import init_db, make_engine
from backend.app.routers import activities, contacts, dashboard, deals, organizations


def create_app(engine: Engine | None = None) -> FastAPI:
    app = FastAPI(title="Accountable")
    app.state.engine = engine or make_engine(db_path())
    init_db(app.state.engine)
    errors.install(app)

    for module in (organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router)

    @app.get("/api/health")
    def health() -> dict:
        return {"status": "ok"}

    if reset_endpoint_enabled():
        # Only for the end-to-end tests: put the sample data back before each test.
        @app.post("/api/test/reset")
        def reset() -> dict:
            with app.state.engine.begin() as conn:
                seed.load(conn)
            return {"status": "reset"}

    return app
