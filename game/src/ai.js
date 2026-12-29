// The Teal skip: draws, guards and take-outs chosen from the house as it lies.
import { HOUSE, HACK, FRICTION, clamp } from "./config.js";
import { scoreEnd } from "./physics.js";

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
// Speed whose slide stops `d` px away on this ice, with a margin for the plan.
const weightFor = (d, extra = 0) => Math.sqrt(2 * FRICTION * Math.max(60, d)) + extra;

// Returns {angle, power, spin, call} for the CPU delivery.
export function planShot(stones, stonesLeft, hasHammer) {
  const live = stones.filter((s) => !s.out);
  const mine = live.filter((s) => s.team === "cpu");
  const theirs = live.filter((s) => s.team === "you");
  const standing = scoreEnd(live);
  const shotIsTheirs = standing.team === "you";
  const lastStone = stonesLeft === 1;
  let target = { x: HOUSE.x, y: HOUSE.y }, extra = 6, call = "Draw to the button";

  if (shotIsTheirs && standing.shot && (lastStone || Math.random() < 0.72)) {
    target = { x: standing.shot.x, y: standing.shot.y };
    extra = 118; call = "Take-out on shot stone";
  } else if (!shotIsTheirs && mine.length && stonesLeft > 2 && Math.random() < 0.45) {
    target = { x: HOUSE.x - 235, y: HOUSE.y + gauss() * 46 };
    extra = 2; call = "Guard out front";
  } else if (theirs.length && Math.random() < 0.4) {
    const t = theirs.reduce((a, b) => (Math.hypot(a.x - HOUSE.x, a.y - HOUSE.y) < Math.hypot(b.x - HOUSE.x, b.y - HOUSE.y) ? a : b));
    target = { x: t.x - 42, y: t.y }; extra = 4; call = "Freeze onto theirs";
  } else if (hasHammer && lastStone && shotIsTheirs) {
    call = "Hammer draw for the end";
  }
  // Aim off for the curl the spin will add, then add honest human error.
  const spin = (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.4);
  const d = Math.hypot(target.x - HACK.x, target.y - HACK.y);
  const aimY = target.y - spin * 34;
  const angle = Math.atan2(aimY - HACK.y, target.x - HACK.x) + gauss() * 0.006;
  const power = clamp(weightFor(d, extra) * (1 + gauss() * 0.022), 150, 445);
  return { angle, power, spin, call };
}
