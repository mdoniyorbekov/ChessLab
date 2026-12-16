// Run from any directory with Node. Validate source SAN and canonicalize EPD.
const fs = require("node:fs");
const path = require("node:path");
const { Chess } = require("./load-browser.cjs")("chess.js");
const root = path.join(__dirname, "..");
const input = fs.readFileSync(path.join(root, "data/openings.tsv"), "utf8").trim().split(/\r?\n/);
if (input.shift() !== "eco\tname\tpgn") throw Error("Unexpected opening file header");
const records = input.map((row, i) => {
    const [eco,name,pgn,...extra] = row.split("\t");
    if (extra.length || !/^[A-E]\d\d$/.test(eco) || !name || !pgn) throw Error("Invalid row "+(i+2));
    const game = new Chess();
    const sans = pgn.replace(/\d+\.(?:\.\.)?/g, "").trim().split(/\s+/);
    const uci = sans.map(san => {
        const move = game.move(san);
        if (!move) throw Error("Illegal "+san+" in "+name);
        return move.from+move.to+(move.promotion||"");
    });
    const fields = game.fen().split(" ").slice(0,4);
    if (fields[3] !== "-" && !game.moves({verbose:true}).some(m=>m.flags.includes("e"))) fields[3] = "-";
    return [eco,name,sans.join(" "),uci.join(" "),fields.join(" ")];
});
fs.writeFileSync(path.join(root, "core/records.tmp.json"), JSON.stringify(records));
console.log(records.length+" validated records");
