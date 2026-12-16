# Database (PostgreSQL)

This edition of Chess Lab (ChessPuzzleDB and the Opening Explorer) runs Flask, python-chess, PostgreSQL 16+, and the same training interface as the public site. Player data belongs to the database for that installation. The public host and the local course database have separate accounts, attempts and administrator credentials.

## Run on Windows

From the project directory, start `run-course.bat` and open **http://127.0.0.1:5080/**. Python 3 and PostgreSQL 16 or newer must be installed. The launcher installs the Python requirements when needed, creates its own loopback-only PostgreSQL cluster and imports the fixed 3,800-puzzle snapshot on first startup. Allow about a minute for the first launch. An existing PostgreSQL service or its administrator password is unnecessary. Set `PG_BIN` if the PostgreSQL tools are installed outside their usual location.

| Command | Purpose |
| --- | --- |
| `run-course.bat` | Start the website. |
| `run-course.bat --show-access` | Display this installation’s administrator and pgAdmin connection details in the local terminal. |
| `run-course.bat --port 5081` | Use another web port. |
| `run-course.bat --stop-db` | Stop this project’s private PostgreSQL process after stopping Flask. |

The course records and generated credentials persist under `%LOCALAPPDATA%\CAU-Chess-Tactics-Lab`. Keep this directory private. Press Ctrl+C in the launcher to stop the web server. To run against a separate PostgreSQL instance, configure the environment variables `DATABASE_URL`, `SECRET_KEY`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD`, install `requirements.txt`, and run from the `server` folder:

```sh
python -m flask --app app init-db
python -m flask --app app import-puzzles ../data/puzzles.csv
waitress-serve --call --listen=127.0.0.1:5080 app:create_app
```

Use a dedicated database and a role that owns its application schema. Set `COOKIE_SECURE=1` when deploying Flask behind HTTPS.

## Demonstration

1. Register a player on the training page. Use `demo_player` to match the example queries.
2. Open the featured puzzle **0Bir2**. White plays c5–d7 (Nd7+), Black replies Ka8 automatically, and White plays c1–c8 (Rc8#). The progress page should show one successful attempt.
3. Retry the same position and play c5–b7 (Nxb7). The legal wrong move finishes one failed run. Accuracy for those two attempts is 50%. Leaving a new puzzle halfway through adds zero finished attempts.
4. Filter by a rating band and a theme. Select untried puzzles while signed in to exclude completed runs.
5. Open **/admin** using the separate credentials from `--show-access`. Import `data/puzzles.csv` to demonstrate duplicate-safe validation. To demonstrate CRUD, copy a single CSV record, give it a new ID such as `CourseDemo`, and import it. Search its ID, change its rating, and delete it before recording an attempt. The database protects puzzles with attempt history.
6. Open pgAdmin with the local database connection details. Run [demo_queries.sql](demo_queries.sql). The first five statements cover rating search, theme search, recent attempts, accuracy by rating band and untried puzzles. The sixth verifies the 19 band counts.

## Relational design

This folder holds the SQL: [schema.sql](schema.sql) and [demo_queries.sql](demo_queries.sql). The Python code that uses them is in [`../server/`](../server/), and the tests are in [`../tests/`](../tests/).

[schema.sql](schema.sql) defines six normalized domain tables for the puzzle trainer, a `training_hints` table, and two tables for the opening trainer: `opening_progress` (best XP and completions per user, line and side) and `saved_openings`. `puzzle_moves` stores ordered UCI moves with a composite key. A deferred foreign key requires move 1 for every puzzle at commit. `puzzle_themes` links reusable theme names to puzzles and prevents duplicate pairs. Foreign keys cascade puzzle moves and tags and restrict deletion of users or puzzles with attempts. Each terminal attempt stores a unique run ID so repeated submissions cannot inflate scores.

The importer validates all required fields and uses python-chess to replay every setup and solution move. A rejected file rolls back as one transaction. Signed, session-bound run tokens track unfinished play. The server computes correctness from the stored line and accepts any legal alternative checkmate.

## Verification

From the project root with the Python requirements installed:

```sh
python -m unittest discover -s tests -v
```

The integration suite creates a disposable PostgreSQL cluster, loads the real CSV, runs all five demonstration queries and the balance audit, and exercises signup, isolation between accounts, wrong/partial/full and alternative-mate runs, retry handling, progress totals, administrative CRUD, importer rejection and SQL constraints. It stops and removes its own temporary database when finished.
