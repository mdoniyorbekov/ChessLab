"""Replay the stratified sample from the frozen source, or freeze a new export prefix."""

import argparse
import csv
import gzip
import hashlib
import io
import itertools
import os
import tempfile
from collections import defaultdict
from pathlib import Path

from puzzle_data import parse_row


DATA = Path(__file__).resolve().parents[1] / "data"
CANDIDATES = DATA / "lichess-prefix.csv.gz"
SAMPLE = DATA / "puzzles.csv"
SEED = "cau-tactics-fall-2026"
POOL_SIZE = 32_768
BANDS = range(800, 2700, 100)
PER_BAND = 200


def freeze(archive, output):
    import zstandard

    with archive.open("rb") as compressed, output.open("wb") as target:
        with zstandard.ZstdDecompressor().stream_reader(compressed) as stream:
            with gzip.GzipFile(filename="", fileobj=target, mode="wb", mtime=0) as saved:
                source = io.BufferedReader(stream)
                count = 0
                for line in itertools.islice(source, POOL_SIZE + 1):
                    saved.write(line)
                    count += 1
                if count != POOL_SIZE + 1:
                    raise ValueError("The source contains fewer lines than the candidate pool")


def sample(source, output):
    groups = defaultdict(list)
    with gzip.open(source, "rt", newline="", encoding="utf-8") as stream:
        reader = csv.DictReader(stream)
        for row in reader:
            band = int(row["Rating"]) // 100 * 100
            if band in BANDS:
                score = hashlib.sha256(f"{SEED}:{row['PuzzleId']}".encode("ascii")).digest()
                groups[band].append((score, row))
        names = reader.fieldnames

    rows = []
    seen = set()
    for band in BANDS:
        count = 0
        for _, row in sorted(groups[band], key=lambda pair: pair[0]):
            if row["PuzzleId"] in seen:
                continue
            try:
                parse_row(row)
            except ValueError as error:
                print(f"Skipping {row['PuzzleId']}: {error}")
                continue
            rows.append(row)
            seen.add(row["PuzzleId"])
            count += 1
            if count == PER_BAND:
                break
        if count != PER_BAND:
            raise ValueError(f"Only {count} valid unique puzzles in band {band}")
    with output.open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=names, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--freeze", type=Path, metavar="ARCHIVE.ZST",
                     help="replace the candidate snapshot using a Lichess export")
    cli.add_argument("--output", type=Path, default=SAMPLE)
    args = cli.parse_args()
    DATA.mkdir(exist_ok=True)
    if args.freeze:
        with tempfile.TemporaryDirectory(dir=DATA) as work:
            frozen = Path(work) / "snapshot.gz"
            freeze(args.freeze, frozen)
            os.replace(frozen, CANDIDATES)
    with tempfile.TemporaryDirectory(dir=args.output.parent) as work:
        result = Path(work) / "sample.csv"
        sample(CANDIDATES, result)
        print(f"{len(BANDS) * PER_BAND} puzzles, SHA-256 {hashlib.sha256(result.read_bytes()).hexdigest()}")
        os.replace(result, args.output)
