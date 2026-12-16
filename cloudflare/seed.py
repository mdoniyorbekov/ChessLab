"""Import the fixed sample into the public site with administrator authentication."""
import argparse
import base64
import csv
import getpass
import json
import os
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origin")
    parser.add_argument("--file", type=Path, default=ROOT / "data/puzzles.csv")
    parser.add_argument("--password-file", type=Path)
    args = parser.parse_args()
    origin = args.origin.rstrip("/")
    if urlparse(origin).scheme != "https":
        parser.error("Use the HTTPS site origin.")
    password = (args.password_file.read_text(encoding="utf-8").strip() if args.password_file
                else os.environ.get("ADMIN_PASSWORD") or getpass.getpass("Hosted admin password: "))
    auth = base64.b64encode(("admin:" + password).encode()).decode()
    with args.file.open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    imported = skipped = 0
    for start in range(0, len(rows), 50):
        payload = {"rows": rows[start:start + 50], "skipExisting": True}
        request = Request(origin + "/api/admin/import", data=json.dumps(payload).encode(),
                          headers={"Content-Type": "application/json", "Authorization": "Basic " + auth,
                                   "User-Agent": "CAU-Chess-Tactics-Lab/1.0 (course dataset importer)"})
        for attempt in range(5):
            try:
                with urlopen(request, timeout=45) as response:
                    result = json.load(response)
                break
            except HTTPError as error:
                detail = error.read(500).decode(errors="replace")
                if error.code not in (429, 500, 502, 503, 504) or attempt == 4:
                    raise SystemExit(f"Batch at row {start + 2} failed ({error.code}): {detail}") from error
            except (URLError, TimeoutError):
                if attempt == 4:
                    raise
            time.sleep(2 ** attempt)
        imported += result["imported"]
        skipped += result["skipped"]
        if (start + len(payload["rows"])) % 500 == 0 or start + 50 >= len(rows):
            print(f"{imported} imported, {skipped} previously present", flush=True)


if __name__ == "__main__":
    main()

