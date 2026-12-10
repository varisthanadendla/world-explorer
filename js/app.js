/* World Explorers – kids' geography game
 * Modes: Clue Detective (quiz with clues), Flag Letters (fill the gaps), Flag Book (learn). */

const ROUND_SIZE = 10;
const SAVE_KEY = "worldExplorers.v1";
const $ = (id) => document.getElementById(id);

// ---------------- saved progress ----------------
const save = Object.assign(
  { stars: 0, known: {}, continent: "All", level: "easy", sound: true, letKind: "country" },
  JSON.parse(localStorage.getItem(SAVE_KEY) || "{}")
);
const persist = () => localStorage.setItem(SAVE_KEY, JSON.stringify(save));

// ---------------- helpers ----------------
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const pool = () => save.continent === "All" ? COUNTRIES : COUNTRIES.filter((c) => c.continent === save.continent);
const emojiFlag = (code) => code.toUpperCase().replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));

function setFlag(img, country) {
  img.alt = `Flag of ${country.name}`;
  img.onerror = () => {               // offline fallback: emoji flag
    const span = document.createElement("span");
    span.className = "flag-emoji"; span.textContent = emojiFlag(country.code);
    img.replaceWith(span);
  };
  img.src = country.flag;
}

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.85; u.pitch = 1.1;
  speechSynthesis.speak(u);
}

// ---------------- sound effects (no files needed) ----------------
let audioCtx;
function beep(notes) {
  if (!save.sound) return;
  audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
  let t = audioCtx.currentTime;
  notes.forEach(([freq, dur, type = "sine"]) => {
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + dur);
    t += dur * 0.8;
  });
}
const sfx = {
  good:  () => beep([[523, .12], [659, .12], [784, .22]]),
  bad:   () => beep([[220, .18, "triangle"], [180, .25, "triangle"]]),
  tap:   () => beep([[880, .05]]),
  win:   () => beep([[523, .12], [659, .12], [784, .12], [1047, .35]]),
};

function confetti(n = 60) {
  const box = $("confetti");
  const colors = ["#ffd23f", "#ff4d6d", "#3a86ff", "#8338ec", "#2ec4b6", "#38b000", "#ff9f1c"];
  for (let i = 0; i < n; i++) {
    const b = document.createElement("div");
    b.className = "bit";
    b.style.left = Math.random() * 100 + "vw";
    b.style.background = pick(colors);
    b.style.animationDuration = 1.5 + Math.random() * 1.8 + "s";
    b.style.animationDelay = Math.random() * 0.4 + "s";
    box.appendChild(b);
    setTimeout(() => b.remove(), 4000);
  }
}

function addStars(n, country) {
  save.stars += n;
  if (country) save.known[country.code] = true;
  persist(); refreshHeader();
}

function refreshHeader() {
  $("starTotal").textContent = save.stars;
  const known = Object.keys(save.known).length;
  $("learnedCount").textContent = known;
  $("totalCount").textContent = COUNTRIES.length;
  $("learnedBar").style.width = (known / COUNTRIES.length) * 100 + "%";
  $("soundBtn").textContent = save.sound ? "🔊" : "🔇";
}

// ---------------- navigation ----------------
let currentGame = null;
function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
  $("reveal").classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (id === "home") refreshHeader();
  const tab = id === "results" ? currentGame : id;
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  document.querySelector("#tabs button.on")?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
}
document.addEventListener("click", (e) => {
  const go = e.target.closest("[data-go]");
  if (go) show(go.dataset.go);
  const start = e.target.closest("[data-start]");
  if (start) startGame(start.dataset.start);
  const tab = e.target.closest("[data-tab]");
  if (tab) tab.dataset.tab === "home" ? show("home") : startGame(tab.dataset.tab);
});
$("soundBtn").onclick = () => { save.sound = !save.sound; persist(); refreshHeader(); };

function startGame(mode) {
  currentGame = mode;
  if (mode === "clue") startClue();
  if (mode === "letters") startLetters();
  if (mode === "book") openBook();
  if (mode === "flash") startFlash();
  if (mode === "match") startMatch();
}
$("playAgainBtn").onclick = () => startGame(currentGame);

