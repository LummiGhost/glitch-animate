import { describe, expect, it } from "vitest";
import { Engine } from "../src/core/engine";
import { snap } from "../src/constraints/snap";

describe("snap constraint", () => {
  it("snaps towards nearest point when inside radius", () => {
    const engine = new Engine({ substeps: 2, iterations: 2 });
    engine.registerNode({ id: "A", initialPose: { x: 9 } });
    engine.addConstraint(snap({ ch: "A.x", points: [0, 10, 20], radius: 5, strength: 2000, cC: 120 }));

    for (let i = 0; i < 180; i++) engine.step(1 / 60);

    const x = engine.getNode("A").getChannel("x").value;
    expect(x).toBeGreaterThan(8);
    expect(x).toBeLessThan(12);
  });
});
