"""Rebuild the browser course from the bundled ECO table and Kaggle games.csv.

Usage: python tools/build_catalog.py path/to/games.csv
"""
import csv
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TEACHING_FAMILIES = {
    "Italian Game", "Ruy Lopez", "Sicilian Defense",
    "French Defense", "Caro-Kann Defense", "Queen's Gambit Declined",
}
SIGNATURE_VARIATIONS = {
    "Sicilian Defense": ["Najdorf Variation", "Dragon Variation", "Alapin Variation", "Accelerated Dragon", "Closed"],
    "Italian Game": ["Giuoco Pianissimo", "Evans Gambit", "Fried Liver Attack"],
    "Ruy Lopez": ["Closed", "Open", "Marshall Attack"],
    "French Defense": ["Winawer Variation", "Tarrasch Variation", "Exchange Variation", "Classical Variation"],
    "Caro-Kann Defense": ["Panov Attack", "Classical Variation", "Fantasy Variation", "Two Knights Attack"],
    "Queen's Gambit Declined": ["Exchange Variation", "Orthodox Defense", "Cambridge Springs Defense"],
    "King's Indian Defense": ["Classical Variation", "Sämisch Variation", "Fianchetto Variation"],
}


def read_prefixes(games):
    seen = set()
    counts = Counter()
    with Path(games).open(encoding="utf-8") as source:
        for game in csv.DictReader(source):
            if game["id"] in seen:
                continue
            seen.add(game["id"])
            moves = game["moves"].split()[:50]
            counts.update(tuple(moves[:end]) for end in range(1, len(moves) + 1))
    return counts, len(seen)


def read_library(counts):
    families = defaultdict(list)
    with (ROOT / "data/openings.tsv").open(encoding="utf-8") as source:
        for row in csv.DictReader(source, delimiter="\t"):
            moves = tuple(re.sub(r"\d+\.\s*", "", row["pgn"]).split())
            if counts[moves]:
                name = row["name"]
                family = name.split(":")[0]
                families[family].append({
                    "name": name, "family": family, "eco": row["eco"],
                    "moves": list(moves), "games": counts[moves],
                })

    for lines in families.values():
        lines.sort(key=lambda row: (-row["games"], len(row["moves"]), row["name"]))
    ranked = sorted(families, key=lambda family: (-families[family][0]["games"], family))[:100]
    selected = []
    for family in ranked:
        choices = {}
        for row in families[family]:
            choices.setdefault(row["name"], row)
        quota = 8 if family in TEACHING_FAMILIES else 3
        names = list(choices)[:quota]
        for title in SIGNATURE_VARIATIONS.get(family, []):
            name = f"{family}: {title}"
            if name in choices and name not in names:
                names.append(name)
        selected.extend(choices[name] for name in names)
    return sorted(selected, key=lambda row: (-row["games"], row["name"]))


def read_notes(filename):
    notes = {}
    for line in (ROOT / "tools" / filename).read_text(encoding="utf-8-sig").splitlines():
        name, plan, mistake = line.split("|")
        notes[name] = (plan, mistake)
    return notes


def build(corpus):
    counts, sample_size = read_prefixes(corpus)
    selected = read_library(counts)
    plans = read_notes("plans.txt")
    lessons = read_notes("lessons.txt")
    examples = defaultdict(list)
    for sequence in counts:
        if len(sequence) == 6:
            for end in range(1, 6):
                examples[sequence[:end]].append(sequence)

    for row in selected:
        row["plan"], row["mistake"] = lessons.get(row["name"], plans[row["family"]])
        row["teaching"] = row["family"] in TEACHING_FAMILIES
        candidates = examples.get(tuple(row["moves"]))
        if candidates:
            line = min(candidates, key=lambda sequence: (-counts[sequence], sequence))
            row["practiceMoves"] = list(line)
            row["practiceGames"] = counts[line]

    data = json.dumps(selected, ensure_ascii=False, separators=(",", ":"))
    (ROOT.parent / "web/openings/catalog.js").write_text(
        f"var CATALOG = {data};\nvar CATALOG_SAMPLE = {sample_size};\n", encoding="utf-8"
    )
    print(f"{len(selected)} practice lines from {sample_size} distinct games.")


if __name__ == "__main__":
    build(sys.argv[1])