// ---------------- home: continent + level chips ----------------
function buildContinentChips(containerId, onPick) {
  const box = $(containerId);
  box.innerHTML = "";
  const all = [["All", { emoji: "🌍", color: "#8338ec" }], ...Object.entries(CONTINENTS)];
  all.forEach(([name, info]) => {
    const b = document.createElement("button");
    b.className = "chip" + (save.continent === name ? " on" : "");
    b.style.setProperty("--chip-color", info.color);
    b.textContent = `${info.emoji} ${name === "All" ? "Whole World" : name}`;
    b.onclick = () => {
      save.continent = name; persist(); sfx.tap();
      box.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === b));
      onPick && onPick();
    };
    box.appendChild(b);
  });
}
function buildLevelChips() {
  document.querySelectorAll("#levelChips .chip").forEach((b) => {
    b.classList.toggle("on", b.dataset.level === save.level);
    b.style.setProperty("--chip-color", b.dataset.level === "easy" ? "#38b000" : "#ff4d6d");
    b.onclick = () => { save.level = b.dataset.level; persist(); sfx.tap(); buildLevelChips(); };
  });
}

function makeDots(boxId, results, idx, total = ROUND_SIZE) {
  const box = $(boxId); box.innerHTML = "";
  for (let i = 0; i < total; i++) {
    const d = document.createElement("div");
    d.className = "dot" + (results[i] === true ? " good" : results[i] === false ? " bad" : i === idx ? " now" : "");
    box.appendChild(d);
  }
}

// ---------------- answer pop-up ----------------
let onRevealNext = null;
function reveal(country, correct, starsWon) {
  $("revealHead").textContent = correct ? `🎉 Correct! +${starsWon} ⭐` : "🤗 Good try! Here's the answer:";
  $("revealHead").classList.toggle("oops", !correct);
  const frame = $("revealFlag").parentElement;
  frame.innerHTML = '<img id="revealFlag" alt="flag">';
  setFlag($("revealFlag"), country);
  $("revealName").textContent = country.name;
  $("revealCapital").textContent = country.capital;
  $("revealContinent").textContent = `${CONTINENTS[country.continent].emoji} ${country.continent}`;
  $("revealLanguage").textContent = country.language;
  $("revealLandmark").textContent = country.landmark;
  $("revealFact").textContent = "⭐ " + country.fact;
  $("revealSpeak").onclick = () => speak(`${country.name}. The capital is ${country.capital}.`);
  $("reveal").classList.remove("hidden");
  if (correct) confetti(40);
  $("revealNext").focus();
}
$("revealNext").onclick = () => { $("reveal").classList.add("hidden"); onRevealNext && onRevealNext(); };

function endRound(title, roundStars, round, results, max = ROUND_SIZE * 3) {
  const pct = roundStars / max;
  $("resEmoji").textContent = pct > 0.75 ? "🏆" : pct > 0.45 ? "🥳" : "🌱";
  $("resTitle").textContent = pct > 0.75 ? "Super Explorer!" : pct > 0.45 ? "Great job!" : "Nice try! Keep exploring!";
  $("resStars").textContent = roundStars;
  $("resFlags").innerHTML = "";
  round.forEach((c, i) => {
    const img = document.createElement("img");
    img.src = c.flag; img.title = c.name; img.alt = c.name;
    if (!results[i]) img.className = "miss";
    $("resFlags").appendChild(img);
  });
  show("results");
  sfx.win(); confetti(120);
}

// =====================================================================
// GAME 1: CLUE DETECTIVE
// =====================================================================
const clue = {};

function startClue() {
  clue.round = shuffle(pool()).slice(0, ROUND_SIZE);
  clue.idx = 0; clue.score = 0; clue.results = [];
  $("clueRoundTotal").textContent = clue.round.length;
  show("clue");
  nextClue();
}

