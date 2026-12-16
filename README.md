# Chess Lab

Chess Lab is one website for chess training. It combines two final projects:

| Course | Project | Where it lives in Chess Lab |
| --- | --- | --- |
| Database Systems | **ChessPuzzleDB**: puzzle training and progress tracking on PostgreSQL | Home, **Solve puzzles**, **Statistics**, **My progress**, `/admin`; [`server/`](server/), [`database/`](database/) |
| Data Structures & Algorithms | **Opening Explorer**: C++ trie, hash tables and linked stack compiled to WebAssembly | **Explorer**, **Guided practice**, **Opening library** at `/openings/`; [`openings/`](openings/), [`web/openings/`](web/openings/) |

Live site: **https://chesslab.mdoniyorbekovic.workers.dev/**

A sidebar on every page links both trainers. Language (English, Uzbek, Russian), light/dark mode, board palette, piece set and the player account are shared across the site. One account holds puzzle attempts and opening lessons. **My progress** and the home dashboard show both, and the level is computed from puzzle XP plus opening XP.

## Project layout

```
ChessLab/
├── web/            The website people see: pages, styles, scripts, pieces, sounds, chess engine
│   └── openings/   The Opening Explorer pages (DSA project, front end)
├── server/         Python + Flask server for the local edition (Database Systems project)
│   └── templates/  Admin pages rendered by Flask
├── database/       PostgreSQL schema and the five demonstration queries
├── tests/          PostgreSQL integration tests (11)
├── openings/       C++ trie, hash tables and linked stack, opening data, benchmark and report (DSA)
├── data/           The 3,800-puzzle sample from Lichess
├── cloudflare/     The online edition: Cloudflare Worker API, D1 migrations, build and test
├── run-course.bat  Starts the local edition on Windows
├── requirements.txt, package.json, wrangler.jsonc   Python packages, Node packages, Cloudflare settings
```

## Run on Windows

Python 3 and PostgreSQL 16 or newer must be installed. From this folder, start `run-course.bat` and open **http://127.0.0.1:5080/**. The first launch creates a private local PostgreSQL cluster and imports the 3,800-puzzle snapshot. This takes about a minute. See the [database guide](database/README.md) for launcher options, pgAdmin access and admin credentials (`run-course.bat --show-access`).

## Demonstration script

1. **Home.** The dashboard lists both trainers. Register a player in the account dialog (sidebar, bottom).
2. **Puzzles (Database Systems).** Open **Solve puzzles** and load puzzle **0Bir2**. Play c5–d7, wait for Ka8, then play c1–c8 for mate. Retry and play c5–b7 to record a failed attempt. **My progress** shows 50% accuracy over two attempts.
3. **Openings (DSA).** Open **Guided practice**, pick a line and train it as White. A clean run earns 20 XP and an assisted run earns 10. In **Explorer**, play moves to see the hash table name the opening (ECO code and name) and the trie list the continuations, and use undo to step back with the linked stack.
4. **One profile.** Return to **My progress**. Opening lessons and saved openings now sit next to the puzzle history, and the home dashboard combines XP from both trainers.
5. **Guest merge.** Sign out, finish a lesson as a guest, then sign in. The guest's opening progress moves into the account.
6. **SQL.** Run the five queries in [`database/demo_queries.sql`](database/demo_queries.sql) in pgAdmin. Use `/admin` for puzzle CRUD.
7. **Algorithms.** Choose **DSA report** in the project card on the home page for the trie vs. linear-scan benchmark.

## Database design

[`database/schema.sql`](database/schema.sql) defines the PostgreSQL schema: six tables for the puzzle trainer, `training_hints` for hint use, and two tables for opening progress.

```mermaid
erDiagram
    users ||--o{ attempts : records
    puzzles ||--o{ attempts : receives
    puzzles ||--|{ puzzle_moves : orders
    puzzles ||--o{ puzzle_themes : has
    themes ||--o{ puzzle_themes : classifies
    users ||--o{ training_hints : uses
    puzzles ||--o{ training_hints : "hinted in"
    users ||--o{ opening_progress : completes
    users ||--o{ saved_openings : bookmarks
```

| Table | Key | Notes |
| --- | --- | --- |
| `opening_progress` | (`user_id`, `line_key`, `side`) | `best_xp` ∈ {10, 20}, `completions` > 0, first and last completion times. Only the best run per line and side counts. |
| `saved_openings` | (`user_id`, `line_key`) | Bookmarked lines, with `saved_at`. |

`line_key` is `"Opening name|SAN moves"`. It identifies one of 3,865 lines in the fixed opening catalog, which is a read-only file shared with the C++ trie. The server checks every key against that catalog before writing. A `CHECK` constraint enforces the key's shape. Every non-key column depends on the whole key, so both tables are in 3NF. Deleting a user cascades to both tables.

## Verification

| Check | Command (from this folder) |
| --- | --- |
| PostgreSQL integration tests (11) | `python -m unittest discover -s tests -v` |
| Online edition (Cloudflare API) | `npm ci`, then `npm test` |
| C++ data-structure tests | `cd openings` then `g++ -std=c++17 -O2 core/test.cpp -o core-test && ./core-test` |
| WebAssembly module | `cd openings` then `node core/test-browser.cjs` |
| Explorer browser checks | `cd openings` then `python tools/browser_test.py` |
| Trie vs. linear-scan benchmark | see [`openings/README.md`](openings/README.md) |

## Online edition (Cloudflare)

[`cloudflare/`](cloudflare/) re-implements the server API as a Cloudflare Worker on a D1 (SQLite) database, with the same endpoints. `cloudflare/schema.ts` and the SQL files in `cloudflare/migrations/` mirror the PostgreSQL schema. On its first request the Worker applies any migrations that are missing (`cloudflare/migrate.js`) and records them in `d1_migrations`, the table that `wrangler d1 migrations apply` also uses.

`npm run build` writes `build/site` (the public files) and `build/worker/index.js` (the API and the password-protected admin page). [`wrangler.jsonc`](wrangler.jsonc) deploys both as one Worker named `chesslab`.

First deployment (Node.js 18 or newer, from this folder):

1. `npm ci`
2. `npx wrangler login`
3. `npx wrangler d1 create chess-lab`, then put the printed `database_id` in `wrangler.jsonc`
4. `npx wrangler secret put SIGNING_SECRET` (a long random string), then `npx wrangler secret put ADMIN_PASSWORD`
5. `npm run deploy`
6. Open `/admin` on the site, sign in as `admin` with `ADMIN_PASSWORD` and import `data/puzzles.csv`. The tables are created automatically on the first request.

After a code change, run `npm run deploy` again. Keep the admin password and signing secret out of source control.
