"""End-to-end database tests in a disposable private PostgreSQL cluster.

Run from the project folder: python -m unittest discover -s tests -v"""
import csv
import io
import re
import secrets
import subprocess
import tempfile
import sys
import unittest
from pathlib import Path
from uuid import uuid4

import chess
import psycopg

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "server"))

from app import create_app  # noqa: E402
import storage  # noqa: E402
from run_local import PROJECT, binary_dir, local_settings, prepare  # noqa: E402
from puzzle_data import parse_row  # noqa: E402


class DatabaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix="cau-chess-test-")
        cls.addClassCleanup(cls.temp.cleanup)
        state = Path(cls.temp.name)
        pg = binary_dir()
        settings = local_settings(state)
        cls.addClassCleanup(subprocess.run, [pg/"pg_ctl", "-D", state/"postgres", "-m", "fast", "stop"],
                            capture_output=True)
        cls.url = prepare(state, settings, pg)
        cls.app = create_app(dict(TESTING=True, DATABASE_URL=cls.url, SECRET_KEY=secrets.token_hex(32),
                                  ADMIN_USERNAME="course_admin", ADMIN_PASSWORD=secrets.token_hex(20)))
        with (PROJECT/"data/puzzles.csv").open(encoding="utf-8-sig", newline="") as stream:
            cls.raw = next(csv.DictReader(stream))

    def setUp(self):
        self.client = self.app.test_client()

    def register(self):
        name = "p_" + uuid4().hex[:12]
        data = dict(username=name, email=name+"@test.invalid", password="synthetic-password")
        self.assertEqual(self.client.post("/api/register", json=data).status_code, 201)
        return data

    def start(self, key):
        r = self.client.get("/api/puzzles", query_string={"id":key})
        self.assertEqual(r.status_code, 200)
        return r.json

    def play(self, run, uci, status):
        r = self.client.post("/api/move", json={"run":run, "move":uci})
        self.assertEqual(r.status_code, 200, r.get_data(as_text=True))
        self.assertEqual(r.json["status"], status)
        return r.json

    def test_01_dataset_and_queries(self):
        meta = self.client.get("/api/meta").json
        self.assertEqual(meta["total"], 3800)
        self.assertEqual(len(meta["bands"]), 19)
        with storage.connect(self.url) as conn:
            rows = conn.execute("SELECT rating/100,count(DISTINCT puzzle_id) n FROM puzzles GROUP BY 1").fetchall()
            self.assertEqual([r["n"] for r in rows], [200]*19)
            counts = conn.execute("SELECT count(*) AS n FROM puzzle_moves").fetchone()
            self.assertGreater(counts["n"], 3800)
        r = self.client.get("/api/puzzles?band=1000&theme=fork").json
        self.assertIn("fork", r["themes"])
        self.assertTrue(1000 <= r["rating"] <= 1099)
        self.assertEqual(self.client.get("/api/puzzles?band=3000").status_code, 400)

    def test_02_attempt_lifecycle(self):
        self.register()
        # An abandoned continuation and illegal input do not produce attempts.
        p = self.start("0Bir2")
        illegal = self.client.post("/api/move", json=dict(run=p["run"], move="a1a8"))
        self.assertEqual(illegal.status_code, 400)
        partial = self.play(p["run"], "c5d7", "continue")
        self.assertEqual(partial["reply_san"], "Ka8")
        self.assertEqual(self.client.get("/api/progress").json["summary"]["attempts"], 0)
        p = self.start("0Bir2")
        self.play(p["run"], "c5b7", "failed")
        self.play(p["run"], "c5b7", "failed")  # A retry must be idempotent.
        p = self.start("0Bir2")
        partial = self.play(p["run"], "c5d7", "continue")
        complete = self.play(partial["run"], "c1c8", "solved")
        self.assertTrue(chess.Board(complete["fen"]).is_checkmate())
        report = self.client.get("/api/progress").json
        self.assertEqual(report["summary"], {"attempts":2, "solved":1})
        self.assertEqual(report["history"][0]["submitted_move"], "c1c8")
        self.assertTrue(report["history"][0]["is_correct"])
        self.assertEqual(report["bands"][0]["solved"], 1)
        self.assertTrue(all(x["attempts"] == 2 for x in report["themes"]))
        self.assertEqual(self.client.get("/api/puzzles?id=0Bir2&untried=1").status_code, 404)

    def test_03_alternative_checkmate_and_guest(self):
        p = self.start("01ngC")
        with storage.connect(self.url) as conn:
            listed = storage.solution(conn, "01ngC")["moves"][0]
        alt = next(m for m in ("a5b4", "a5a3") if m != listed)
        self.assertTrue(chess.Board(self.play(p["run"], alt, "solved")["fen"]).is_checkmate())
        self.assertEqual(self.client.get("/api/progress").status_code, 401)

    def test_hint_scoring_and_rating_persistence(self):
        self.register()
        first = self.start("01ngC")
        self.assertTrue(first["rated"])
        response = self.client.post("/api/hint", json={"run":first["run"]})
        self.assertEqual(response.json, {"square":"a5"})
        restarted = self.start("01ngC")
        self.assertTrue(restarted["hinted"])
        score = self.play(restarted["run"], "a5a3", "solved")["score"]
        self.assertEqual((score["delta"], score["earned"]), (-28, 5))
        self.assertEqual(self.client.get("/api/player").json["rating"], 1172)
        self.assertFalse(self.start("01ngC")["rated"])
        clean = self.start("0Bir2")
        continued = self.play(clean["run"], "c5d7", "continue")
        score = self.play(continued["run"], "c1c8", "solved")["score"]
        self.assertGreater(score["delta"], 0)
        self.assertGreaterEqual(score["earned"], 10)
        self.assertEqual(self.client.get("/api/progress").json["player"], score["player"])
        data = self.client.get("/api/statistics").json
        self.assertEqual((data["summary"]["rated"],data["summary"]["clean"],data["summary"]["hinted"]),(2,1,1))
        self.assertEqual(data["streak"],{"current":1,"best":1})
        self.assertEqual(data["days"][0]["attempts"],2)

    def test_account_settings(self):
        account = self.register()
        second = self.app.test_client()
        self.assertEqual(second.post("/api/login",json=account).status_code,200)
        rename = "new_" + uuid4().hex[:10]
        self.assertEqual(self.client.post("/api/account/profile",json={"username":rename}).json["username"],rename)
        self.assertEqual(second.get("/api/meta").json["user"]["username"],rename)
        new = "new-synthetic-password"
        changes = dict(current_password=account["password"],new_password=new,confirm_password=new)
        self.assertEqual(self.client.post("/api/account/password",json={**changes,"current_password":"wrong"}).status_code,403)
        self.assertEqual(self.client.post("/api/account/password",json=changes).status_code,200)
        self.assertEqual(self.client.get("/api/player").status_code,200)
        self.assertEqual(second.get("/api/player").status_code,401)
        self.assertEqual(second.post("/api/login",json=dict(username=rename,password=account["password"])).status_code,401)
        self.assertEqual(second.post("/api/login",json=dict(username=rename,password=new)).status_code,200)

    def test_04_authentication_and_visibility(self):
        data = self.register()
        self.assertEqual(self.client.post("/api/register", json=data).status_code, 409)
        self.assertEqual(self.client.get("/admin").status_code, 401)
        p = self.start("0Bir2")
        outsider = self.app.test_client()
        self.assertEqual(outsider.post("/api/move", json=dict(run=p["run"], move="c5d7")).status_code, 403)
        self.client.post("/api/logout", json={})
        self.assertEqual(self.client.get("/api/progress").status_code, 401)
        self.assertEqual(self.client.post("/api/login", json=dict(username=data["username"],password="wrong")).status_code,401)
        self.assertEqual(self.client.post("/api/login", json=data).json["username"], data["username"])
        self.assertEqual(self.client.get("/api/progress").json["summary"]["attempts"], 0)

    def test_05_database_constraints(self):
        data = self.register()
        sql = [
            ("INSERT INTO users(username,email,password_hash) VALUES(%s,'other@example.test','hash')",(data["username"],)),
            ("UPDATE puzzles SET rating=3000 WHERE puzzle_id='0Bir2'", ()),
            ("INSERT INTO attempts(user_id,puzzle_id,submitted_move,is_correct) VALUES(-1,'0Bir2','c5d7',true)", ()),
            ("UPDATE puzzle_moves SET uci_move='z9z9' WHERE puzzle_id='0Bir2' AND move_number=1", ()),
            ("DELETE FROM puzzle_moves WHERE puzzle_id='0Bir2' AND move_number=1", ()),
        ]
        for statement, params in sql:
            with self.subTest(statement=statement):
                with self.assertRaises(psycopg.IntegrityError):
                    with storage.connect(self.url) as conn:
                        conn.execute(statement, params)

    def test_06_admin_crud_and_import(self):
        auth = ("course_admin", self.app.config["ADMIN_PASSWORD"])
        page = self.client.get("/admin", auth=auth)
        self.assertEqual(page.status_code, 200)
        csrf = re.search(r'name="csrf" value="([^"]+)"', page.get_data(as_text=True)).group(1)
        def post(action, **fields):
            return self.client.post("/admin", auth=auth, data={"action":action, "csrf":csrf, **fields})
        self.assertEqual(self.client.post("/admin",auth=auth,data={"action":"delete"}).status_code,403)
        raw = dict(self.raw, PuzzleId="CourseDemo")
        self.assertEqual(post("create", **raw).status_code, 303)
        self.assertEqual(post("update",puzzle_id="CourseDemo",rating="1501",popularity="42",nb_plays="23").status_code,303)
        self.assertEqual(self.start("CourseDemo")["rating"], 1501)
        self.assertEqual(post("delete",puzzle_id="CourseDemo").status_code, 303)
        with storage.connect(self.url) as conn:
            for table in ["puzzle_moves","puzzle_themes"]:
                self.assertIsNone(conn.execute(f"SELECT 1 FROM {table} WHERE puzzle_id='CourseDemo'").fetchone())
        # An attempted puzzle cannot be deleted.
        self.register()
        self.play(self.start("0Bir2")["run"], "c5b7", "failed")
        csrf = re.search(r'name="csrf" value="([^"]+)"',
                         self.client.get("/admin", auth=auth).get_data(as_text=True)).group(1)
        self.assertEqual(post("delete",puzzle_id="0Bir2").status_code, 409)
        csv_text = io.StringIO()
        writer = csv.DictWriter(csv_text, fieldnames=list(raw))
        writer.writeheader()
        writer.writerow(raw)
        writer.writerow(dict(raw, PuzzleId="BadRow", FEN="invalid"))
        response = post("import", csv_file=(io.BytesIO(csv_text.getvalue().encode()), "invalid.csv"))
        self.assertEqual(response.status_code, 400)
        self.assertIn("Invalid FEN", response.get_data(as_text=True))
        self.assertEqual(self.client.get("/api/puzzles?id=CourseDemo").status_code, 404)
        with self.assertRaisesRegex(ValueError, "Illegal move"):
            parse_row(dict(self.raw, Moves="a1a8 a8a1"))

    def test_08_opening_progress_sync(self):
        line = "Italian Game|e4 e5 Nf3 Nc6 Bc4"
        self.assertEqual(self.client.get("/api/openings/progress").status_code, 401)
        self.assertEqual(self.client.post("/api/openings/complete",
                                          json=dict(line=line, side="w", xp=20)).status_code, 401)
        self.register()
        meta = self.client.get("/api/meta").json["openings"]
        self.assertEqual((meta["lines"], meta["lessons"]), (3865, 284))
        bad = [dict(line="Made Up|e4", side="w", xp=20), dict(line=line, side="x", xp=20),
               dict(line=line, side="w", xp=15), dict(line=line, side="w", xp=True)]
        for payload in bad:
            with self.subTest(payload=payload):
                self.assertEqual(self.client.post("/api/openings/complete", json=payload).status_code, 400)
        first = self.client.post("/api/openings/complete", json=dict(line=line, side="w", xp=10)).json
        self.assertEqual((first["earned"], first["profile"]["xp"]), (10, 10))
        better = self.client.post("/api/openings/complete", json=dict(line=line, side="w", xp=20)).json
        self.assertEqual((better["earned"], better["profile"]["xp"]), (10, 20))
        repeat = self.client.post("/api/openings/complete", json=dict(line=line, side="w", xp=10)).json
        self.assertEqual((repeat["earned"], repeat["profile"]["xp"], repeat["profile"]["sessions"]), (0, 20, 3))
        self.assertEqual(self.client.post("/api/openings/saved", json=dict(line=line, saved=True)).json["saved"], [line])
        merged = self.client.post("/api/openings/merge", json=dict(
            completed={line + "|w": 10, line + "|b": 20, "Fake|e4|w": 20}, saved=["Fake|e4", line])).json
        self.assertEqual(merged["completed"], {line + "|w": 20, line + "|b": 20})
        self.assertEqual((merged["xp"], merged["saved"]), (40, [line]))
        self.assertEqual(sorted((row["side"], row["xp"]) for row in merged["lessons"]), [("b", 20), ("w", 20)])
        self.assertEqual(self.client.post("/api/openings/saved", json=dict(line=line, saved=False)).json["saved"], [])
        summary = self.client.get("/api/dashboard").json
        self.assertEqual((summary["openings"]["lines"], summary["openings"]["xp"], summary["xp"]), (2, 40, 40))
        with self.assertRaises(psycopg.IntegrityError):
            with storage.connect(self.url) as conn:
                conn.execute("INSERT INTO opening_progress(user_id,line_key,side,best_xp) "
                             "SELECT user_id,'No separator','w',15 FROM users LIMIT 1")

    def test_09_pages_served(self):
        for path, marker in (("/", "Chess Lab"), ("/openings/", "Opening Explorer"),
                             ("/shell.js", "chesslab"), ("/openings/report.html", "trie")):
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertEqual(response.status_code, 200)
                self.assertIn(marker, response.get_data(as_text=True))
                response.close()
        self.assertEqual(self.client.get("/openings").status_code, 302)
        self.assertEqual(self.client.get("/openings/../app.py").status_code, 404)

    def test_07_audit_sql(self):
        with storage.connect(self.url) as conn:
            cursor = conn.execute((PROJECT/"database/demo_queries.sql").read_text(encoding="utf-8"))
            results = 1
            while cursor.nextset():
                results += 1
            self.assertEqual(results, 6)


if __name__ == "__main__":
    unittest.main()
