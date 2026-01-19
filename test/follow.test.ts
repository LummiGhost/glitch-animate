import { describe, expect, it } from "vitest";
import { Engine } from "../src/core/engine";
import { follow } from "../src/constraints/follow";

describe("follow constraint", () => {
  it("drives B towards A+offset", () => {
    const engine = new Engine({ substeps: 2, iterations: 3 });
    engine.registerNode({ id: "A", initialPose: { x: 0 } });
    engine.registerNode({ id: "B", initialPose: { x: 100 } });

    engine.addConstraint(follow({ a: "A.x", b: "B.x", offset: 50, kC: 800, cC: 80 }));

    for (let i = 0; i < 240; i++) engine.step(1 / 60);

    const ax = engine.getNode("A").getChannel("x").value;
    const bx = engine.getNode("B").getChannel("x").value;

    expect(bx - ax).toBeGreaterThan(40);
    expect(bx - ax).toBeLessThan(60);
  });
});
