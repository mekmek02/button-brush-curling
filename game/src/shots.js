// Staged, frozen scenes for screenshots (?shot=aim|play|score): real renders
// of the game's own sheet, stones, brush trail and scoreboard.
import { HOUSE } from "./config.js";
import { makeStone } from "./physics.js";

function placed(team, x, y, rot) { const s = makeStone(team, x, y); s.rot = rot; return s; }
function trailAlong(points) {
  return points.map((p, i) => ({ x: p[0], y: p[1], life: 0.25 + 0.75 * (i / (points.length - 1)) }));
}
const sweptLine = [[560, 420], [640, 408], [720, 398], [800, 390], [880, 384], [950, 380], [1006, 378]];

export function setupShot(st, name) {
  st.frozen = true;
  st.end = 3; st.hammer = "cpu";
  st.score = { you: 3, cpu: 2 };
  st.endScores = [{ you: 2, cpu: 0 }, { you: 1, cpu: 2 }];
  st.left = { you: 2, cpu: 3 };
  st.trail = trailAlong(sweptLine);
  if (name === "aim") {
    st.phase = "aim"; st.turn = "you"; st.spin = 0.6; st.power = 302;
    st.aimAngle = -0.02;
    st.stones = [
      placed("cpu", HOUSE.x - 6, HOUSE.y + 4, 0.4),
      placed("you", HOUSE.x + 46, HOUSE.y - 34, 2.1),
      placed("cpu", HOUSE.x - 150, HOUSE.y - 58, 1.2),
      placed("you", HOUSE.x - 238, HOUSE.y + 26, 5.0),
    ];
    st.message = "Your stone — hammer is with Teal";
  } else if (name === "score") {
    st.phase = "summary"; st.turn = "cpu"; st.left = { you: 0, cpu: 0 }; st.score = { you: 5, cpu: 2 };
    st.stones = [
      placed("you", HOUSE.x - 4, HOUSE.y + 2, 0.8),
      placed("you", HOUSE.x + 40, HOUSE.y + 30, 2.6),
      placed("cpu", HOUSE.x - 66, HOUSE.y - 44, 1.7),
      placed("cpu", HOUSE.x + 96, HOUSE.y - 58, 4.2),
      placed("you", HOUSE.x - 210, HOUSE.y - 20, 3.3),
    ];
    st.overlayTitle = "End 3 — Crimson scores 2";
    st.overlayLines = ["Shot stone on the button, second counting.", "Score: YOU 5 — 2 CPU · Hammer to Teal"];
    st.overlayButton = "NEXT END ▸";
    st.message = "End complete";
  } else { // play: mid-delivery, brush down, trail behind
    st.phase = "sliding"; st.turn = "you"; st.sweeping = true;
    st.left = { you: 1, cpu: 2 };
    const runner = placed("you", 922, 382, 1.1);
    runner.vx = 92; runner.vy = -3; runner.spin = 0.6; runner.moving = true;
    st.stones = [
      placed("cpu", HOUSE.x + 8, HOUSE.y - 6, 0.4),
      placed("you", HOUSE.x + 58, HOUSE.y + 40, 2.1),
      placed("cpu", HOUSE.x - 168, HOUSE.y + 52, 1.2),
      placed("you", HOUSE.x - 252, HOUSE.y - 30, 5.0),
      runner,
    ];
    st.delivered = runner;
    st.trail = trailAlong([[520, 424], [600, 414], [680, 405], [760, 397], [840, 390], [905, 384]]);
    st.message = "SWEEP! Holding the line to the button…";
  }
}