function buildClues(c, kind) {
  const first = (s) => s.replace(/^the /i, "")[0].toUpperCase();
  const letters = (s) => s.replace(/[^\p{L}]/gu, "").length;
  if (kind === "country") {
    return [
      { ic: "🌍", label: "I am in", val: c.continent },
      { ic: "⭐", label: "Fun fact", val: c.fact },
      { ic: "🗣️", label: "Many people here speak", val: c.language },
      { ic: "🏙️", label: "My capital city is", val: c.capital },
      { ic: "🔤", label: "My name starts with", val: `${first(c.name)} and has ${letters(c.name)} letters` },
    ];
  }
  return [
    { ic: "🌍", label: "This country is in", val: c.continent },
    { ic: "⭐", label: "Fun fact about the country", val: c.fact },
    { ic: "🔤", label: "The capital starts with", val: first(c.capital) },
    { ic: "📏", label: "The capital's name has", val: `${letters(c.capital)} letters` },
  ];
}

function nextClue() {
  if (clue.idx >= clue.round.length) return endRound("clue", clue.score, clue.round, clue.results);
  const c = clue.round[clue.idx];
  clue.kind = Math.random() < 0.6 ? "country" : "capital";
  clue.list = buildClues(c, clue.kind);
  clue.shown = save.level === "easy" ? 2 : 1;
  clue.wrong = 0;
  clue.done = false;

  $("clueRound").textContent = clue.idx + 1;
  $("clueScore").textContent = clue.score;
  makeDots("clueDots", clue.results, clue.idx);

  // question + flag (flag only shown for capital questions)
  const flagWrap = $("clueFlagWrap");
  flagWrap.innerHTML = '<img id="clueFlag" alt="flag">';
  if (clue.kind === "country") {
    $("clueQuestion").textContent = "🕵️ Which country am I?";
    flagWrap.classList.add("hidden");
  } else {
    $("clueQuestion").textContent = `🏙️ What is the capital of ${c.name}?`;
    setFlag($("clueFlag"), c);
    flagWrap.classList.remove("hidden");
  }

  // answer choices: tricky level uses neighbours from the same continent
  const field = clue.kind === "country" ? "name" : "capital";
  let others = COUNTRIES.filter((o) => o.code !== c.code && o[field] !== c[field]);
  if (save.level === "hard") {
    const near = others.filter((o) => o.continent === c.continent);
    if (near.length >= 3) others = near;
  }
  const options = shuffle([c, ...shuffle(others).slice(0, 3)]);
  const box = $("clueChoices"); box.innerHTML = "";
  options.forEach((o) => {
    const b = document.createElement("button");
    b.className = "choice"; b.textContent = o[field];
    b.onclick = () => answerClue(b, o.code === c.code);
    box.appendChild(b);
  });
  renderClues();
}

function renderClues() {
  const colors = ["#fff4d6", "#e3f2ff", "#ffe3ec", "#e4f9f5", "#efe6ff"];
  $("clueList").innerHTML = clue.list.slice(0, clue.shown).map((cl, i) =>
    `<li class="clue" style="--clue-bg:${colors[i % colors.length]}"><span class="ic">${cl.ic}</span><span><small>${cl.label}</small>${cl.val}</span></li>`
  ).join("");
  const left = clue.list.length - clue.shown;
  $("moreClueBtn").disabled = left <= 0 || clue.done;
  $("moreClueBtn").textContent = left > 0 ? `💡 Give me another clue (${left} left)` : "💡 No more clues";
}

$("moreClueBtn").onclick = () => {
  if (clue.shown < clue.list.length) { clue.shown++; sfx.tap(); renderClues(); }
};

function answerClue(btn, correct) {
  if (clue.done || btn.classList.contains("wrong")) return;
  const c = clue.round[clue.idx];
  if (correct) {
    clue.done = true;
    btn.classList.add("right"); sfx.good();
    const base = save.level === "easy" ? 2 : 1;
    const won = Math.max(1, 3 - Math.max(0, clue.shown - base) - clue.wrong);
    clue.score += won; clue.results[clue.idx] = true;
    addStars(won, c);
    setTimeout(() => reveal(c, true, won), 600);
  } else {
    btn.classList.add("wrong"); sfx.bad();
    clue.wrong++;
    if (clue.shown < clue.list.length) { clue.shown++; renderClues(); }   // free extra clue
    if (clue.wrong >= 2) {
      clue.done = true; clue.results[clue.idx] = false;
      [...$("clueChoices").children].forEach((b) => {
        if (b.textContent === (clue.kind === "country" ? c.name : c.capital)) b.classList.add("right");
      });
      setTimeout(() => reveal(c, false, 0), 900);
    }
  }
  onRevealNext = () => { clue.idx++; nextClue(); };
}

