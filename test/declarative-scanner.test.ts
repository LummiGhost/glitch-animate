/**
 * Tests for V0.2 declarative API - HTML scanner
 */

import { describe, it, expect } from "vitest";
import {
  isAnimatedElement,
  getNodeId,
  getChannels,
  getState,
  getPresence,
  parseFollowConstraint,
  parseBoundsConstraint,
  parseSnapConstraint,
  getConstraintSpecs,
} from "../src/declarative/scanner";

describe("isAnimatedElement", () => {
  it("should return true for element with data-ga", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga", "");
    expect(isAnimatedElement(el)).toBe(true);
  });

  it("should return false for element without data-ga", () => {
    const el = document.createElement("div");
    expect(isAnimatedElement(el)).toBe(false);
  });
});

describe("getNodeId", () => {
  it("should use data-ga-id if present", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-id", "my-node");
    expect(getNodeId(el)).toBe("my-node");
  });

  it("should fallback to id attribute", () => {
    const el = document.createElement("div");
    el.id = "element-id";
    expect(getNodeId(el)).toBe("element-id");
  });

  it("should generate ID if none present", () => {
    const el = document.createElement("div");
    const id = getNodeId(el);
    expect(id).toMatch(/^ga-node-/);
  });

  it("should prioritize data-ga-id over id", () => {
    const el = document.createElement("div");
    el.id = "element-id";
    el.setAttribute("data-ga-id", "custom-id");
    expect(getNodeId(el)).toBe("custom-id");
  });
});

describe("getChannels", () => {
  it("should parse channels from data-ga-channels", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-channels", "x y opacity");
    const channels = getChannels(el);
    expect(channels).toEqual(["x", "y", "opacity"]);
  });

  it("should return defaults if no attribute", () => {
    const el = document.createElement("div");
    const channels = getChannels(el);
    expect(channels).toContain("x");
    expect(channels).toContain("y");
    expect(channels).toContain("opacity");
  });

  it("should handle extra whitespace", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-channels", "  x   y  ");
    const channels = getChannels(el);
    expect(channels).toEqual(["x", "y"]);
  });
});

describe("getState", () => {
  it("should return state from data-ga-state", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-state", "active");
    expect(getState(el)).toBe("active");
  });

  it("should return null if no state", () => {
    const el = document.createElement("div");
    expect(getState(el)).toBe(null);
  });
});

describe("getPresence", () => {
  it("should return true by default", () => {
    const el = document.createElement("div");
    expect(getPresence(el)).toBe(true);
  });

  it("should return false if explicitly set", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-present", "false");
    expect(getPresence(el)).toBe(false);
  });

  it("should return true if set to true", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-present", "true");
    expect(getPresence(el)).toBe(true);
  });
});

describe("parseFollowConstraint", () => {
  it("should parse simple follow constraint", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-follow", "x=#target.x+0");
    const spec = parseFollowConstraint(el);
    expect(spec).toBeTruthy();
    expect(spec?.type).toBe("follow");
    const rules = spec?.data.rules as Array<{ channel: string; ref: string; offset: number }>;
    expect(rules).toHaveLength(1);
    expect(rules[0]).toEqual({
      channel: "x",
      ref: "#target.x",
      offset: 0,
    });
  });

  it("should parse multiple rules", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-follow", "x=#a.x+10; y=#a.y-5");
    const spec = parseFollowConstraint(el);
    const rules = spec?.data.rules as Array<{ channel: string; ref: string; offset: number }>;
    expect(rules).toHaveLength(2);
  });

  it("should parse with positive offset", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-follow", "x=#a.x+100");
    const spec = parseFollowConstraint(el);
    const rules = spec?.data.rules as Array<{ channel: string; ref: string; offset: number }>;
    expect(rules[0].offset).toBe(100);
  });

  it("should parse with negative offset", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-follow", "x=#a.x-50");
    const spec = parseFollowConstraint(el);
    const rules = spec?.data.rules as Array<{ channel: string; ref: string; offset: number }>;
    expect(rules[0].offset).toBe(-50);
  });

  it("should return null if no attribute", () => {
    const el = document.createElement("div");
    expect(parseFollowConstraint(el)).toBe(null);
  });
});

describe("parseBoundsConstraint", () => {
  it("should parse bounds channels", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-bounds", "x y");
    const spec = parseBoundsConstraint(el);
    expect(spec).toBeTruthy();
    expect(spec?.type).toBe("bounds");
    expect(spec?.data.channels).toEqual(["x", "y"]);
  });

  it("should return null if no attribute", () => {
    const el = document.createElement("div");
    expect(parseBoundsConstraint(el)).toBe(null);
  });
});

describe("parseSnapConstraint", () => {
  it("should parse snap points", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-snap", "x:0,100,200");
    const spec = parseSnapConstraint(el);
    expect(spec).toBeTruthy();
    expect(spec?.type).toBe("snap");
    const specs = spec?.data.specs as Array<{ channel: string; points: number[] }>;
    expect(specs).toHaveLength(1);
    expect(specs[0].channel).toBe("x");
    expect(specs[0].points).toEqual([0, 100, 200]);
  });

  it("should parse multiple channel specs", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-snap", "x:0,100; y:0,50");
    const spec = parseSnapConstraint(el);
    const specs = spec?.data.specs as Array<{ channel: string; points: number[] }>;
    expect(specs).toHaveLength(2);
  });

  it("should return null if no attribute", () => {
    const el = document.createElement("div");
    expect(parseSnapConstraint(el)).toBe(null);
  });
});

describe("getConstraintSpecs", () => {
  it("should collect all constraint specs", () => {
    const el = document.createElement("div");
    el.setAttribute("data-ga-follow", "x=#a.x+0");
    el.setAttribute("data-ga-bounds", "x y");
    const specs = getConstraintSpecs(el);
    expect(specs).toHaveLength(2);
    expect(specs.map((s) => s.type)).toContain("follow");
    expect(specs.map((s) => s.type)).toContain("bounds");
  });

  it("should return empty array if no constraints", () => {
    const el = document.createElement("div");
    expect(getConstraintSpecs(el)).toEqual([]);
  });
});
