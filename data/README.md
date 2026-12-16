# Puzzle data

The fixed training set contains 3,800 distinct puzzles. Each of the 19 rating bands from 800–899 through 2600–2699 contributes 200 positions. The set contains 15,788 solution plies and 69 different theme tags. The puzzles come from the CC0 [Lichess open database](https://database.lichess.org/#puzzles).

## Reproduce the sample

From the project folder, run `python server/sample_puzzles.py` with `python-chess` installed. The command reads the included `data/lichess-prefix.csv.gz`, validates every selected setup and solution move and writes `data/puzzles.csv`. To compare the output separately, supply `--output replay.csv`.

The candidate snapshot consists of the first 32,768 source records and their header, in export order. Within each rating band, the sampler sorts eligible puzzle IDs by the SHA-256 hash of the UTF-8 string `cau-tactics-fall-2026:<PuzzleId>`. It takes the first 200 unique legal positions. This makes the selection independent of changes to Python's random-number generator.

| File or input | SHA-256 |
| --- | --- |
| Frozen candidate CSV, after decompression | `9f5b2145fa24e5097d56b78bcfc3d4d67cdaff83a534b3f11589dbf29872a653` |
| Distributed gzip file | `1d74f4f76ca2ce89d48f5eddaf9f54d6f83c4973a315825bbbef194ba631a875` |
| Training CSV | `8620b5dcd2a756f1af4da3f0810c7eb9287c7a43cae7874e00671a5488fc887e` |

The upstream export was retrieved on November 29, 2026 (Tashkent). The server reported the ETag `"6ae6f0f4-12766d85"`. The first 4,194,304 compressed bytes had SHA-256 `e748d691d90d1466d155f63c3ceff97118c3a81e42a1a6b6419debf8fcb02062`. The publisher periodically replaces the file at the [export URL](https://database.lichess.org/lichess_db_puzzle.csv.zst).

To build a new snapshot from an upstream archive, install the optional `zstandard` package and run `python server/sample_puzzles.py --freeze path/to/lichess_db_puzzle.csv.zst`. This replaces the candidate snapshot and generated training CSV.

## Import semantics

The training CSV preserves the original Lichess columns, including the pre-setup FEN and move sequence. The importer applies the opponent's setup move to produce the starting FEN. The player supplies the first remaining move, the server replies with the next and the sequence alternates until the final player move.

For a short demo, puzzle `0Bir2` is a two-move back-rank mate. White plays **Nd7+** from c5, Black replies **Ka8**, and White finishes with **Rc8#** from c1. On a fresh attempt **Nxb7** from c5 is a legal wrong move. Puzzle `01ngC` contains two legal mates, `a5b4` and `a5a3`.
