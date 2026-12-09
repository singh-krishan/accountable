"""Settings read from the environment."""

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB = ROOT / "data" / "accountable.db"


def db_path() -> Path:
    """The SQLite file. `ACCOUNTABLE_DB` points the tests at their own database."""
    path = Path(os.environ.get("ACCOUNTABLE_DB") or DEFAULT_DB)
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def reset_endpoint_enabled() -> bool:
    """Only the end-to-end tests turn on POST /api/test/reset."""
    return os.environ.get("ACCOUNTABLE_ENABLE_RESET") == "1"
