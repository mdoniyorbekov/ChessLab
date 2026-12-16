"""Valid opening line keys for the opening trainer.

The browser and the C++ trie read the same two static files:
  * web/openings/catalog.js   - the 284-line guided practice collection
  * openings/data/openings.tsv - the fixed Lichess snapshot of named opening lines
A line key is "Name|SAN SAN ...", matching key() in web/openings/app.js.
"""
import json
import re
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "web/openings/catalog.js"
OPENINGS = ROOT / "openings/data/openings.tsv"
MAX_KEY = 500


def line_key(name, moves):
    return name + "|" + " ".join(moves)


@lru_cache(maxsize=1)
def catalog():
    """Return (lessons, keys): the practice catalog list and every valid line key."""
    text = CATALOG.read_text(encoding="utf-8")
    match = re.search(r"var CATALOG = (\[.*?\]);\s*var CATALOG_SAMPLE", text, re.S)
    if not match:
        raise RuntimeError("Unexpected opening catalog format.")
    lessons = json.loads(match.group(1))
    keys = {line_key(lesson["name"], lesson["moves"]) for lesson in lessons}
    with OPENINGS.open(encoding="utf-8") as stream:
        header = stream.readline().rstrip("\n")
        if header != "eco\tname\tpgn":
            raise RuntimeError("Unexpected opening file header.")
        for row in stream:
            eco, name, pgn = row.rstrip("\n").split("\t")
            moves = re.sub(r"\d+\.(?:\.\.)?", "", pgn).split()
            keys.add(line_key(name, moves))
    return lessons, frozenset(k for k in keys if len(k) <= MAX_KEY)


def is_line(key):
    return isinstance(key, str) and key in catalog()[1]


def describe(key):
    """Split a key into display fields; the ECO code comes from the catalog when known."""
    name, _, moves = key.partition("|")
    return dict(key=key, name=name, moves=moves.split())
