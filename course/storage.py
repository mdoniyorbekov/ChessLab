"""PostgreSQL persistence for the course implementation."""
from pathlib import Path
from contextlib import contextmanager
import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb


@contextmanager
def connect(url):
    connection = psycopg.connect(url, row_factory=dict_row)
    try:
        with connection.transaction():
            yield connection
    finally:
        connection.close()


def initialize(connection):
    connection.execute(Path(__file__).with_name("schema.sql").read_text(encoding="utf-8"))


def import_records(connection, records):
    """Insert only new IDs. A malformed row rolls back the caller's entire transaction."""
    seen = set()
    added = 0
    batch = []
    for record in records:
        key = record["puzzle_id"]
        if key in seen:
            raise ValueError(f"Duplicate puzzle ID in import: {key}")
        seen.add(key)
        batch.append(record)
        if len(batch) == 400:
            added += insert_batch(connection, batch)
            batch.clear()
    if batch:
        added += insert_batch(connection, batch)
    return added, len(seen) - added


def insert_batch(connection, records):
    inserted = connection.execute("""
        INSERT INTO puzzles(puzzle_id, fen, rating, popularity, nb_plays, game_url)
        SELECT puzzle_id, fen, rating, popularity, nb_plays, game_url
        FROM jsonb_to_recordset(%s) AS r(puzzle_id text,fen text,rating int,popularity int,
                                        nb_plays int,game_url text)
        ON CONFLICT (puzzle_id) DO NOTHING RETURNING puzzle_id
    """, (Jsonb(records),)).fetchall()
    ids = {row["puzzle_id"] for row in inserted}
    if not ids:
        return 0
    new = Jsonb([row for row in records if row["puzzle_id"] in ids])
    connection.execute("""
        INSERT INTO puzzle_moves(puzzle_id, move_number, uci_move)
        SELECT puzzle_id, num, move FROM jsonb_to_recordset(%s) AS r(puzzle_id text,moves jsonb),
            LATERAL jsonb_array_elements_text(moves) WITH ORDINALITY AS m(move,num)
    """, (new,))
    connection.execute("""
        INSERT INTO themes(name) SELECT DISTINCT tag
        FROM jsonb_to_recordset(%s) AS r(themes jsonb), LATERAL jsonb_array_elements_text(themes) tag
        ON CONFLICT (name) DO NOTHING
    """, (new,))
    connection.execute("""
        INSERT INTO puzzle_themes(puzzle_id, theme_id)
        SELECT DISTINCT r.puzzle_id, t.theme_id FROM jsonb_to_recordset(%s) AS r(puzzle_id text,themes jsonb)
        CROSS JOIN LATERAL jsonb_array_elements_text(r.themes) tag
        JOIN themes t ON t.name = tag
    """, (new,))
    return len(ids)


def solution(connection, puzzle_id):
    return connection.execute("""
        SELECT p.fen, ARRAY(SELECT uci_move FROM puzzle_moves
            WHERE puzzle_id = p.puzzle_id ORDER BY move_number) AS moves
        FROM puzzles p WHERE p.puzzle_id = %s FOR KEY SHARE
    """, (puzzle_id,)).fetchone()


def progress(connection, user_id):
    params = (user_id,)
    count = "count(*) AS attempts, count(*) FILTER (WHERE is_correct) AS solved"
    summary = connection.execute(f"SELECT {count} FROM attempts WHERE user_id=%s", params).fetchone()
    history = connection.execute("""
        SELECT a.puzzle_id, p.rating, a.is_correct, a.submitted_move, a.attempted_at
        FROM attempts a JOIN puzzles p USING (puzzle_id) WHERE a.user_id=%s
        ORDER BY attempted_at DESC, attempt_id DESC LIMIT 100
    """, params).fetchall()
    for row in history:
        row["attempted_at"] = row["attempted_at"].isoformat()
    bands = connection.execute(f"""
        SELECT rating / 100 * 100 AS band, {count}
        FROM attempts JOIN puzzles USING (puzzle_id) WHERE user_id=%s GROUP BY band ORDER BY band
    """, params).fetchall()
    themes = connection.execute(f"""
        SELECT t.name AS theme, {count} FROM attempts a
        JOIN puzzle_themes pt USING (puzzle_id) JOIN themes t USING (theme_id)
        WHERE a.user_id=%s GROUP BY t.name ORDER BY attempts DESC, t.name
    """, params).fetchall()
    return dict(summary=summary, history=history, bands=bands, themes=themes)
