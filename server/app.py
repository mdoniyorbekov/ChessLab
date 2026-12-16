"""Chess Lab server: the tactics trainer (ChessPuzzleDB) and the opening explorer in one Flask app.

Run run-course.bat (server/run_local.py) for a local installation with a private PostgreSQL cluster."""
import hmac
import io
import os
import re
import secrets
import time
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

import chess
import click
import psycopg
from flask import Flask, abort, jsonify, redirect, render_template, request, send_from_directory, session, url_for
from itsdangerous import BadData, URLSafeTimedSerializer
from werkzeug.exceptions import HTTPException
from werkzeug.security import check_password_hash, generate_password_hash

import opening_catalog
import storage
from puzzle_data import parse_row, read_puzzles

ROOT = Path(__file__).resolve().parents[1]
BANDS = list(range(800, 2700, 100))


def create_app(config=None):
    app = Flask(__name__, static_folder=None, template_folder=str(ROOT / "server/templates"))
    app.config.update(
        DATABASE_URL=os.getenv("DATABASE_URL"),
        SECRET_KEY=os.getenv("SECRET_KEY"),
        ADMIN_USERNAME=os.getenv("ADMIN_USERNAME"),
        ADMIN_PASSWORD=os.getenv("ADMIN_PASSWORD"),
        SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax",
        SESSION_COOKIE_SECURE=os.getenv("COOKIE_SECURE", "0") == "1",
        MAX_CONTENT_LENGTH=8 * 1024 * 1024,
    )
    if config:
        app.config.update(config)
    if not app.config["DATABASE_URL"] or not app.secret_key:
        raise RuntimeError("Set DATABASE_URL and SECRET_KEY or use server/run_local.py.")
    signer = URLSafeTimedSerializer(app.secret_key, salt="puzzle-run-v1")

    @contextmanager
    def db():
        with storage.connect(app.config["DATABASE_URL"]) as connection:
            yield connection

    def body():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            abort(400, "Expected a JSON object.")
        return data

    def api_text(data, key):
        value = data.get(key, "")
        return value if isinstance(value, str) else ""

    @app.before_request
    def same_origin():
        if request.method == "POST" and request.headers.get("Sec-Fetch-Site") == "cross-site":
            abort(403, "Cross-site form submission is disabled.")
        if request.path.startswith("/api/") and "uid" in session:
            with db() as conn:
                user = conn.execute("SELECT auth_version FROM users WHERE user_id=%s",
                                    (session["uid"],)).fetchone()
            if not user or user["auth_version"] != session.get("auth_version", 0):
                session.clear()

    @app.after_request
    def headers(response):
        if request.path.startswith(("/api/", "/admin")):
            response.headers["Cache-Control"] = "no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "same-origin"
        return response

    @app.errorhandler(HTTPException)
    def http_error(error):
        if request.path.startswith("/api/"):
            return jsonify(error=error.description), error.code
        return error

    @app.get("/")
    def home():
        return send_from_directory(ROOT / "web", "index.html")

    @app.get("/assets/<path:name>")
    def assets(name):
        return send_from_directory(ROOT / "web/assets", name)

    @app.get("/<name>")
    def frontend(name):
        if name not in {"style.css", "app.js", "analysis.js", "analysis-engine.js", "shell.css", "shell.js",
                        "favicon.ico", "robots.txt", "sitemap.xml"}:
            abort(404)
        return send_from_directory(ROOT / "web", name)

    # The opening explorer (DSA module) is a static browser application with its own assets.
    @app.get("/openings")
    def openings_root():
        query = request.query_string.decode()
        return redirect("/openings/" + ("?" + query if query else ""))

    @app.get("/openings/")
    @app.get("/openings/<path:name>")
    def openings_files(name="index.html"):
        return send_from_directory(ROOT / "web/openings", name)

    @app.get("/api/meta")
    def meta():
        with db() as conn:
            total = conn.execute("SELECT count(*) AS n FROM puzzles").fetchone()["n"]
            featured = conn.execute("""
                SELECT puzzle_id FROM puzzles ORDER BY (puzzle_id = '0Bir2') DESC, abs(rating - 1000), puzzle_id LIMIT 1
            """).fetchone()
            names = conn.execute("""
                SELECT name FROM themes t WHERE EXISTS
                  (SELECT 1 FROM puzzle_themes pt WHERE pt.theme_id=t.theme_id) ORDER BY name
            """).fetchall()
            user = conn.execute("SELECT username FROM users WHERE user_id=%s", (session.get("uid"),)).fetchone()
        lessons, lines = opening_catalog.catalog()
        return dict(total=total, bands=BANDS, themes=[t["name"] for t in names],
                    featured=featured["puzzle_id"] if featured else None, user=user,
                    openings=dict(lines=len(lines), lessons=len(lessons),
                                  families=len({lesson["family"] for lesson in lessons})))

    @app.get("/api/session")
    def current_session():
        with db() as conn:
            user = conn.execute("SELECT username FROM users WHERE user_id=%s", (session.get("uid"),)).fetchone()
        return dict(user=user)

    def require_user(message):
        uid = session.get("uid")
        if not uid:
            abort(401, message)
        return uid

    @app.get("/api/dashboard")
    def dashboard():
        uid = require_user("Sign in to see your training summary.")
        with db() as conn:
            return storage.dashboard(conn, uid)

    def opening_line(data):
        line = api_text(data, "line")
        if not opening_catalog.is_line(line):
            abort(400, "Choose an opening line from the catalog.")
        return line

    def lesson_xp(value):
        return value if value in (10, 20) and not isinstance(value, bool) else None

    @app.get("/api/openings/progress")
    def opening_progress():
        uid = require_user("Sign in to sync opening progress.")
        with db() as conn:
            return storage.opening_profile(conn, uid)

    @app.post("/api/openings/complete")
    def opening_complete():
        uid = require_user("Sign in to sync opening progress.")
        data = body()
        line, side, xp = opening_line(data), api_text(data, "side"), lesson_xp(data.get("xp"))
        if side not in ("w", "b"):
            abort(400, "Choose White or Black.")
        if xp is None:
            abort(400, "A finished lesson earns 10 or 20 XP.")
        with db() as conn:
            earned = storage.complete_opening(conn, uid, line, side, xp)
            return dict(earned=earned, profile=storage.opening_profile(conn, uid))

    @app.post("/api/openings/saved")
    def opening_saved():
        uid = require_user("Sign in to sync saved openings.")
        data = body()
        line = opening_line(data)
        with db() as conn:
            storage.save_opening(conn, uid, line, data.get("saved") is True)
            return storage.opening_profile(conn, uid)

    @app.post("/api/openings/merge")
    def opening_merge():
        """Copy guest progress kept in this browser into the signed-in account."""
        uid = require_user("Sign in to sync opening progress.")
        data = body()
        completed, saved = data.get("completed", {}), data.get("saved", [])
        if not isinstance(completed, dict) or not isinstance(saved, list) or len(completed) + len(saved) > 8000:
            abort(400, "Unexpected progress format.")
        records = {}
        for key, value in completed.items():
            line, _, side = str(key).rpartition("|")
            xp = lesson_xp(value)
            if opening_catalog.is_line(line) and side in ("w", "b") and xp:
                records[(line, side)] = max(xp, records.get((line, side), 0))
        lines = [line for line in saved if opening_catalog.is_line(line)]
        with db() as conn:
            storage.merge_openings(conn, uid, records, lines)
            return storage.opening_profile(conn, uid)

    @app.post("/api/register")
    def register():
        data = body()
        username = api_text(data, "username").strip()
        email = api_text(data, "email").strip().lower()
        password = api_text(data, "password")
        if not 2 <= len(username) <= 50 or any(ord(ch) < 32 for ch in username):
            abort(400, "Use a username between 2 and 50 characters.")
        if len(email) > 255 or not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
            abort(400, "Enter a valid email address.")
        if not 8 <= len(password) <= 128:
            abort(400, "Use a password between 8 and 128 characters.")
        try:
            with db() as conn:
                user = conn.execute("""
                    INSERT INTO users(username,email,password_hash) VALUES (%s,%s,%s)
                    RETURNING user_id,username
                """, (username, email, generate_password_hash(password))).fetchone()
        except psycopg.errors.UniqueViolation:
            abort(409, "That username or email is already registered.")
        session.clear()
        session["uid"] = user["user_id"]
        return jsonify(username=user["username"]), 201

    @app.post("/api/login")
    def login():
        data = body()
        identity = (api_text(data, "username") or api_text(data, "email")).strip()
        password = api_text(data, "password")
        with db() as conn:
            # Prioritize the username if a historical account used an email as its display name.
            user = conn.execute("""
                SELECT user_id,username,password_hash,auth_version FROM users WHERE lower(username)=lower(%s)
                OR lower(email)=lower(%s) ORDER BY (lower(username)=lower(%s)) DESC LIMIT 1
            """, (identity, identity, identity)).fetchone()
        if not user or len(password) > 128 or not check_password_hash(user["password_hash"], password):
            abort(401, "The login details did not match an account.")
        session.clear()
        session["uid"] = user["user_id"]
        session["auth_version"] = user["auth_version"]
        return dict(username=user["username"])

    @app.post("/api/account/profile")
    def update_profile():
        uid = session.get("uid")
        if not uid:
            abort(401, "Sign in to change your account settings.")
        username = api_text(body(), "username").strip()
        if not re.fullmatch(r"[A-Za-z0-9_-]{3,50}", username):
            abort(400, "Use 3–50 letters, numbers, hyphens or underscores for your username.")
        try:
            with db() as conn:
                row = conn.execute("""
                    UPDATE users SET username=%s WHERE user_id=%s AND auth_version=%s RETURNING username
                """, (username,uid,session.get("auth_version", 0))).fetchone()
        except psycopg.errors.UniqueViolation:
            abort(409, "That username is already taken.")
        if not row:
            abort(409, "Your account changed. Sign in again.")
        return row

    @app.post("/api/account/password")
    def update_password():
        uid = session.get("uid")
        if not uid:
            abort(401, "Sign in to change your account settings.")
        data = body()
        current = api_text(data,"current_password")
        new = api_text(data,"new_password")
        if not current or len(current) > 256:
            abort(400, "Enter your current password.")
        if not 8 <= len(new) <= 128:
            abort(400, "Use 8–128 characters for the new password.")
        if new != api_text(data,"confirm_password"):
            abort(400, "The new passwords do not match.")
        if new == current:
            abort(400, "Choose a different password.")
        with db() as conn:
            user = conn.execute("SELECT password_hash FROM users WHERE user_id=%s", (uid,)).fetchone()
            if not user or not check_password_hash(user["password_hash"], current):
                abort(403, "The current password is incorrect.")
            row = conn.execute("""
                UPDATE users SET password_hash=%s,auth_version=auth_version+1
                WHERE user_id=%s AND auth_version=%s RETURNING username,auth_version
            """, (generate_password_hash(new),uid,session.get("auth_version",0))).fetchone()
        if not row:
            abort(409, "Your account changed. Sign in again.")
        session["auth_version"] = row["auth_version"]
        return dict(username=row["username"])

    @app.post("/api/logout")
    def logout():
        session.clear()
        return dict(ok=True)

    @app.get("/api/puzzles")
    def puzzles():
        where, params = [], []
        args = request.args
        if args.get("id"):
            where.append("p.puzzle_id=%s")
            params.append(args["id"])
        if args.get("band"):
            band = args.get("band", type=int)
            if band not in BANDS:
                abort(400, "Choose a valid rating band.")
            where.append("p.rating BETWEEN %s AND %s")
            params.extend([band, band + 99])
        if args.get("theme"):
            where.append("""EXISTS (SELECT 1 FROM puzzle_themes pt JOIN themes t USING (theme_id)
                                 WHERE pt.puzzle_id=p.puzzle_id AND t.name=%s)""")
            params.append(args["theme"])
        if args.get("untried") == "1":
            if "uid" not in session:
                abort(401, "Sign in to filter your untried puzzles.")
            where.append("NOT EXISTS (SELECT 1 FROM attempts a WHERE a.puzzle_id=p.puzzle_id AND a.user_id=%s)")
            params.append(session["uid"])
        clause = " AND ".join(where) or "TRUE"
        uid = session.get("uid")
        mode = "practice" if args.get("mode") == "practice" or args.get("band") or args.get("theme") else "rated"
        with db() as conn:
            order = []
            if args.get("exclude") and not args.get("id"):
                order.append("(p.puzzle_id=%s)")
                params.append(args["exclude"])
            if uid and mode == "rated" and not args.get("id"):
                order.append("EXISTS(SELECT 1 FROM attempts WHERE user_id=%s AND puzzle_id=p.puzzle_id)")
                order.append("abs(p.rating-%s)/200")
                params.extend((uid, storage.player(conn, uid)["rating"]))
            ordering = ", ".join([*order, "random()"])
            puzzle = conn.execute(f"""
                SELECT p.puzzle_id AS id,p.fen,p.rating,p.game_url,
                    ARRAY(SELECT t.name FROM puzzle_themes pt JOIN themes t USING (theme_id)
                          WHERE pt.puzzle_id=p.puzzle_id ORDER BY t.name) AS themes
                FROM puzzles p WHERE {clause} ORDER BY {ordering} LIMIT 1
            """, params).fetchone()
            rated = bool(puzzle and uid and mode == "rated" and not conn.execute(
                "SELECT 1 FROM attempts WHERE user_id=%s AND puzzle_id=%s LIMIT 1",
                (uid, puzzle["id"])).fetchone())
            hinted = bool(puzzle and uid and conn.execute(
                "SELECT 1 FROM training_hints WHERE user_id=%s AND puzzle_id=%s",
                (uid, puzzle["id"])).fetchone())
        if puzzle is None:
            abort(404, "No puzzles match these filters.")
        session.setdefault("nonce", secrets.token_urlsafe(24))
        run = dict(id=puzzle["id"], k=str(uuid4()), step=0, owner=session["nonce"], mode=mode, started=time.time())
        return dict(**puzzle, run=signer.dumps(run), rated=rated, hinted=hinted)

    def read_run(data):
        try:
            run = signer.loads(api_text(data, "run"), max_age=86400)
        except BadData:
            abort(400, "This puzzle session has expired. Start another puzzle.")
        if run["owner"] != session.get("nonce"):
            abort(403, "Start a new puzzle in this session.")
        return run

    @app.post("/api/hint")
    def hint():
        run = read_run(body())
        uid = session.get("uid")
        with db() as conn:
            if uid:
                conn.execute("SELECT user_id FROM users WHERE user_id=%s FOR UPDATE", (uid,))
                if conn.execute("SELECT 1 FROM attempts WHERE run_id=%s", (run["k"],)).fetchone():
                    abort(409, "This puzzle run already has a result.")
            puzzle = storage.solution(conn, run["id"])
            if not puzzle or run["step"] >= len(puzzle["moves"]):
                abort(404, "This puzzle is no longer available.")
            if uid:
                conn.execute("INSERT INTO training_hints VALUES (%s,%s) ON CONFLICT DO NOTHING", (uid, run["id"]))
            return dict(square=puzzle["moves"][run["step"]][:2])

    @app.get("/api/player")
    def player():
        if "uid" not in session:
            abort(401, "Sign in to see your puzzle rating.")
        with db() as conn:
            return storage.player(conn, session["uid"])

    @app.post("/api/move")
    def move():
        data = body()
        run = read_run(data)
        submitted = api_text(data, "move")
        uid = session.get("uid")
        with db() as conn:
            if uid:
                conn.execute("SELECT user_id FROM users WHERE user_id=%s FOR UPDATE", (uid,))
            puzzle = storage.solution(conn, run["id"])
            if not puzzle or run["step"] >= len(puzzle["moves"]):
                abort(404, "This puzzle is no longer available.")
            moves = puzzle["moves"]
            board = chess.Board(puzzle["fen"])
            step = run["step"]
            for previous in moves[:step]:
                board.push_uci(previous)
            if not re.fullmatch(r"[a-h][1-8][a-h][1-8][qrbn]?", submitted):
                abort(400, "Choose a legal move.")
            player_move = chess.Move.from_uci(submitted)
            if player_move not in board.legal_moves:
                abort(400, "That move is illegal in this position.")
            status, reply, reply_san = "failed", None, None
            san = board.san(player_move)
            board.push(player_move)
            if board.is_checkmate() or (submitted == moves[step] and step == len(moves) - 1):
                status = "solved"
            elif submitted == moves[step]:
                reply = moves[step + 1]
                reply_san = board.san(chess.Move.from_uci(reply))
                board.push_uci(reply)
                run["step"] += 2
                status = "continue"
            result = dict(status=status, fen=board.fen(), run=signer.dumps(run) if status=="continue" else None,
                          last_move=reply or submitted, reply=reply, san=san, reply_san=reply_san)
            if status != "continue":
                result["solution"] = san_line(puzzle["fen"], moves)
                if uid is not None:
                    seconds = max(0, int(time.time() - run.get("started", time.time())))
                    result["score"] = storage.record_attempt(conn, uid, run, submitted,
                                                             status == "solved", puzzle["rating"], seconds)
                    if result["score"] is None:
                        abort(409, "This puzzle run already has a result.")
            elif uid and conn.execute("SELECT 1 FROM attempts WHERE run_id=%s", (run["k"],)).fetchone():
                abort(409, "This puzzle run already has a result.")
        return result

    @app.get("/api/progress")
    def progress():
        if "uid" not in session:
            abort(401, "Sign in to see your progress.")
        with db() as conn:
            return storage.progress(conn, session["uid"])

    @app.get("/api/statistics")
    def statistics():
        if "uid" not in session:
            abort(401, "Sign in to see your statistics.")
        with db() as conn:
            return storage.statistics(conn, session["uid"])

    def require_admin():
        auth = request.authorization
        user, password = app.config.get("ADMIN_USERNAME"), app.config.get("ADMIN_PASSWORD")
        if not user or not password:
            abort(503, "Configure server administrator credentials to open puzzle management.")
        if not auth or auth.type != "basic" or not (
            hmac.compare_digest((auth.username or "").encode(), user.encode()) and
            hmac.compare_digest((auth.password or "").encode(), password.encode())
        ):
            return "Administrator credentials required.", 401, {"WWW-Authenticate": 'Basic realm="Puzzle library"'}
        if request.method == "POST" and not hmac.compare_digest(request.form.get("csrf", ""), session.get("admin_csrf", "!")):
            abort(403, "Refresh the admin page before submitting.")

    @app.route("/admin", methods=["GET", "POST"])
    def admin():
        denied = require_admin()
        if denied:
            return denied
        session.setdefault("admin_csrf", secrets.token_urlsafe(32))
        if request.method == "POST":
            try:
                notice = admin_write(request.form, request.files, db)
            except (ValueError, UnicodeError) as exc:
                return render_template("admin_error.html", message=str(exc)), 400
            except (psycopg.errors.ForeignKeyViolation, psycopg.errors.RestrictViolation):
                return render_template("admin_error.html", message="This puzzle has recorded attempts and must be retained."), 409
            return redirect(url_for("admin", notice=notice), code=303)
        search = request.args.get("id", "").strip()
        with db() as conn:
            if search:
                rows = conn.execute("SELECT * FROM puzzles WHERE puzzle_id=%s", (search,)).fetchall()
            else:
                rows = conn.execute("SELECT * FROM puzzles ORDER BY puzzle_id LIMIT 15").fetchall()
            total = conn.execute("SELECT count(*) AS n FROM puzzles").fetchone()["n"]
        return render_template("admin.html", rows=rows, search=search, total=total, csrf=session["admin_csrf"])

    @app.cli.command("init-db")
    def init_db():
        with db() as conn:
            storage.initialize(conn)
        click.echo("Schema ready.")

    @app.cli.command("import-puzzles")
    @click.argument("csv_file", type=click.File("r", encoding="utf-8-sig"))
    def import_csv(csv_file):
        try:
            with db() as conn:
                added, skipped = storage.import_records(conn, read_puzzles(csv_file))
        except ValueError as exc:
            raise click.ClickException(str(exc)) from exc
        click.echo(f"Added {added}. Already present {skipped}.")

    return app


