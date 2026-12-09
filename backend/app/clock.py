"""The app's idea of "now", in one place so tests can fix it.

Dates follow the clock of the computer the app runs on (spec concern 10).
"""

from datetime import date, datetime


def today() -> date:
    return date.today()


def now() -> datetime:
    return datetime.now().replace(microsecond=0)
