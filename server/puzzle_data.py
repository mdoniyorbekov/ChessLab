"""Validate Lichess-format CSV records before writing them to the puzzle database."""

import csv
import re

import chess


REQUIRED = {"PuzzleId", "FEN", "Moves", "Rating", "Popularity", "NbPlays", "Themes", "GameUrl"}
UCI = re.compile(r"[a-h][1-8][a-h][1-8][qrbn]?")
GAME_URL = re.compile(r"https://lichess\.org/(?:game/)?[A-Za-z0-9]{8}(?:/(?:black|white))?(?:#\d+)?")


def _number(row, field, low, high):
    try:
        value = int(row[field])
    except (ValueError, TypeError):
        raise ValueError(f"{field} must be an integer") from None
    if not low <= value <= high:
        raise ValueError(f"{field} must be between {low} and {high}")
    return value


def parse_row(row):
    """Return the playable position, continuation, metadata and tags for one raw row."""
    missing = sorted(key for key in REQUIRED if row.get(key) is None)
    if missing:
        raise ValueError(f"Missing fields: {', '.join(missing)}")
    puzzle_id = row["PuzzleId"].strip()
    if not re.fullmatch(r"[A-Za-z0-9]{1,10}", puzzle_id):
        raise ValueError("PuzzleId must contain 1 to 10 letters or digits")

    rating = _number(row, "Rating", 800, 2699)
    popularity = _number(row, "Popularity", -100, 100)
    plays = _number(row, "NbPlays", 0, 2_147_483_647)
    game_url = row["GameUrl"].strip()
    if not GAME_URL.fullmatch(game_url):
        raise ValueError("GameUrl must be a Lichess game URL")
    themes = list(dict.fromkeys(row["Themes"].split()))
    if any(not re.fullmatch(r"[A-Za-z0-9_-]{1,50}", tag) for tag in themes):
        raise ValueError("Invalid theme name")

    source_fen = row["FEN"].strip()
    try:
        if len(source_fen.split()) != 6:
            raise ValueError()
        board = chess.Board(source_fen)
        if not board.is_valid():
            raise ValueError()
    except ValueError:
        raise ValueError("Invalid FEN position") from None
    raw_moves = row["Moves"].split()
    if len(raw_moves) < 2 or len(raw_moves) % 2:
        raise ValueError("Moves must begin with the setup move and end with a player move")
    for index, uci in enumerate(raw_moves):
        if not UCI.fullmatch(uci) or chess.Move.from_uci(uci) not in board.legal_moves:
            raise ValueError(f"Illegal move at ply {index + 1}: {uci}")
        board.push_uci(uci)
        if index == 0:
            fen = board.fen()
    return {
        "puzzle_id": puzzle_id, "fen": fen, "rating": rating,
        "popularity": popularity, "nb_plays": plays, "game_url": game_url,
        "moves": raw_moves[1:], "themes": themes,
    }


def read_puzzles(source):
    """Yield validated rows from an open text stream. Errors identify the CSV line."""
    reader = csv.DictReader(source, strict=True)
    if not REQUIRED.issubset(reader.fieldnames or ()):
        raise ValueError(f"CSV requires columns: {', '.join(sorted(REQUIRED))}")
    seen = set()
    try:
        for row in reader:
            if None in row:
                raise ValueError("Unexpected extra column")
            puzzle = parse_row(row)
            if puzzle["puzzle_id"] in seen:
                raise ValueError(f"Duplicate puzzle ID {puzzle['puzzle_id']}")
            seen.add(puzzle["puzzle_id"])
            yield puzzle
    except (ValueError, csv.Error) as error:
        raise ValueError(f"CSV line {reader.line_num}: {error}") from error
