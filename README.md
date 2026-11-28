# ChessPuzzleDB

Open the [public training board](https://cau-chess-tactics-lab.equalcorgi66.chatgpt.site/) in any modern browser. A guest can play immediately. Register a player account to save completed attempts and see accuracy by rating band and theme.

The main menu opens **Solve puzzles**, **My progress**, **Statistics**, and **Settings**. Statistics shows clean rated solve rate, current and best clean streaks, solve times and daily activity and rating charts. Choose a seven-day or 28-day chart range. Account settings let you rename your account and update your password. A password change keeps the current browser signed in and revokes other sessions.

Open **Settings** beneath the board to choose a theme and piece set or adjust training feedback. A live board preview shows appearance changes, and the browser saves your preferences. After a missed puzzle, use **Retry** for a new attempt or **Show solution** to review the line.

**Rated puzzles** start at a player rating of 1,200 and favor untried puzzles near that rating. A first, unassisted solve earns rating and 10–20 XP. A first miss or a hint-assisted finish costs rating. An assisted solve earns 5 XP. The rating change uses an Elo expectation with K=32 and a floor of 100. Every 100 XP advances one level. Custom puzzles and repeats count toward attempt history without changing rating or XP. A hint highlights the piece to move. Thinking time is measured for the whole run and appears in completed attempt history.

Use **Full board** below the board for a larger board with a compact control strip. Exit with Escape or the same button. Progress, custom filters and board settings each open in their own view.

## Classroom demonstration

1. Sign in and open [featured puzzle 0Bir2](https://cau-chess-tactics-lab.equalcorgi66.chatgpt.site/?puzzle=0Bir2).
2. Move the white knight from **c5 to d7**. After Black replies **Ka8**, move the rook from **c1 to c8** for checkmate.
3. Reopen the featured puzzle and try **c5 to b7**. Open **My progress** to compare the two recorded results. A new account with exactly these two attempts will show 50% accuracy.
4. For the database demonstration, start **run-course.bat**. Follow the [course walkthrough](course/README.md) for pgAdmin, administrative CRUD, the five SQL queries, constraints and integration tests.

For a prepared public demonstration, the player account `demo_player` starts with one solved and one failed attempt on the featured puzzle. Its sign-in details are in `../.private/demo-player.json` on the project owner's computer. A professor can also play as a guest or create an independent account.

## Implementation

| Edition | Runtime and storage | Use |
| --- | --- | --- |
| Public website | Cloudflare Worker, chess.js, managed D1 SQL database | Browser access without running the student's computer |
| Course installation | Flask, python-chess, PostgreSQL 16+ | Direct SQL inspection, schema and transaction demonstrations |

Both editions serve the same HTML, CSS, JavaScript, board artwork and fixed Lichess sample. Each installation owns its player accounts and results. The responsive interface uses Bootstrap 5 utilities and custom CSS. The [dataset notes](data/README.md) describe the 19 rating bands, sampling seed, checksums and reproduction procedure.

```mermaid
erDiagram
    users ||--o{ attempts : records
    puzzles ||--o{ attempts : receives
    puzzles ||--|{ puzzle_moves : orders
    puzzles ||--o{ puzzle_themes : has
    themes ||--o{ puzzle_themes : classifies
```

## Hosted administration and verification

The public site serves a password-protected administration page at **/admin**. The username is `admin`. The initial password is kept in `../.private/hosted-admin.txt` on the project owner's computer. It can be rotated by updating the hosted `ADMIN_PASSWORD` secret. `SIGNING_SECRET` signs sessions and puzzle runs. Keep both values out of source control.

Administrators can import a Lichess CSV, look up a puzzle, edit its rating and popularity and delete a puzzle that has no attempts. The database commits each hosted import batch atomically. To resume the fixed-sample import, run `python hosted/seed.py https://cau-chess-tactics-lab.equalcorgi66.chatgpt.site --password-file ../.private/hosted-admin.txt`.

With Node.js 24, run `npm ci`, `npm run build`, then `node hosted/test.mjs` to check the hosted request handler against a disposable SQL database. The hosted schema lives in `hosted/schema.ts`. Generate schema migrations with `npm run db:generate`. The [PostgreSQL schema](course/schema.sql) and [demonstration queries](course/demo_queries.sql) can be opened directly in pgAdmin.

