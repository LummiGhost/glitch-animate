import { describe, expect, it } from "vitest";
import { Channel } from "../src/core/channel";

describe("Channel", () => {
  it("converges towards target", () => {
    const ch = new Channel(0, { stiffness: 300, damping: 35, epsilon: 0.0001 });
    ch.setTarget(100);

    for (let i = 0; i < 240; i++) ch.step(1 / 60);

    expect(ch.value).toBeGreaterThan(90);
    expect(ch.value).toBeLessThan(110);
  });

  it("respects vmax", () => {
    const ch = new Channel(0, { stiffness: 1000, damping: 0, vmax: 10, epsilon: 0 });
    ch.setTarget(1000);

    ch.step(1);
    expect(Math.abs(ch.v)).toBeLessThanOrEqual(10);
  });

  it("snaps when within epsilon", () => {
    const ch = new Channel(0, { stiffness: 1, damping: 1, epsilon: 1 });
    ch.setTarget(0.2);

    ch.step(1 / 60);

    expect(ch.value).toBe(ch.target);
    expect(ch.v).toBe(0);
  });

  it("throws error for invalid mass", () => {
    expect(() => new Channel(0, { mass: 0 })).toThrow("Channel mass must be positive");
    expect(() => new Channel(0, { mass: -1 })).toThrow("Channel mass must be positive");
  });
});
