/* Flash Cards: one big card at a time. Tap to flip.
 * "I know it" takes the card out of the deck; "Practice again" sends it to the back. */

const flash = { deck: [], idx: 0, learned: 0, front: "flag" };

function startFlash() {
  buildContinentChips("flashChips", startFlash);
  flash.deck = shuffle(pool());
  flash.idx = 0;
  flash.learned = 0;
  flash.front = save.flashFront || "flag";
  document.querySelectorAll("#flashFront button").forEach((b) => b.classList.toggle("on", b.dataset.front === flash.front));
  show("flash");
  renderFlash();
}

function flashRow(icon, label, value) {
  return `<div class="flash-row"><span>${icon} ${label}</span><b>${value}</b></div>`;
}

function renderFlash() {
  const done = flash.deck.length === 0;
  $("flashDone").classList.toggle("hidden", !done);
  document.querySelectorAll("#flash .flash-stage, #flash .row-btns, #flash > .tip").forEach((el) => el.classList.toggle("hidden", done));
  $("flashLeft").textContent = flash.deck.length;
  $("flashKnown").textContent = flash.learned;
  const total = flash.deck.length + flash.learned;
  $("flashBar").style.width = total ? (flash.learned / total) * 100 + "%" : "0";
  if (done) { sfx.win(); confetti(120); return; }

  const c = flash.deck[flash.idx];
  const card = $("flashCard");
  // turn the card face-up again without showing the next card's answer mid-spin
  card.classList.add("no-anim");
  card.classList.remove("flipped");
  void card.offsetWidth;
  card.classList.remove("no-anim");
  card.style.setProperty("--card-color", CONTINENTS[c.continent].color);

  const badge = `<div class="flash-continent">${CONTINENTS[c.continent].emoji} ${c.continent}</div>`;
  const known = save.known[c.code] ? '<span class="known-badge" title="You know this one!">✅</span>' : "";
  const details = `
    ${flashRow("🏙️", "Capital", c.capital)}
    ${flashRow("🏛️", "Famous place", c.landmark)}
    ${flashRow("🗣️", "Language", c.language)}
    <p class="flash-fact">⭐ ${c.fact}</p>`;

  if (flash.front === "flag") {
    $("flashFrontFace").innerHTML = `${known}${badge}<div class="flash-flag"><img alt="flag"></div><div class="flash-ask">Which country is this? 🤔</div>`;
    $("flashBackFace").innerHTML = `<div class="flash-flag small"><img alt="flag"></div><div class="flash-name">${c.name}</div>${details}`;
    setFlag($("flashFrontFace").querySelector("img"), c);
    setFlag($("flashBackFace").querySelector("img"), c);
  } else {
    $("flashFrontFace").innerHTML = `${known}${badge}<div class="flash-name big">${c.name}</div><div class="flash-ask">Can you picture its flag and capital? 🤔</div>`;
    $("flashBackFace").innerHTML = `<div class="flash-flag small"><img alt="flag"></div><div class="flash-name">${c.name}</div>${details}`;
    setFlag($("flashBackFace").querySelector("img"), c);
  }
}

function flipFlash() {
  const card = $("flashCard");
  card.classList.toggle("flipped");
  sfx.tap();
  if (card.classList.contains("flipped")) {
    const c = flash.deck[flash.idx];
    speak(`${c.name}. The capital is ${c.capital}.`);
  }
}
function moveFlash(step) {
  if (!flash.deck.length) return;
  flash.idx = (flash.idx + step + flash.deck.length) % flash.deck.length;
  sfx.tap();
  renderFlash();
}

$("flashCard").onclick = flipFlash;
$("flashPrev").onclick = () => moveFlash(-1);
$("flashNext").onclick = () => moveFlash(1);
$("flashSpeak").onclick = () => { const c = flash.deck[flash.idx]; if (c) speak(`${c.name}. The capital is ${c.capital}. Famous place: ${c.landmark.replace(/\p{Extended_Pictographic}/gu, "")}.`); };
$("flashShuffle").onclick = () => { flash.deck = shuffle(flash.deck); flash.idx = 0; sfx.tap(); renderFlash(); };
$("flashRestart").onclick = startFlash;

$("flashKnow").onclick = () => {
  const c = flash.deck[flash.idx];
  if (!c) return;
  save.known[c.code] = true; persist(); refreshHeader();
  flash.deck.splice(flash.idx, 1);
  flash.learned++;
  if (flash.idx >= flash.deck.length) flash.idx = 0;
  sfx.good();
  renderFlash();
};
$("flashAgain").onclick = () => {
  const [c] = flash.deck.splice(flash.idx, 1);
  flash.deck.push(c);
  if (flash.idx >= flash.deck.length) flash.idx = 0;
  sfx.tap();
  renderFlash();
};

document.querySelectorAll("#flashFront button").forEach((b) => {
  b.onclick = () => {
    flash.front = save.flashFront = b.dataset.front; persist(); sfx.tap();
    document.querySelectorAll("#flashFront button").forEach((x) => x.classList.toggle("on", x === b));
    renderFlash();
  };
});

// swipe left / right on phones and tablets
let touchX = null;
$("flashCard").addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
$("flashCard").addEventListener("touchend", (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  touchX = null;
  if (Math.abs(dx) > 50) { e.preventDefault(); moveFlash(dx < 0 ? 1 : -1); }
});

// keyboard: arrows move, space flips
document.addEventListener("keydown", (e) => {
  if (!$("flash").classList.contains("active")) return;
  if (e.key === "ArrowRight") moveFlash(1);
  else if (e.key === "ArrowLeft") moveFlash(-1);
  else if (e.key === " ") { e.preventDefault(); flipFlash(); }
});
