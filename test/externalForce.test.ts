import { describe, expect, it } from "vitest";
import { Engine } from "../src/core/engine";

describe("External Force", () => {
  it("persists through constraint iterations", () => {
    const engine = new Engine({ substeps: 1, iterations: 3 });
    
    engine.registerNode({
      id: "A",
      initialPose: { x: 0, y: 0 }
    });

    const node = engine.getNode("A");
    const chX = node.getChannel("x");
    
    // Set an external force
    chX.externalForce = 100;
    
    // Run one step - external force should affect the motion
    engine.step(1 / 60);
    
    // Channel should have moved due to external force
    expect(chX.value).toBeGreaterThan(0);
    
    // External force should be cleared after step
    expect(chX.externalForce).toBe(0);
  });

  it("force mode in drag applies external force correctly", () => {
    const engine = new Engine({ substeps: 1, iterations: 2 });
    
    engine.registerNode({
      id: "A",
      initialPose: { x: 50, y: 50 }
    });

    const node = engine.getNode("A");
    const chX = node.getChannel("x");
    const chY = node.getChannel("y");
    
    // Simulate what pointerDrag force mode does
    const targetX = 100;
    const targetY = 100;
    const forceK = 1200;
    const forceC = 120;
    
    const ex = targetX - chX.value;
    const ey = targetY - chY.value;
    
    chX.externalForce = forceK * ex - forceC * chX.v;
    chY.externalForce = forceK * ey - forceC * chY.v;
    
    // Run one step
    engine.step(1 / 60);
    
    // Channels should move toward target
    expect(chX.value).toBeGreaterThan(50);
    expect(chY.value).toBeGreaterThan(50);
  });
});
