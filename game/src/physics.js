// Sliding-stone physics: ice drag, late curl, sweeping and collisions.
import { SHEET, HOUSE, HOG_X, BACK_X, STONE_R, FRICTION, SWEEP_FRICTION, SWEEP_CURL, RESTITUTION, clamp } from "./config.js";

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false, rot: Math.random() * 6.28, id: Math.random().toString(36).slice(2, 7) };
}
export const speedOf = (s) => Math.hypot(s.vx, s.vy);

// One physics step. `sweeping` applies to the delivered stone only.
export function stepStone(s, dt, sweeping) {
  const sp = speedOf(s);
  if (sp <= 0) { s.moving = false; return; }
  const ux = s.vx / sp, uy = s.vy / sp;
  // Curl: sideways bend that grows as the stone slows, like real pebble ice.
  const curl = s.spin * 30 * (95 / (sp + 85)) * (sweeping ? SWEEP_CURL : 1);
  s.vx += -uy * curl * dt;
  s.vy += ux * curl * dt;
  const drag = FRICTION * (sweeping ? SWEEP_FRICTION : 1);
  const next = Math.max(0, speedOf(s) - drag * dt);
  const k = speedOf(s) > 0 ? next / speedOf(s) : 0;
  s.vx *= k; s.vy *= k;
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.rot += s.spin * dt * 1.6 + sp * dt * 0.004;
  if (next < 4) { s.vx = 0; s.vy = 0; s.moving = false; }
}

// Equal-mass elastic collision with a little energy loss; returns impact speed.
export function collide(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy), min = STONE_R * 2;
  if (d === 0 || d >= min) return 0;
  const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return 0;
  const impulse = rel * (1 + RESTITUTION) / 2;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  a.moving = speedOf(a) > 4; b.moving = speedOf(b) > 4;
  b.spin = clamp(b.spin + a.spin * 0.35, -1, 1);
  return rel;
}

// Stones that leave the sheet, cross the back line, or stop short of the hog line are out.
export function settleOuts(stones, delivered) {
  for (const s of stones) {
    if (s.out || s.moving) continue;
    if (s.y < SHEET.y + 6 || s.y > SHEET.y + SHEET.h - 6 || s.x > BACK_X + STONE_R) s.out = true;
    if (s === delivered && s.x < HOG_X) s.out = true;
  }
}

// Simulate a delivery for the aim guide: dotted predicted line, curl included.
export function predictPath(x, y, angle, power, spin) {
  const ghost = makeStone("you", x, y);
  ghost.vx = Math.cos(angle) * power; ghost.vy = Math.sin(angle) * power; ghost.spin = spin; ghost.moving = true;
  const pts = [];
  for (let i = 0; i < 900 && ghost.moving; i++) {
    stepStone(ghost, 1 / 60, false);
    if (i % 14 === 0) pts.push({ x: ghost.x, y: ghost.y });
    if (ghost.x > SHEET.x + SHEET.w || ghost.y < SHEET.y || ghost.y > SHEET.y + SHEET.h) break;
  }
  pts.push({ x: ghost.x, y: ghost.y, rest: true });
  return pts;
}

// End scoring: closest stone's team counts every stone nearer than the rival's best.
export function scoreEnd(stones) {
  const inHouse = stones.filter((s) => !s.out && Math.hypot(s.x - HOUSE.x, s.y - HOUSE.y) <= HOUSE.r12 + STONE_R * 0.55);
  if (!inHouse.length) return { team: null, points: 0, shot: null };
  const ranked = [...inHouse].sort((a, b) =>
    Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) - Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y));
  const winner = ranked[0].team;
  let points = 0;
  for (const s of ranked) { if (s.team === winner) points++; else break; }
  return { team: winner, points, shot: ranked[0] };
}
export const anyMoving = (stones) => stones.some((s) => s.moving && !s.out);
