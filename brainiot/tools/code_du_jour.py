#!/usr/bin/env python3
"""Print the download code of the day: md5("brainiot" + DDMMYYYY), date in Paris time.
Usage: python3 tools/code_du_jour.py            (today)
       python3 tools/code_du_jour.py 24122026   (a given date, DDMMYYYY)"""
import hashlib, sys
from datetime import datetime
from zoneinfo import ZoneInfo
day = sys.argv[1] if len(sys.argv) > 1 else datetime.now(ZoneInfo("Europe/Paris")).strftime("%d%m%Y")
print("brainiot" + day, "->", hashlib.md5(("brainiot" + day).encode()).hexdigest())