def san_line(fen, moves):
    board = chess.Board(fen)
    result = []
    for uci in moves:
        move = chess.Move.from_uci(uci)
        result.append(board.san(move))
        board.push(move)
    return result


def admin_write(form, files, db):
    action = form.get("action")
    with db() as conn:
        if action == "create":
            record = parse_row(dict(form))
            added, _ = storage.import_records(conn, [record])
            if not added:
                raise ValueError("That puzzle ID already exists.")
            return f"Created {record['puzzle_id']}."
        if action == "import":
            upload = files.get("csv_file")
            if not upload:
                raise ValueError("Choose a Lichess CSV file.")
            with io.TextIOWrapper(upload.stream, encoding="utf-8-sig", newline="") as stream:
                added, skipped = storage.import_records(conn, read_puzzles(stream))
            return f"Imported {added} puzzles. Skipped {skipped} existing IDs."
        puzzle_id = form.get("puzzle_id", "")
        if action == "delete":
            result = conn.execute("DELETE FROM puzzles WHERE puzzle_id=%s", (puzzle_id,))
        elif action == "update":
            rating, popularity = int(form.get("rating", "")), int(form.get("popularity", ""))
            plays = int(form.get("nb_plays", ""))
            if not (800 <= rating <= 2699 and -100 <= popularity <= 100 and 0 <= plays <= 2147483647):
                raise ValueError("Check rating, popularity and play-count bounds.")
            result = conn.execute("UPDATE puzzles SET rating=%s,popularity=%s,nb_plays=%s WHERE puzzle_id=%s",
                                  (rating, popularity, plays, puzzle_id))
        else:
            raise ValueError("Unknown library action.")
        if not result.rowcount:
            raise ValueError("Puzzle ID was not found.")
        return f"{'Deleted' if action=='delete' else 'Updated'} {puzzle_id}."
