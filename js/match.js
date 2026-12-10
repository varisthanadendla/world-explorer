/* Match It! Tap an item on the left, then its partner on the right.
 * Kinds: flag ↔ country, country ↔ capital, country ↔ landmark, or a mix. */

const MATCH_BOARDS = 5;
const MATCH_COLORS = ["#3a86ff", "#ff006e", "#ff9f1c", "#2ec4b6", "#8338ec", "#38b000"];
const MATCH_TEXT = {
  flag:     { q: "🚩 Match each flag to its country!",          right: (c) => c.name },
  capital:  { q: "🏙️ Match each country to its capital city!",  right: (c) => c.capital },
  landmark: { q: "🏛️ Match each country to its famous place!",  right: (c) => c.landmark },
};

const match = {};

function startMatch() {
  match.idx = 0; match.score = 0;
  match.all = []; match.allResults = [];
  match.kind = save.matchKind || "flag";
  document.querySelectorAll("#matchKind button").forEach((b) => b.classList.toggle("on", b.dataset.kind === match.kind));
  $("matchRoundTotal").textContent = MATCH_BOARDS;
  show("match");
  newBoard();
}

function newBoard() {
  if (match.idx >= MATCH_BOARDS) {
    return endRound("match", match.score, match.all, match.allResults, MATCH_BOARDS * 3);
  }
  const size = save.level === "easy" ? 4 : 6;
  const used = new Set(match.all.map((c) => c.code));
  let fresh = pool().filter((c) => !used.has(c.code));
  if (fresh.length < size) fresh = pool();
  match.items = shuffle(fresh).slice(0, size);
  match.boardKind = match.kind === "mix" ? pick(["flag", "capital", "landmark"]) : match.kind;
  renderBoard();
}

function renderBoard() {
  const kind = match.boardKind;
  match.selected = null; match.pairs = []; match.mistakes = 0; match.missed = new Set();
  $("matchRound").textContent = match.idx + 1;
  $("matchScore").textContent = match.score;
  $("matchQuestion").textContent = MATCH_TEXT[kind].q;
  $("matchNext").classList.add("hidden");
  $("matchLines").innerHTML = "";

  const left = $("matchLeft"), right = $("matchRight");
  left.innerHTML = ""; right.innerHTML = "";
  match.items.forEach((c) => {
    const b = document.createElement("button");
    b.className = "match-item"; b.dataset.code = c.code; b.dataset.side = "left";
    if (kind === "flag") {
      b.classList.add("is-flag");
      b.innerHTML = '<img alt="flag">';
      setFlag(b.querySelector("img"), c);
    } else {
      b.textContent = c.name;
    }
    left.appendChild(b);
  });
  shuffle(match.items).forEach((c) => {
    const b = document.createElement("button");
    b.className = "match-item"; b.dataset.code = c.code; b.dataset.side = "right";
    b.textContent = MATCH_TEXT[kind].right(c);
    right.appendChild(b);
  });
}

$("matchBoard").addEventListener("click", (e) => {
  const item = e.target.closest(".match-item");
  if (!item || item.classList.contains("matched")) return;
  const sel = match.selected;

  if (!sel || sel.dataset.side === item.dataset.side) {        // first pick, or change of mind
    sel && sel.classList.remove("selected");
    match.selected = item; item.classList.add("selected");
    sfx.tap();
    return;
  }

  sel.classList.remove("selected");
  match.selected = null;
  const c = match.items.find((x) => x.code === sel.dataset.code);
  if (sel.dataset.code === item.dataset.code) {
    const color = MATCH_COLORS[match.pairs.length % MATCH_COLORS.length];
    [sel, item].forEach((el) => { el.classList.add("matched"); el.style.setProperty("--mc", color); });
    const [l, r] = sel.dataset.side === "left" ? [sel, item] : [item, sel];
    match.pairs.push({ l, r, color });
    drawLines();
    sfx.good();
    if (match.boardKind === "capital") speak(`${c.capital} is the capital of ${c.name}`);
    else speak(c.name);
    if (match.pairs.length === match.items.length) finishBoard();
  } else {
    match.mistakes++;
    match.missed.add(sel.dataset.code);
    sfx.bad();
    [sel, item].forEach((el) => { el.classList.add("nope"); setTimeout(() => el.classList.remove("nope"), 450); });
  }
});

function drawLines() {
  const box = $("matchBoard").getBoundingClientRect();
  const svg = $("matchLines");
  svg.setAttribute("width", box.width); svg.setAttribute("height", box.height);
  svg.innerHTML = match.pairs.map(({ l, r, color }) => {
    const a = l.getBoundingClientRect(), b = r.getBoundingClientRect();
    const x1 = a.right - box.left, y1 = a.top + a.height / 2 - box.top;
    const x2 = b.left - box.left,  y2 = b.top + b.height / 2 - box.top;
    const mid = (x1 + x2) / 2;
    return `<path d="M${x1},${y1} C${mid},${y1} ${mid},${y2} ${x2},${y2}" stroke="${color}" stroke-width="6" fill="none" stroke-linecap="round"/>
            <circle cx="${x1}" cy="${y1}" r="7" fill="${color}"/><circle cx="${x2}" cy="${y2}" r="7" fill="${color}"/>`;
  }).join("");
}
window.addEventListener("resize", () => { if ($("match").classList.contains("active") && match.pairs) drawLines(); });

function finishBoard() {
  const won = Math.max(1, 3 - match.mistakes);
  match.score += won;
  $("matchScore").textContent = match.score;
  match.items.forEach((c) => {
    match.all.push(c);
    match.allResults.push(!match.missed.has(c.code));
    if (!match.missed.has(c.code)) save.known[c.code] = true;
  });
  addStars(won);
  setTimeout(() => { sfx.win(); confetti(70); }, 300);
  $("matchQuestion").textContent = match.mistakes === 0 ? `🌟 Perfect! +${won} ⭐` : `🎉 All matched! +${won} ⭐`;
  $("matchNext").textContent = match.idx + 1 >= MATCH_BOARDS ? "See my stars 🏆" : "Next board ▶";
  $("matchNext").classList.remove("hidden");
}

$("matchNext").onclick = () => { match.idx++; newBoard(); };

document.querySelectorAll("#matchKind button").forEach((b) => {
  b.onclick = () => {
    match.kind = save.matchKind = b.dataset.kind; persist(); sfx.tap();
    document.querySelectorAll("#matchKind button").forEach((x) => x.classList.toggle("on", x === b));
    if (match.items) { match.boardKind = match.kind === "mix" ? pick(["flag", "capital", "landmark"]) : match.kind; renderBoard(); }
  };
});
