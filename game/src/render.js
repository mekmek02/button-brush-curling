// Top-down rink rendering: pebbled ice, the house, stones, brush and scoreboard.
import { W, H, SHEET, HOUSE, HACK, HOG_X, STONE_R, ENDS, STONES_PER_END, TEAMS, clamp } from "./config.js";
import { predictPath, scoreEnd } from "./physics.js";

// Deterministic pebble speckle so the ice looks the same every frame.
const pebbles = [];
{ let seed = 20261228; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 900; i++) pebbles.push({ x: SHEET.x + rnd() * SHEET.w, y: SHEET.y + rnd() * SHEET.h, r: 0.8 + rnd() * 1.8, a: 0.05 + rnd() * 0.12 }); }

function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function ring(c, r, fill) { c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r, 0, 6.284); c.fillStyle = fill; c.fill(); }

export function drawSheet(c) {
  const g = c.createLinearGradient(0, SHEET.y, 0, SHEET.y + SHEET.h);
  g.addColorStop(0, "#eaf6fd"); g.addColorStop(0.5, "#d8edfa"); g.addColorStop(1, "#c4e2f4");
  roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); c.fillStyle = g; c.fill();
  c.save(); roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18); c.clip();
  for (const p of pebbles) { c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.284); c.fillStyle = `rgba(255,255,255,${p.a + 0.25})`; c.fill(); }
  // House rings, painted like a club sheet.
  ring(c, HOUSE.r12, "#2b6cb0"); ring(c, HOUSE.r8, "#f4fbff"); ring(c, HOUSE.r4, "#c62f3b"); ring(c, HOUSE.button, "#f4fbff");
  c.strokeStyle = "rgba(20,60,90,.35)"; c.lineWidth = 2;
  for (const r of [HOUSE.r12, HOUSE.r8, HOUSE.r4]) { c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r, 0, 6.284); c.stroke(); }
  // Lines: centre, tee, hog and back.
  c.strokeStyle = "rgba(30,80,120,.45)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(SHEET.x + 14, HOUSE.y); c.lineTo(SHEET.x + SHEET.w - 14, HOUSE.y); c.stroke();
  c.beginPath(); c.moveTo(HOUSE.x, SHEET.y + 12); c.lineTo(HOUSE.x, SHEET.y + SHEET.h - 12); c.stroke();
  c.strokeStyle = "rgba(198,47,59,.75)"; c.lineWidth = 5;
  c.beginPath(); c.moveTo(HOG_X, SHEET.y + 10); c.lineTo(HOG_X, SHEET.y + SHEET.h - 10); c.stroke();
  c.strokeStyle = "rgba(30,80,120,.6)"; c.lineWidth = 4;
  c.beginPath(); c.moveTo(HOUSE.x + HOUSE.r12 + 34, SHEET.y + 10); c.lineTo(HOUSE.x + HOUSE.r12 + 34, SHEET.y + SHEET.h - 10); c.stroke();
  // Hack footholds.
  c.fillStyle = "#31556e";
  roundRect(c, HACK.x - 34, HACK.y - 30, 16, 22, 4); c.fill();
  roundRect(c, HACK.x - 34, HACK.y + 8, 16, 22, 4); c.fill();
  c.fillStyle = "rgba(20,60,90,.55)"; c.font = "600 15px Georgia, serif"; c.textAlign = "center";
  c.fillText("HOG LINE", HOG_X, SHEET.y + SHEET.h - 16);
  c.fillText("THE HOUSE", HOUSE.x, SHEET.y + 30);
  c.restore();
  roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 18);
  c.strokeStyle = "#7fb2d4"; c.lineWidth = 3; c.stroke();
}

// The glossy swept path the brush leaves behind.
export function drawBrushTrail(c, trail) {
  if (trail.length < 2) return;
  c.save(); c.lineCap = "round"; c.lineJoin = "round";
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i];
    c.strokeStyle = `rgba(255,255,255,${0.10 + 0.5 * b.life})`;
    c.lineWidth = 30 * b.life + 6;
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    c.strokeStyle = `rgba(140,200,240,${0.35 * b.life})`; c.lineWidth = 3;
    c.beginPath(); c.moveTo(a.x, a.y - 9); c.lineTo(b.x, b.y - 9); c.stroke();
    c.beginPath(); c.moveTo(a.x, a.y + 9); c.lineTo(b.x, b.y + 9); c.stroke();
  }
  c.restore();
}

