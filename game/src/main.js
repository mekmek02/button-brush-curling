// Button & Brush — match flow: ends, hammer, turns, input and the AI skip.
import { HACK, STONES_PER_END, ENDS, MIN_SPEED, MAX_SPEED, TEAMS, clamp } from "./config.js";
import { makeStone, stepStone, collide, settleOuts, scoreEnd, anyMoving, speedOf } from "./physics.js";
import { planShot } from "./ai.js";
import { render } from "./render.js";
import { sfx, toggleMute } from "./audio.js";
import { setupShot } from "./shots.js";

const canvas = document.getElementById("rink");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);

const st = {
  end: 1, hammer: "you", score: { you: 0, cpu: 0 }, endScores: [],
  stones: [], trail: [], left: { you: STONES_PER_END, cpu: STONES_PER_END },
  turn: "cpu", order: [], turnIndex: 0, phase: "aim",
  aimAngle: 0, power: 303, spin: 0.55, chargeDir: 1,
  delivered: null, sweeping: false, cpuSweep: false, aiAt: 0, aiPlan: null,
  message: "", overlayTitle: "", overlayLines: [], overlayButton: "", frozen: false,
};
const keys = new Set();
let mouseDown = false, last = performance.now(), sweepSoundAt = 0;

function startEnd() {
  st.stones = []; st.trail = []; st.delivered = null;
  st.left = { you: STONES_PER_END, cpu: STONES_PER_END };
  const first = st.hammer === "you" ? "cpu" : "you"; // hammer throws last
  st.order = Array.from({ length: STONES_PER_END * 2 }, (_, i) => (i % 2 === 0 ? first : st.hammer));
  st.turnIndex = 0;
  beginTurn();
}
function beginTurn() {
  st.turn = st.order[st.turnIndex];
  st.phase = "aim"; st.power = 303; st.aimAngle = 0; st.sweeping = false; st.cpuSweep = false;
  if (st.turn === "cpu") {
    st.aiPlan = planShot(st.stones, st.left.cpu, st.hammer === "cpu");
    st.aimAngle = st.aiPlan.angle; st.power = st.aiPlan.power; st.spin = st.aiPlan.spin;
    st.aiAt = performance.now() + 1150;
    st.message = `Teal skip calls: ${st.aiPlan.call}…`;
  } else {
    st.message = st.hammer === "you" && st.left.you === 1
      ? "Hammer stone — last of the end is yours"
      : "Your stone: aim, set the weight, throw";
  }
}
function throwStone() {
  const s = makeStone(st.turn, HACK.x, HACK.y);
  s.vx = Math.cos(st.aimAngle) * st.power;
  s.vy = Math.sin(st.aimAngle) * st.power;
  s.spin = st.spin; s.moving = true;
  st.stones.push(s); st.delivered = s;
  st.left[st.turn]--;
  st.phase = "sliding"; st.sweeping = false;
  st.cpuSweep = st.turn === "cpu" && Math.random() < 0.65;
  st.message = st.turn === "you" ? "Away! Hold S / Space / mouse to SWEEP" : "Teal stone away…";
  sfx.release();
}
function finishDelivery() {
  settleOuts(st.stones, st.delivered);
  st.delivered = null; st.sweeping = false; st.cpuSweep = false;
  st.turnIndex++;
  if (st.turnIndex < st.order.length) { beginTurn(); return; }
  const result = scoreEnd(st.stones);
  const gained = { you: 0, cpu: 0 };
  if (result.team) { gained[result.team] = result.points; st.score[result.team] += result.points; }
  st.endScores.push(gained);
  const blank = !result.team;
  const nextHammer = blank ? st.hammer : (result.team === "you" ? "cpu" : "you");
  sfx.score(result.team === "you");
  if (st.end >= ENDS) {
    st.phase = "over";
    const won = st.score.you > st.score.cpu, tied = st.score.you === st.score.cpu;
    st.overlayTitle = tied ? "Honours even at the club" : won ? "Crimson wins the match!" : "Teal wins the match";
    st.overlayLines = [
      `Final score: YOU ${st.score.you} — ${st.score.cpu} CPU`,
      st.endScores.map((e, i) => `End ${i + 1}: ${e.you}–${e.cpu}`).join(" · "),
    ];
    st.overlayButton = "PLAY AGAIN ▸";
  } else {
    st.phase = "summary";
    st.overlayTitle = blank ? `End ${st.end} — blank end` : `End ${st.end} — ${TEAMS[result.team].club} scores ${result.points}`;
    st.overlayLines = [
      blank ? "No stone in the house. Hammer stays put." : `Closest stone takes the end.`,
      `Score: YOU ${st.score.you} — ${st.score.cpu} CPU · Hammer to ${TEAMS[nextHammer].name}`,
    ];
    st.overlayButton = "NEXT END ▸";
    st.pendingHammer = nextHammer;
  }
  st.message = "End complete";
}
function advance() {
  if (st.phase === "summary") { st.end++; st.hammer = st.pendingHammer; startEnd(); }
  else if (st.phase === "over") restart();
}
function restart() {
  st.end = 1; st.hammer = "you"; st.score = { you: 0, cpu: 0 }; st.endScores = [];
  startEnd();
}

