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
        SELECT p.fen, p.rating, ARRAY(SELECT uci_move FROM puzzle_moves
            WHERE puzzle_id = p.puzzle_id ORDER BY move_number) AS moves
        FROM puzzles p WHERE p.puzzle_id = %s FOR KEY SHARE
    """, (puzzle_id,)).fetchone()


def player_stats(rating, points):
    return dict(rating=rating, points=points, level=1 + points // 100,
                level_points=points % 100, next_level=100)


def player(connection, user_id):
    totals = connection.execute("""
        SELECT 1200 + coalesce(sum(rating_delta),0) AS rating,
            coalesce(sum(points),0) AS points FROM attempts WHERE user_id=%s
    """, (user_id,)).fetchone()
    return player_stats(**totals)


def record_attempt(connection, uid, run, move, solved, puzzle_rating, seconds):
    current = player(connection, uid)
    previous = connection.execute("""
        SELECT submitted_move,is_correct,rating_delta,points,elapsed_seconds,hinted,rated
        FROM attempts WHERE run_id=%s
    """, (run["k"],)).fetchone()
    if previous:
        if (previous["submitted_move"], previous["is_correct"]) != (move, solved):
            return None
        return dict(seconds=previous["elapsed_seconds"], rated=previous["rated"],
                    hinted=previous["hinted"], delta=previous["rating_delta"],
                    earned=previous["points"], player=current)
    record = connection.execute("""
        SELECT EXISTS(SELECT 1 FROM attempts WHERE user_id=%s AND puzzle_id=%s) AS tried,
               EXISTS(SELECT 1 FROM training_hints WHERE user_id=%s AND puzzle_id=%s) AS hinted
    """, (uid, run["id"], uid, run["id"])).fetchone()
    rated = run.get("mode") != "practice" and not record["tried"]
    hinted = record["hinted"]
    expected = 1 / (1 + 10 ** ((puzzle_rating - current["rating"]) / 400))
    delta, points = 0, 0
    if rated:
        if solved and not hinted:
            delta = max(1, int(32 * (1 - expected) + .5))
            points = 10 + int(10 * (1 - expected) + .5)
        else:
            delta = -min(current["rating"] - 100, max(1, int(32 * expected + .5)))
            points = 5 if solved else 0
    connection.execute("""
        INSERT INTO attempts(user_id,puzzle_id,submitted_move,is_correct,run_id,
                             rating_delta,points,elapsed_seconds,hinted,rated)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
    """, (uid, run["id"], move, solved, run["k"], delta, points, seconds, hinted, rated))
    return dict(seconds=seconds, rated=rated, hinted=hinted, delta=delta, earned=points,
                player=player_stats(current["rating"] + delta, current["points"] + points))


def progress(connection, user_id):
    params = (user_id,)
    count = "count(*) AS attempts, count(*) FILTER (WHERE is_correct) AS solved"
    summary = connection.execute(f"SELECT {count} FROM attempts WHERE user_id=%s", params).fetchone()
    history = connection.execute("""
        SELECT a.puzzle_id, p.rating, a.is_correct, a.submitted_move, a.attempted_at,
               a.elapsed_seconds,a.rating_delta,a.points,a.rated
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
    return dict(summary=summary, history=history, bands=bands, themes=themes,
                player=player(connection, user_id))


def statistics(connection, uid):
    summary = connection.execute("""
        SELECT count(*) AS attempts, count(DISTINCT puzzle_id) AS unique_puzzles,
           count(*) FILTER (WHERE is_correct) AS solved, count(*) FILTER (WHERE rated) AS rated,
           count(*) FILTER (WHERE rated AND is_correct AND NOT hinted) AS clean,
           count(*) FILTER (WHERE rated AND hinted) AS hinted,
           round(avg(elapsed_seconds) FILTER (WHERE is_correct))::int AS average_time,
           min(elapsed_seconds) FILTER (WHERE is_correct) AS fastest_time,
           1200+coalesce(sum(rating_delta),0) AS rating
        FROM attempts WHERE user_id=%s
    """, (uid,)).fetchone()
    days = connection.execute("""
        SELECT to_char(attempted_at AT TIME ZONE 'UTC','YYYY-MM-DD') AS day,
           count(*) AS attempts, count(*) FILTER (WHERE is_correct) AS solved, sum(rating_delta) AS delta
        FROM attempts WHERE user_id=%s
        AND attempted_at >= (date_trunc('day',now() AT TIME ZONE 'UTC')-interval '27 days') AT TIME ZONE 'UTC'
        GROUP BY day ORDER BY day
    """, (uid,)).fetchall()
    attempts = connection.execute("""
        SELECT is_correct AND NOT hinted AS clean FROM attempts
        WHERE user_id=%s AND rated ORDER BY attempt_id
    """, (uid,))
    current = best = 0
    for attempt in attempts:
        current = current+1 if attempt["clean"] else 0
        best = max(current,best)
    themes = connection.execute("""
        SELECT t.name AS theme,count(*) AS attempts,count(*) FILTER (WHERE a.is_correct) AS solved
        FROM attempts a JOIN puzzle_themes pt USING(puzzle_id) JOIN themes t USING(theme_id)
        WHERE a.user_id=%s GROUP BY t.name HAVING count(*)>=3 ORDER BY attempts DESC,t.name
    """, (uid,)).fetchall()
    return dict(summary=summary,days=days,streak=dict(current=current,best=best),themes=themes)