export function drawStone(c, s, shotStone) {
  const t = TEAMS[s.team];
  c.save(); c.translate(s.x, s.y);
  c.beginPath(); c.ellipse(3, 6, STONE_R, STONE_R * 0.82, 0, 0, 6.284);
  c.fillStyle = "rgba(15,45,70,.28)"; c.fill();
  const g = c.createRadialGradient(-6, -7, 3, 0, 0, STONE_R);
  g.addColorStop(0, "#8d99a6"); g.addColorStop(0.65, "#5d6a76"); g.addColorStop(1, "#39434d");
  c.beginPath(); c.arc(0, 0, STONE_R, 0, 6.284); c.fillStyle = g; c.fill();
  c.strokeStyle = "rgba(20,30,40,.5)"; c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.arc(0, 0, STONE_R * 0.62, 0, 6.284); c.fillStyle = t.main; c.fill();
  c.strokeStyle = t.dark; c.lineWidth = 2; c.stroke();
  // Handle, turned by the stone's rotation so the curl reads on screen.
  c.rotate(s.rot);
  c.strokeStyle = t.light; c.lineWidth = 5; c.lineCap = "round";
  c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(0, -9, 9, 0); c.stroke();
  c.beginPath(); c.arc(0, 0, 3.4, 0, 6.284); c.fillStyle = "#f4fbff"; c.fill();
  c.restore();
  if (shotStone) {
    c.save(); c.strokeStyle = "#f6c453"; c.lineWidth = 3; c.setLineDash([6, 5]);
    c.beginPath(); c.arc(s.x, s.y, STONE_R + 7, 0, 6.284); c.stroke(); c.restore();
  }
}

// Broom sweeping in front of a moving stone, with spray.
export function drawBrush(c, s, time, hard) {
  const sp = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / sp, uy = s.vy / sp;
  const bx = s.x + ux * (STONE_R + 16), by = s.y + uy * (STONE_R + 16) + Math.sin(time * 26) * 13;
  c.save(); c.translate(bx, by); c.rotate(Math.atan2(uy, ux));
  c.strokeStyle = "#8a5a2b"; c.lineWidth = 5; c.lineCap = "round";
  c.beginPath(); c.moveTo(0, 0); c.lineTo(46, -34); c.stroke();
  roundRect(c, -7, -24, 14, 48, 5); c.fillStyle = hard ? "#f6c453" : "#e8b64c"; c.fill();
  c.strokeStyle = "#9a741f"; c.lineWidth = 2; c.stroke();
  c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 2;
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(-7, i * 6); c.lineTo(-15 - Math.random() * 5, i * 7); c.stroke(); }
  c.restore();
}

function hammerMark(c, x, y, color) {
  c.save(); c.translate(x, y); c.rotate(-0.6); c.fillStyle = color;
  roundRect(c, -3, -2, 6, 24, 3); c.fill();
  roundRect(c, -13, -13, 26, 11, 3); c.fill(); c.restore();
}

export function drawHud(c, st) {
  c.fillStyle = "#0e2a42"; c.fillRect(0, 0, W, 104);
  c.fillStyle = "#f6c453"; c.fillRect(0, 104, W, 4);
  c.textAlign = "left"; c.fillStyle = "#f4fbff";
  c.font = "700 30px Georgia, serif"; c.fillText("Button & Brush", 34, 44);
  c.font = "15px Georgia, serif"; c.fillStyle = "#a9cbe2";
  c.fillText("CURLING CLUB · Crimson (you) vs Teal (CPU)", 36, 70);
  // End, hammer and score: always on screen.
  const box = (x, w, label, value, accent) => {
    roundRect(c, x, 16, w, 74, 10); c.fillStyle = "#163a58"; c.fill();
    c.strokeStyle = accent || "#2c5a80"; c.lineWidth = 2; c.stroke();
    c.textAlign = "center"; c.fillStyle = "#a9cbe2"; c.font = "700 13px Georgia, serif";
    c.fillText(label, x + w / 2, 38);
    c.fillStyle = "#ffffff"; c.font = "700 30px Georgia, serif";
    c.fillText(value, x + w / 2, 74);
  };
  box(430, 130, "END", `${Math.min(st.end, ENDS)} / ${ENDS}`);
  box(574, 190, "HAMMER (LAST STONE)", TEAMS[st.hammer].name, "#f6c453");
  hammerMark(c, 600, 62, "#f6c453");
  box(778, 250, "SCORE", `${TEAMS.you.name} ${st.score.you} — ${st.score.cpu} ${TEAMS.cpu.name}`);
  // Stones remaining this end, as little handles.
  c.textAlign = "left"; c.fillStyle = "#a9cbe2"; c.font = "700 13px Georgia, serif";
  c.fillText("STONES LEFT", 1052, 38);
  for (const [team, y] of [["you", 56], ["cpu", 82]]) {
    c.fillStyle = TEAMS[team].light; c.font = "700 14px Georgia, serif";
    c.fillText(TEAMS[team].name, 1052, y + 5);
    for (let i = 0; i < STONES_PER_END; i++) {
      c.beginPath(); c.arc(1106 + i * 24, y, 9, 0, 6.284);
      c.fillStyle = i < st.left[team] ? TEAMS[team].main : "rgba(255,255,255,.16)"; c.fill();
      c.strokeStyle = "rgba(255,255,255,.5)"; c.lineWidth = 1; c.stroke();
    }
  }
  // Per-end score strip.
  c.fillStyle = "#a9cbe2"; c.font = "14px Georgia, serif"; c.textAlign = "left";
  const strip = st.endScores.map((e, i) => `E${i + 1} ${e.you}–${e.cpu}`).join("   ");
  if (strip) c.fillText(strip, 36, 94);
}

