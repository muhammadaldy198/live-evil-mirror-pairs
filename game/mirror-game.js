"use strict";
// LIVE / EVIL Mirror Pairs: two clues describe two words that are mirror
// images of each other. Type either side; the mirror flips it to its partner.
const $ = (id) => document.getElementById(id);
const state = {
  round: 0, score: 0, streak: 0, bestStreak: 0, lives: 3,
  correct: 0, timer: null, deadline: 0, locked: false, history: [], hints: 0,
};

function reverseWord(word) { return word.split("").reverse().join(""); }
const MIRROR_MOTTO = "every answer reads as another word backwards";
function timeFor(round) { return Math.max(12000, 26000 - round * 380); }
function chapterFor(round) {
  return CHAPTERS.find(([from, to]) => round >= from && round < to)[2];
}

function renderHud() {
  $("hud-round").textContent = Math.min(state.round + 1, MIRROR_PAIRS.length) + "/" + MIRROR_PAIRS.length;
  $("hud-score").textContent = state.score;
  $("hud-streak").textContent = state.streak;
  $("hud-lives").textContent = "♥".repeat(Math.max(0, state.lives)) || "—";
  const bar = $("progress");
  bar.innerHTML = "";
  MIRROR_PAIRS.forEach((_, i) => {
    const cell = document.createElement("i");
    if (i < state.history.length) cell.className = state.history[i] ? "done" : "missed";
    else if (i === state.round) cell.className = "now";
    bar.appendChild(cell);
  });
}

function blankTiles(word) {
  return word.split("").map(() => '<span class="blank">?</span>').join("");
}

function showRound() {
  state.locked = false;
  state.hints = 0;
  const [wordA, clueA, wordB, clueB] = MIRROR_PAIRS[state.round];
  $("chapter-label").textContent = chapterFor(state.round) + " · " + wordA.length + " letters each way";
  $("clue-a").textContent = clueA;
  $("clue-b").textContent = clueB;
  $("tiles").innerHTML = blankTiles(wordA);
  $("mirror-caption").textContent = "type either side — " + MIRROR_MOTTO;
  $("feedback").textContent = "";
  $("feedback").className = "feedback";
  $("answer").value = "";
  $("answer").focus();
  renderHud();
  const total = timeFor(state.round);
  state.deadline = Date.now() + total;
  clearInterval(state.timer);
  state.timer = setInterval(() => {
    const left = state.deadline - Date.now();
    const pct = Math.max(0, (left / total) * 100);
    $("timer-bar").style.width = pct + "%";
    $("timer-bar").className = pct < 30 ? "low" : "";
    if (left <= 0) settle(false, "Time! ");
  }, 100);
}

function settle(ok, prefix) {
  if (state.locked) return;
  state.locked = true;
  clearInterval(state.timer);
  const [wordA, , wordB] = MIRROR_PAIRS[state.round];
  state.history.push(ok);
  if (ok) {
    state.correct += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const speedBonus = Math.round(Math.max(0, state.deadline - Date.now()) / 200);
    const gained = 100 + wordA.length * 20 + speedBonus + (state.streak - 1) * 25;
    state.score += gained;
    $("feedback").textContent = prefix + wordA + " ⇄ " + wordB + " — +" + gained + " points";
    $("feedback").className = "feedback good";
  } else {
    state.streak = 0;
    state.lives -= 1;
    $("feedback").textContent = prefix + "It was " + wordA + " ⇄ " + wordB + ".";
    $("feedback").className = "feedback bad";
  }
  $("tiles").innerHTML = wordA.split("")
    .map((c) => '<span class="revealed">' + c + "</span>").join("");
  $("mirror-caption").textContent = "backwards: " + reverseWord(wordA);
  renderHud();
  setTimeout(() => {
    state.round += 1;
    if (state.lives <= 0 || state.round >= MIRROR_PAIRS.length) showFinal();
    else showRound();
  }, 1600);
}

function showFinal() {
  clearInterval(state.timer);
  $("play").classList.add("hidden");
  $("final").classList.remove("hidden");
  const won = state.correct >= 24;
  $("final-title").textContent = won
    ? "You read the world backwards — and it made sense."
    : "The mirror flipped you this time.";
  $("final-stats").innerHTML =
    "<div><b>" + state.score + "</b><span>SCORE</span></div>" +
    "<div><b>" + state.correct + "/" + MIRROR_PAIRS.length + "</b><span>MIRRORED</span></div>" +
    "<div><b>" + state.bestStreak + "</b><span>BEST STREAK</span></div>" +
    "<div><b>" + Math.max(0, state.lives) + "</b><span>LIVES LEFT</span></div>";
  $("final-flips").innerHTML = MIRROR_PAIRS
    .map(([a, , b], i) => state.history[i] ? a + " ⇄ <b>" + b + "</b>" : "")
    .filter(Boolean).join(" · ");
  renderHud();
}

function startGame() {
  Object.assign(state, {
    round: 0, score: 0, streak: 0, bestStreak: 0,
    lives: 3, correct: 0, history: [], locked: false, hints: 0,
  });
  $("howto").classList.add("hidden");
  $("final").classList.add("hidden");
  $("play").classList.remove("hidden");
  showRound();
}

$("start-btn").addEventListener("click", startGame);
$("again-btn").addEventListener("click", startGame);
$("answer-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.locked) return;
  const guess = $("answer").value.trim().toUpperCase();
  const [wordA, , wordB] = MIRROR_PAIRS[state.round];
  if (guess === wordA || guess === wordB) settle(true, "Mirrored! ");
  else {
    state.score = Math.max(0, state.score - 20);
    $("feedback").textContent = guess
      ? "“" + guess + "” is not one side of this mirror. −20, try again."
      : "Type one side of the mirror first.";
    $("feedback").className = "feedback bad";
    renderHud();
  }
});
$("hint-btn").addEventListener("click", () => {
  if (state.locked) return;
  const [wordA] = MIRROR_PAIRS[state.round];
  state.hints += 1;
  state.score = Math.max(0, state.score - 30);
  const shown = wordA.split("").map((c, i) =>
    i < state.hints || i >= wordA.length - state.hints
      ? '<span class="revealed">' + c + "</span>"
      : '<span class="blank">?</span>').join("");
  $("tiles").innerHTML = shown;
  $("feedback").textContent = "Mirror hint: the outer letters are revealed. −30";
  $("feedback").className = "feedback";
  renderHud();
  $("answer").focus();
});
document.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() === "h" && document.activeElement !== $("answer")) {
    $("hint-btn").click();
  }
});
renderHud();
