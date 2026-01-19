import { describe, expect, it } from "vitest";
import { Engine } from "../src/core/engine";
import { bounds } from "../src/constraints/bounds";

describe("bounds constraint", () => {
  it("clamps value into range in hard mode", () => {
    const engine = new Engine({ substeps: 2, iterations: 2 });
    engine.registerNode({ id: "A", initialPose: { x: -100 } });
    engine.addConstraint(bounds({ ch: "A.x", min: 0, max: 10, mode: "hard" }));

    for (let i = 0; i < 240; i++) engine.step(1 / 60);

    const x = engine.getNode("A").getChannel("x").value;
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThanOrEqual(10);
  });
});
