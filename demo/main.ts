import "./styles.css";

import { Engine, bounds, follow, snap, attachPointerDrag } from "../src";

const elStage = document.querySelector<HTMLElement>("#stage");
const elA = document.querySelector<HTMLElement>("#a");
const elB = document.querySelector<HTMLElement>("#b");
const btnToggle = document.querySelector<HTMLButtonElement>("#toggle");

if (!elStage || !elA || !elB || !btnToggle) {
  throw new Error("Missing DOM elements");
}

const engine = new Engine({ substeps: 3, dtClamp: 0.033, iterations: 2, solverType: "force" });

engine.registerNode({
  id: "A",
  element: elA,
  initialPose: { x: 60, y: 80, opacity: 1 }
});

engine.registerNode({
  id: "B",
  element: elB,
  initialPose: { x: 220, y: 80, opacity: 1 }
});

engine.defineState("A", "idle", { x: 60, y: 80, scaleX: 1, scaleY: 1, opacity: 1 });
engine.defineState("A", "focus", { x: 120, y: 60, scaleX: 1.15, scaleY: 1.15, opacity: 1 });
engine.defineState("B", "idle", { x: 220, y: 80, opacity: 1 });
engine.defineState("B", "focus", { x: 320, y: 120, opacity: 0.85 });

engine.addConstraint(follow({ a: "A.x", b: "B.x", offset: 160, kC: 650, cC: 70 }));

// bounds based on stage size (simple constant bounds; layout-read integration comes later)
engine.addConstraint(bounds({ ch: "A.x", min: 0, max: 820, mode: "soft", kC: 1200, cC: 110 }));
engine.addConstraint(bounds({ ch: "A.y", min: 0, max: 350, mode: "soft", kC: 1200, cC: 110 }));

// // snap grid
// const grid = Array.from({ length: 13 }, (_, i) => i * 60);
// engine.addConstraint(snap({ ch: "A.x", points: grid, radius: 10, strength: 1600, cC: 120 }));
// engine.addConstraint(snap({ ch: "A.y", points: grid, radius: 10, strength: 1600, cC: 120 }));

attachPointerDrag(engine, "A", { mode: "force" });

engine.setState("A", "idle");
engine.setState("B", "idle");
engine.start();

let toggle = false;
btnToggle.addEventListener("click", () => {
  toggle = !toggle;
  engine.setState("A", toggle ? "focus" : "idle");
  engine.setState("B", toggle ? "focus" : "idle");
});

// quick resize note: bounds are static in this MVP
void elStage;