// =====================================================================
// GAME 2: FLAG LETTERS (fill the missing letters)
// =====================================================================
const let_ = {};
const isGuessable = (ch) => /[A-Za-z]/.test(ch);

document.querySelectorAll("#letKind button").forEach((b) => {
  b.onclick = () => {
    save.letKind = b.dataset.kind; persist(); sfx.tap();
    document.querySelectorAll("#letKind button").forEach((x) => x.classList.toggle("on", x === b));
    if (let_.round) renderLetter();     // redo current flag with the new kind
  };
});

function startLetters() {
  let_.round = shuffle(pool()).slice(0, ROUND_SIZE);
  let_.idx = 0; let_.score = 0; let_.results = [];
  $("letRoundTotal").textContent = let_.round.length;
  document.querySelectorAll("#letKind button").forEach((x) => x.classList.toggle("on", x.dataset.kind === save.letKind));
  show("letters");
  renderLetter();
}

function renderLetter() {
  if (let_.idx >= let_.round.length) return endRound("letters", let_.score, let_.round, let_.results);
  const c = let_.round[let_.idx];
  const word = save.letKind === "capital" ? c.capital : c.name;
  let_.word = word; let_.mistakes = 0; let_.hints = 0; let_.done = false;

  $("letRound").textContent = let_.idx + 1;
  $("letScore").textContent = let_.score;
  makeDots("letDots", let_.results, let_.idx);
  const frame = $("letFlag").parentElement;
  frame.innerHTML = '<img id="letFlag" alt="flag">';
  setFlag($("letFlag"), c);
  $("letQuestion").textContent = save.letKind === "capital"
    ? `🏙️ What is the capital of ${c.name}?`
    : "🏳️ Which country has this flag?";

  // choose which letters to hide
  const letterIdx = [...word].map((ch, i) => (isGuessable(ch) ? i : -1)).filter((i) => i >= 0);
  const ratio = save.level === "easy" ? 0.35 : 0.6;
  let count = Math.max(1, Math.round(letterIdx.length * ratio));
  if (save.level === "easy") count = Math.min(count, 6);
  const blanks = new Set(shuffle(letterIdx).slice(0, count));
  let_.blanks = [...blanks].sort((a, b) => a - b);    // fill left to right
  let_.pos = 0;

  // draw the word, grouped by words so it wraps nicely
  const wordBox = $("letWord"); wordBox.innerHTML = "";
  const longest = Math.max(...word.split(" ").map((w) => w.length));
  wordBox.style.setProperty("--slot", `clamp(30px, calc((min(100vw, 720px) - 90px) / ${longest} - 5px), 46px)`);
  let group = null;
  let_.slots = {};
  [...word].forEach((ch, i) => {
    if (ch === " ") { group = null; return; }
    if (!group) { group = document.createElement("div"); group.className = "word-group"; wordBox.appendChild(group); }
    const s = document.createElement("div");
    if (blanks.has(i)) { s.className = "slot blank"; let_.slots[i] = s; }
    else if (/\p{L}/u.test(ch)) { s.className = "slot given"; s.textContent = ch; }
    else { s.className = "slot punct"; s.textContent = ch; }
    group.appendChild(s);
  });

  // letter tiles: missing letters + a few decoys
  const need = let_.blanks.map((i) => word[i].toUpperCase());
  const decoyCount = save.level === "easy" ? 2 : 4;
  const abc = "ABCDEFGHIJKLMNOPRSTUVWY";
  const decoys = shuffle([...abc].filter((ch) => !need.includes(ch))).slice(0, decoyCount);
  const tileColors = ["#3a86ff", "#ff006e", "#ff9f1c", "#2ec4b6", "#8338ec", "#38b000", "#ff4d6d"];
  const tilesBox = $("letTiles"); tilesBox.innerHTML = "";
  shuffle([...need, ...decoys]).forEach((ch, i) => {
    const t = document.createElement("button");
    t.className = "tile"; t.textContent = ch;
    t.style.background = tileColors[i % tileColors.length];
    t.onclick = () => tryLetter(ch, t);
    tilesBox.appendChild(t);
  });
  $("letHintBtn").disabled = false;
  markActive();
}