function update(dt, now) {
  for (const p of st.trail) p.life -= dt * 0.16;
  st.trail = st.trail.filter((p) => p.life > 0.03).slice(-90);
  if (st.phase === "aim" && st.turn === "cpu" && now >= st.aiAt) throwStone();
  if (st.phase === "charging") {
    st.power += st.chargeDir * dt * 260;
    if (st.power >= MAX_SPEED) { st.power = MAX_SPEED; st.chargeDir = -1; }
    if (st.power <= MIN_SPEED) { st.power = MIN_SPEED; st.chargeDir = 1; }
  }
  if (keys.has("arrowleft")) st.aimAngle = clamp(st.aimAngle - dt * 0.16, -0.36, 0.36);
  if (keys.has("arrowright")) st.aimAngle = clamp(st.aimAngle + dt * 0.16, -0.36, 0.36);
  if (st.phase !== "sliding") return;
  st.sweeping = st.turn === "you" && st.delivered?.moving &&
    (keys.has("s") || keys.has(" ") || mouseDown);
  const sweepingNow = st.sweeping || (st.turn === "cpu" && st.cpuSweep && st.delivered?.moving);
  if (sweepingNow && st.delivered) {
    st.trail.push({ x: st.delivered.x, y: st.delivered.y, life: 1 });
    if (now > sweepSoundAt) { sfx.sweep(); sweepSoundAt = now + 140; }
  }
  const steps = 4, h = dt / steps;
  for (let i = 0; i < steps; i++) {
    for (const s of st.stones) if (!s.out && s.moving) stepStone(s, h, sweepingNow && s === st.delivered);
    for (let a = 0; a < st.stones.length; a++)
      for (let b = a + 1; b < st.stones.length; b++) {
        if (st.stones[a].out || st.stones[b].out) continue;
        const hit = collide(st.stones[a], st.stones[b]);
        if (hit > 26) sfx.granite(hit);
      }
    settleOuts(st.stones, null);
  }
  if (!anyMoving(st.stones)) finishDelivery();
}

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (!st.frozen) update(dt, now);
  render(ctx, st, now / 1000);
  requestAnimationFrame(frame);
}

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
}
canvas.addEventListener("mousemove", (e) => {
  if (st.phase !== "aim" && st.phase !== "charging") return;
  if (st.turn !== "you") return;
  const p = canvasPos(e);
  st.aimAngle = clamp(Math.atan2(p.y - HACK.y, Math.max(60, p.x - HACK.x)), -0.36, 0.36);
});
canvas.addEventListener("mousedown", (e) => {
  mouseDown = true;
  if (st.phase === "summary" || st.phase === "over") { advance(); return; }
  if (st.phase === "aim" && st.turn === "you") { st.phase = "charging"; st.power = MIN_SPEED; st.chargeDir = 1; }
});
window.addEventListener("mouseup", () => {
  if (mouseDown && st.phase === "charging") throwStone();
  mouseDown = false;
});
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if ([" ", "arrowleft", "arrowright", "arrowup", "arrowdown"].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  if (k === "q") st.spin = clamp(st.spin - 0.25, -1, 1);
  if (k === "e") st.spin = clamp(st.spin + 0.25, -1, 1);
  if (k === "m") toggleMute();
  if (k === "r" && !st.frozen) restart();
  if (k === "enter" && (st.phase === "summary" || st.phase === "over")) advance();
  if (k === " " && st.phase === "aim" && st.turn === "you") { st.phase = "charging"; st.power = MIN_SPEED; st.chargeDir = 1; }
});
window.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === " " && st.phase === "charging") throwStone();
});

if (params.has("shot")) setupShot(st, params.get("shot"));
else startEnd();
requestAnimationFrame(frame);
