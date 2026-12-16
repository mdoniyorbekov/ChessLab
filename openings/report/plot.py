"""Render the recorded native measurements. From OE: py report/plot.py."""
from pathlib import Path
import csv
import matplotlib.pyplot as plt
from matplotlib.ticker import ScalarFormatter
directory = Path(__file__).resolve().parent
with (directory / "benchmark.csv").open() as source:
    rows = list(csv.DictReader(source))
sizes = [int(row["sequences"]) for row in rows]
fig, axis = plt.subplots(figsize=(7.2, 3.9), layout="constrained")
for column, label, color in [
    ("trie_us_per_query", "Character trie + DFS", "#22644c"),
    ("linear_us_per_query", "Linear scan", "#9f4e25"),
]:
    axis.plot(sizes, [float(row[column]) for row in rows], marker="o", lw=2.1, label=label, color=color)
axis.set_xscale("log")
axis.set_yscale("log")
axis.set_xticks(sizes, ["100", "1,000", "10,000", "50,000"])
axis.set_ylabel("Median batch average (µs / query)")
axis.set_xlabel("Synthetic sequences")
axis.grid(alpha=0.22)
axis.legend(frameon=False)
axis.spines[["top", "right"]].set_visible(False)
fig.savefig(directory.parent.parent / "web/openings/report-chart.svg", metadata={"Date": None})