export function drawAim(c, st) {
  const pts = predictPath(HACK.x, HACK.y, st.aimAngle, st.power, st.spin);
  c.save();
  pts.forEach((p, i) => {
    c.beginPath(); c.arc(p.x, p.y, p.rest ? 10 : 4, 0, 6.284);
    c.fillStyle = p.rest ? "rgba(246,196,83,.9)" : `rgba(20,90,140,${0.75 - i * 0.012})`; c.fill();
    if (p.rest) { c.strokeStyle = "#8a5a00"; c.lineWidth = 2; c.stroke(); }
  });
  c.restore();
  // Power and spin meters along the bottom.
  const x = 360, y = 664, w = 560;
  roundRect(c, x, y, w, 20, 10); c.fillStyle = "rgba(10,35,55,.85)"; c.fill();
  const frac = clamp((st.power - 150) / (445 - 150), 0, 1);
  const grad = c.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#3fa7d6"); grad.addColorStop(0.62, "#f6c453"); grad.addColorStop(1, "#c62f3b");
  roundRect(c, x + 3, y + 3, (w - 6) * frac, 14, 7); c.fillStyle = grad; c.fill();
  c.fillStyle = "#ffffff"; c.font = "700 14px Georgia, serif"; c.textAlign = "center";
  c.fillText(st.phase === "charging" ? "RELEASE TO THROW" : "HOLD SPACE / MOUSE TO SET WEIGHT", x + w / 2, y + 15);
  // Draw-weight marker: the power that stops on the button.
  const drawX = x + w * clamp((Math.sqrt(2 * 54 * (HOUSE.x - HACK.x)) - 150) / 295, 0, 1);
  c.strokeStyle = "#ffffff"; c.lineWidth = 3;
  c.beginPath(); c.moveTo(drawX, y - 6); c.lineTo(drawX, y + 26); c.stroke();
  c.font = "12px Georgia, serif"; c.fillText("DRAW", drawX, y - 12);
  c.textAlign = "left"; c.font = "700 16px Georgia, serif"; c.fillStyle = "#cfe6f5";
  const spinTxt = st.spin < -0.08 ? "◀ IN-TURN" : st.spin > 0.08 ? "OUT-TURN ▶" : "STRAIGHT";
  c.fillText(`SPIN (Q/E): ${spinTxt} ${Math.abs(st.spin).toFixed(1)}`, 64, 680);
}

export function drawMessage(c, st) {
  c.save(); c.textAlign = "center";
  roundRect(c, 340, 646, 600, 30, 15); c.fillStyle = "rgba(10,35,55,.82)"; c.fill();
  c.fillStyle = "#f4fbff"; c.font = "600 17px Georgia, serif";
  c.fillText(st.message, W / 2, 667); c.restore();
}

export function drawOverlay(c, st) {
  c.save();
  c.fillStyle = "rgba(8,26,42,.72)"; c.fillRect(0, 108, W, H - 108);
  roundRect(c, 130, 240, 540, 250, 18); c.fillStyle = "#f4fbff"; c.fill();
  c.strokeStyle = "#f6c453"; c.lineWidth = 4; c.stroke();
  c.textAlign = "center"; c.fillStyle = "#12334f";
  c.font = "700 38px Georgia, serif"; c.fillText(st.overlayTitle, 400, 306);
  c.font = "21px Georgia, serif";
  st.overlayLines.forEach((line, i) => c.fillText(line, 400, 352 + i * 34));
  roundRect(c, 300, 428, 200, 44, 22); c.fillStyle = "#c62f3b"; c.fill();
  c.fillStyle = "#ffffff"; c.font = "700 19px Georgia, serif";
  c.fillText(st.overlayButton, 400, 457);
  c.restore();
}

export function drawHelp(c) {
  c.save(); c.fillStyle = "rgba(10,35,55,.88)"; c.fillRect(0, H - 26, W, 26);
  c.fillStyle = "#cfe6f5"; c.font = "14px Georgia, serif"; c.textAlign = "center";
  c.fillText("Mouse / ← → aim · Q/E spin · hold & release Space or mouse = weight · hold S / Space / mouse while sliding = SWEEP · R restart · M mute", W / 2, H - 8);
  c.restore();
}

export function render(c, st, time) {
  c.fillStyle = "#0b1c2c"; c.fillRect(0, 0, W, H);
  drawSheet(c);
  drawBrushTrail(c, st.trail);
  const standing = scoreEnd(st.stones);
  for (const s of st.stones) if (!s.out) drawStone(c, s, standing.shot === s);
  if (st.phase === "aim" || st.phase === "charging") {
    drawStone(c, { team: st.turn, x: HACK.x, y: HACK.y, rot: st.spin * 0.7 }, false);
    if (st.turn === "you") drawAim(c, st);
  }
  if (st.delivered && st.delivered.moving && st.sweeping) drawBrush(c, st.delivered, time, true);
  else if (st.delivered && st.delivered.moving && st.turn === "cpu" && st.cpuSweep) drawBrush(c, st.delivered, time, false);
  drawHud(c, st);
  if (st.phase !== "aim" && st.phase !== "charging") drawMessage(c, st);
  if (st.phase === "summary" || st.phase === "over") drawOverlay(c, st);
  drawHelp(c);
}
