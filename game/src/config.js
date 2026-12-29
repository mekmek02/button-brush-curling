// Button & Brush — sheet geometry, teams and tuning in one place.
export const W = 1280, H = 720;
export const SHEET = { x: 56, y: 118, w: 1168, h: 520 };
export const HOUSE = { x: 1016, y: 378, r12: 122, r8: 82, r4: 42, button: 15 };
export const HACK = { x: 168, y: 378 };
export const HOG_X = 470;          // a stone stopping short of here is removed
export const BACK_X = 1172;        // tee-line house back edge zone
export const STONE_R = 19;
export const STONES_PER_END = 6;   // per team, a brisk club game
export const ENDS = 4;
export const FRICTION = 54;        // px/s^2 of ice drag
export const SWEEP_FRICTION = 0.52; // sweeping melts the pebble: less drag
export const SWEEP_CURL = 0.42;     // ...and holds the line straighter
export const RESTITUTION = 0.93;    // stone-on-stone liveliness
export const MIN_SPEED = 150, MAX_SPEED = 445;
export const TEAMS = {
  you: { name: "YOU", club: "Crimson", main: "#c62f3b", dark: "#7e1620", light: "#ff8a7a" },
  cpu: { name: "CPU", club: "Teal", main: "#147d8a", dark: "#0a4a54", light: "#7fe0d4" },
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
