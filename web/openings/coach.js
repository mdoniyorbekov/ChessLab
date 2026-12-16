/* First principles and annotated teaching positions. Keys use SAN move order. */
const teachingNotes = {
  e4: "White occupies e4, controls d5 and opens diagonals for the queen and king’s bishop.",
  d4: "White claims central space and frees the c1 bishop. The queen on d1 already supports the pawn.",
  c4: "White attacks d5 from the flank and keeps both central pawns flexible.",
  Nf3: "The knight develops toward the center, covers d4 and e5, and clears g1 for castling.",
  "e4 e5":
    "Black matches White’s central claim, controls d4 and clears the king’s bishop.",
  "e4 e5 Nf3":
    "The knight develops with a threat against e5. Black must decide how to support or counterattack that pawn.",
  "e4 e5 Nf3 Nc6":
    "Black defends e5 while developing the queenside knight and increasing control of d4.",
  "e4 e5 Nf3 Nc6 Bc4":
    "From c4 the bishop eyes f7, the pawn defended only by the king. White is one move closer to castling.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5":
    "Black points the bishop at f2 and contests d4. White can prepare a central break with c3 or develop more quietly.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 c3":
    "The c-pawn supports d4. White gives up the knight’s natural c3 square to build a larger pawn center.",
  "e4 e5 Nf3 Nc6 Bc4 Bc5 d3":
    "White reinforces e4 and opens the c1 bishop’s diagonal. The d4 break can wait until the pieces are ready.",
  "e4 e5 Nf3 Nc6 Bc4 Nf6":
    "Black develops with tempo against e4. White must decide whether to defend the pawn or attack f7.",
  "e4 e5 Nf3 Nc6 Bb5":
    "The bishop challenges the knight that guards e5. Capturing on c6 may damage Black’s pawns, but gives up the bishop pair.",
  "e4 e5 Nf3 Nc6 Bb5 a6":
    "Black asks the bishop to decide now and prepares a possible queenside expansion with b5.",
  "e4 e5 Nf3 Nf6":
    "Black counterattacks e4. Both players must calculate the consequences of taking a central pawn.",
  "e4 e5 Nf3 Nc6 d4":
    "White challenges e5 before Black castles. After an exchange on d4 the files open for the heavier pieces.",
  "e4 e5 f4":
    "White offers the f-pawn to deflect Black’s e-pawn and strengthen a future center, at the cost of king safety.",
  "e4 c5":
    "Black controls d4 from the side. Trading the c-pawn for White’s d-pawn can create a half-open c-file for a rook.",
  "e4 c5 Nf3":
    "White develops toward d4 and prepares to recapture there with a knight if Black exchanges pawns.",
  "e4 c5 Nf3 d6":
    "Black supports a future knight on f6 by taking e5 away from White’s pawn and opens the c8 bishop.",
  "e4 c5 Nf3 d6 d4":
    "White opens the center before Black finishes development and invites an exchange on d4.",
  "e4 c5 Nf3 d6 d4 cxd4":
    "Black trades a wing pawn for a central pawn. The newly half-open c-file can later support queenside play.",
  "e4 c5 Nf3 d6 d4 cxd4 Nxd4":
    "White restores material and centralizes the knight. Black can gain time by challenging that knight later.",
  "e4 c6":
    "Black prepares d5 with c6 so that a recapture on d5 can be made with a pawn.",
  "e4 c6 d4 d5":
    "Black challenges e4 with a supported pawn and keeps the c8 bishop’s diagonal available.",
  "e4 e6":
    "Black prepares a supported d5 break. The price is that the light-squared bishop must find a route around its pawn chain.",
  "e4 e6 d4 d5 e5":
    "White gains space and points the pawn chain toward the kingside. Black can undermine its base on d4 with c5.",
  "d4 d5":
    "Black occupies d5, controls e4 and opens a diagonal for the c8 bishop.",
  "d4 d5 c4":
    "White offers the c-pawn to draw Black’s d-pawn away from the center and increase control of e4.",
  "d4 d5 c4 e6":
    "Black supports d5 and prepares to develop the kingside. The c8 bishop will need a later release.",
  "d4 d5 c4 c6":
    "Black supports d5 with the c-pawn, leaving the light-squared bishop free to develop before e6.",
  "d4 d5 c4 dxc4":
    "Black exchanges central influence for a pawn. White can build a center and recover c4 with active development.",
  "d4 Nf6":
    "Black prevents an immediate uncontested e4 and keeps several pawn structures available.",
  "d4 Nf6 c4 g6":
    "Black prepares to put the bishop on g7, where it will influence the long diagonal toward d4.",
  "d4 Nf6 c4 e6 Nc3 Bb4":
    "The bishop pins the c3 knight to its king. Black contests e4 and threatens to alter White’s queenside structure.",
};
function coach(history) {
  if (!history.length)
    return "Occupy or influence the center, develop your minor pieces, and find a safe square for your king.";
  const line = history.map((m) => m.san).join(" "),
    m = history.at(-1),
    who = m.color === "w" ? "White" : "Black";
  if (teachingNotes[line]) return teachingNotes[line];
  if (m.flags.includes("k") || m.flags.includes("q"))
    return (
      who +
      " castles, moving the king away from the center and bringing a rook closer to the central files."
    );
  const names = {
      p: "pawn",
      n: "knight",
      b: "bishop",
      r: "rook",
      q: "queen",
      k: "king",
    },
    piece = names[m.piece],
    foe = m.color === "w" ? "b" : "w";
  const pos = new Chess();
  history.forEach((x) => pos.move(x.san));
  let targets = [];
  const [f, r] = [m.to.charCodeAt(0) - 97, Number(m.to[1]) - 1];
  for (let x = 0; x < 8; x++)
    for (let y = 0; y < 8; y++) {
      const sq = String.fromCharCode(97 + x) + (y + 1),
        victim = pos.get(sq);
      if (!victim || victim.color !== foe) continue;
      const dx = x - f,
        dy = y - r,
        ax = Math.abs(dx),
        ay = Math.abs(dy);
      let hits =
        m.piece === "p"
          ? ax === 1 && dy === (m.color === "w" ? 1 : -1)
          : m.piece === "n"
            ? ax * ay === 2
            : m.piece === "k"
              ? Math.max(ax, ay) === 1
              : (m.piece !== "b" && (dx === 0 || dy === 0)) ||
                (m.piece !== "r" && ax === ay);
      if (hits && "brq".includes(m.piece))
        for (let step = 1; step < Math.max(ax, ay); step++)
          if (
            pos.get(
              String.fromCharCode(97 + f + Math.sign(dx) * step) +
                (1 + r + Math.sign(dy) * step),
            )
          )
            hits = false;
      if (hits)
        targets.push({ name: names[victim.type], sq, type: victim.type });
    }
  const main =
    who +
    " " +
    (m.captured
      ? "captures the " + names[m.captured] + " on " + m.to
      : "moves the " + piece + " to " + m.to) +
    ". ";
  if (m.san.includes("#"))
    return main + "The king is in check and has no legal escape.";
  if (m.san.includes("+"))
    return (
      main +
      "The check forces an immediate response before the opponent can continue developing."
    );
  if (m.promotion)
    return main + "Promotion adds a " + names[m.promotion] + " to the attack.";
  if (targets.length) {
    targets.sort((a, b) => "kqrbnp".indexOf(a.type) - "kqrbnp".indexOf(b.type));
    return (
      main +
      "From " +
      m.to +
      " the " +
      piece +
      " attacks the " +
      targets[0].name +
      " on " +
      targets[0].sq +
      ". Check its defenders before exchanging."
    );
  }
  if (m.piece === "p") {
    const squares = [f - 1, f + 1]
      .filter((x) => x >= 0 && x < 8)
      .map(
        (x) => String.fromCharCode(97 + x) + (r + (m.color === "w" ? 2 : 0)),
      );
    return (
      main +
      "The pawn now controls " +
      squares.join(" and ") +
      ". These squares shape where the opponent’s pieces can develop."
    );
  }
  if ("nb".includes(m.piece) && m.from[1] === (m.color === "w" ? "1" : "8"))
    return (
      main +
      "Developing a minor piece frees its back-rank square and brings another piece into play."
    );
  if (m.piece === "r")
    return (
      main +
      "Look along the " +
      m.to[0] +
      "-file for an entry square or a pawn break that can open the rook’s path."
    );
  if (m.piece === "n")
    return (
      main +
      "Look for a pawn that can support the knight here and check whether an enemy pawn can drive it away."
    );
  if (m.piece === "b")
    return (
      main +
      "Trace the diagonals from " +
      m.to +
      " to find which pawn breaks would increase the bishop’s scope."
    );
  return (
    main +
    "Compare the lines opened on " +
    m.from +
    " with the squares this " +
    piece +
    " can reach from " +
    m.to +
    "."
  );
}
