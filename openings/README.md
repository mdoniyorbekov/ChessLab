# Opening Explorer (DSA project)

The Opening Explorer is the opening-training half of Chess Lab. It is served at **/openings/**. Its data structures (a character trie, hash tables and a linked undo stack) are written in C++ and compiled to WebAssembly. This folder holds the C++ source, the data, the report and the tools. The browser application is in [`../web/openings/`](../web/openings/).

## Demonstrate the project

1. Choose **Opening Explorer** in the sidebar. The board starts in the Italian Game after 3.Bc4. Drag the black knight from g8 to f6 to enter the Two Knights Defense. Inspect the move insight and Stockfish evaluation.
2. Use the previous-move control to return to the Italian Game. Select a different book continuation or use the first-position control to play from move one.
3. Open **Library**, select **Guided teaching lines**, and search for a variation. Open its study card and read **Strategy** for the plan, common mistake, and sample frequency.
4. Choose **Practice this opening**. Train as White or Black. The explorer plays the opponent's replies. A legal move outside the lesson receives feedback and leaves the position available for a retry. Some lines accept an alternative that continues into a related variation.
5. Finish a lesson to earn 10 XP, or 20 XP for a clean, unaided run. A later improvement earns the difference. Each side is scored independently. Guests keep progress and saved openings in browser storage. Signed-in players keep them in the PostgreSQL tables `opening_progress` and `saved_openings`. A guest's progress moves into the account on sign-in.
6. Open **Progress** in the sidebar to see opening lessons next to puzzle results. Open **Project & sources → DSA report** for the implementation, correctness checks, benchmark chart and raw measurements.

## Analyze a game

The sidebar's **Analysis** link opens Chess Lab's shared analysis board. The explorer keeps its own analysis view at **/openings/?view=analysis**. Play both colors from the initial position, or type/paste one PGN and choose **Load game**. Use the move list or arrows to replay the game. Trying another move creates a branch and preserves the original line. Under the board, choose 0 to switch the engine off or 1–3 to see ranked Stockfish continuations. Scores are from White’s perspective. Click a line to play its first move.

## Personalize your board

Language (English, Uzbek, Russian) and light/dark mode are set in the sidebar and apply to the whole site. The settings button under the board offers six board palettes, six piece sets, six illustrated coaches, sound effects and narration. Board palettes and piece sets shared with the puzzle trainer carry across both pages.

## Run

Start the whole site with `run-course.bat` from the project root and open http://127.0.0.1:5080/openings/. To serve only the static pages without accounts, run `python -m http.server 8000 --directory web` from the project root and open http://localhost:8000/openings/. Progress then stays in the browser.

## Source and verification

| Location | Contents |
| --- | --- |
| `../web/openings/app.js`, `coach.js` | Explorer, animated board, guided practice, move explanations and progress |
| `core/` | C++ character trie, hash tables, linked undo stack, comparison experiment, WebAssembly bridge and tests |
| `data/openings.tsv` | Fixed snapshot of 3,865 Lichess opening records |
| `tools/build_catalog.py`, `tools/plans.txt`, `tools/lessons.txt` | Practice selection and teaching material |
| `../web/openings/catalog.js` | Prepared 100-family, 284-line practice collection |
| `../web/openings/engine/`, `evaluation.js` | Local Stockfish 19 worker, compiled engine and UCI adapter |
| `../web/openings/sources.html` | Data provenance, selection method, piece and library licenses |
| `../web/openings/report.html`, `report/` | DSA report, chart and per-query measurements |

Run the native tests and reproduce the benchmark with a C++17 compiler from this folder.

```sh
g++ -std=c++17 -O2 core/test.cpp -o core-test
./core-test
g++ -std=c++17 -O2 core/benchmark.cpp -o core-benchmark
./core-benchmark report/benchmark.csv report/queries.csv
```

Use `node core/test-browser.cjs` to test the distributed C++/WebAssembly module. To rebuild it on Windows with Node.js and a WASI SDK, run `./core/build-wasm.ps1 -WasiSdk <SDK-directory>`. To regenerate the practice catalog, pass the source dataset's `games.csv` path to `python tools/build_catalog.py`. The game corpus is linked in the sources page.

Run `python tools/browser_test.py` for desktop and narrow-viewport integration checks in an isolated Chrome profile. Set `CHROME_BIN` if Chrome is installed in a nonstandard location.