function markActive() {
  Object.values(let_.slots).forEach((s) => s.classList.remove("active"));
  const i = let_.blanks[let_.pos];
  if (i !== undefined) let_.slots[i].classList.add("active");
}

function tryLetter(ch, tile) {
  if (let_.done) return;
  const i = let_.blanks[let_.pos];
  const expected = let_.word[i].toUpperCase();
  if (!tile) tile = [...$("letTiles").children].find((t) => !t.classList.contains("used") && t.textContent === ch);
  if (!tile) return;
  if (ch === expected) {
    sfx.tap();
    const s = let_.slots[i];
    s.textContent = let_.word[i]; s.classList.remove("blank", "active"); s.classList.add("filled");
    tile.classList.add("used");
    let_.pos++;
    if (let_.pos >= let_.blanks.length) return finishLetter();
    markActive();
  } else {
    sfx.bad(); let_.mistakes++;
    tile.classList.add("nope"); setTimeout(() => tile.classList.remove("nope"), 400);
    const s = let_.slots[i];
    s.classList.add("wrong"); setTimeout(() => s.classList.remove("wrong"), 400);
  }
}

$("letHintBtn").onclick = () => {
  if (let_.done) return;
  const i = let_.blanks[let_.pos];
  const ch = let_.word[i].toUpperCase();
  let_.hints++;
  tryLetter(ch);
};
$("letSpeakBtn").onclick = () => {
  const c = let_.round[let_.idx];
  speak(save.letKind === "capital" ? `The capital of ${c.name}` : "Which country has this flag?");
};

document.addEventListener("keydown", (e) => {
  if (!$("letters").classList.contains("active") || !$("reveal").classList.contains("hidden")) return;
  if (/^[a-z]$/i.test(e.key)) tryLetter(e.key.toUpperCase());
});

function finishLetter() {
  let_.done = true;
  const c = let_.round[let_.idx];
  const won = Math.max(1, 3 - let_.mistakes - let_.hints);
  let_.score += won;
  let_.results[let_.idx] = let_.mistakes === 0 && let_.hints === 0;
  addStars(won, c);
  sfx.good();
  speak(let_.word);
  onRevealNext = () => { let_.idx++; renderLetter(); };
  setTimeout(() => reveal(c, true, won), 700);
}

// =====================================================================
// FLAG BOOK
// =====================================================================
function openBook() {
  buildContinentChips("bookChips", renderBook);
  $("bookSearch").value = "";
  show("book");
  renderBook();
}
$("bookSearch").oninput = renderBook;

function renderBook() {
  const q = $("bookSearch").value.trim().toLowerCase();
  const list = pool()
    .filter((c) => !q || c.name.toLowerCase().includes(q) || c.capital.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));
  const grid = $("bookGrid"); grid.innerHTML = "";
  list.forEach((c) => {
    const card = document.createElement("button");
    card.className = "flip";
    card.innerHTML = `
      <div class="flip-inner">
        <div class="face front">
          ${save.known[c.code] ? '<span class="known-badge" title="You know this one!">✅</span>' : ""}
          <img loading="lazy" alt="Flag of ${c.name}">
          <div class="nm">${c.name}</div>
        </div>
        <div class="face back" style="--back-bg:${CONTINENTS[c.continent].color}">
          <b>${c.name}</b>
          <div>🏙️ Capital: <b>${c.capital}</b></div>
          <div>🗣️ ${c.language}</div>
          <div>${c.fact}</div>
        </div>
      </div>`;
    setFlag(card.querySelector("img"), c);
    card.onclick = () => {
      card.classList.toggle("flipped"); sfx.tap();
      if (card.classList.contains("flipped")) speak(`${c.name}. Capital: ${c.capital}.`);
    };
    grid.appendChild(card);
  });
  if (!list.length) grid.innerHTML = '<p class="tip">No country found. Try another word! 🔍</p>';
}

// ---------------- boot ----------------
buildContinentChips("continentChips");
buildLevelChips();
refreshHeader();
