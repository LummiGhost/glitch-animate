/**
 * Tests for V0.2 declarative API - parser utilities
 */

import { describe, it, expect } from "vitest";
import {
  parseValue,
  convertValue,
  parseChannelBindings,
  getDefaultChannels,
  getDefaultChannelBinding,
} from "../src/declarative/parser";

describe("parseValue", () => {
  it("should parse plain number", () => {
    const result = parseValue(42);
    expect(result.value).toBe(42);
    expect(result.unit).toBe("none");
  });

  it("should parse number with px unit", () => {
    const result = parseValue("100px");
    expect(result.value).toBe(100);
    expect(result.unit).toBe("px");
  });

  it("should parse number with deg unit", () => {
    const result = parseValue("45deg");
    expect(result.value).toBe(45);
    expect(result.unit).toBe("deg");
  });

  it("should parse negative values", () => {
    const result = parseValue("-20px");
    expect(result.value).toBe(-20);
    expect(result.unit).toBe("px");
  });

  it("should parse decimal values", () => {
    const result = parseValue("3.14rad");
    expect(result.value).toBeCloseTo(3.14);
    expect(result.unit).toBe("rad");
  });

  it("should parse percentage", () => {
    const result = parseValue("50%");
    expect(result.value).toBe(50);
    expect(result.unit).toBe("%");
  });

  it("should throw on invalid input", () => {
    expect(() => parseValue("invalid")).toThrow();
  });
});

describe("convertValue", () => {
  it("should convert deg to rad", () => {
    const parsed = { value: 180, unit: "deg" as const };
    const result = convertValue(parsed, "rad");
    expect(result).toBeCloseTo(Math.PI);
  });

  it("should convert rad to deg", () => {
    const parsed = { value: Math.PI, unit: "rad" as const };
    const result = convertValue(parsed, "deg");
    expect(result).toBeCloseTo(180);
  });

  it("should return value as-is for same unit", () => {
    const parsed = { value: 100, unit: "px" as const };
    const result = convertValue(parsed, "px");
    expect(result).toBe(100);
  });

  it("should return value as-is when no conversion needed", () => {
    const parsed = { value: 50, unit: "none" as const };
    const result = convertValue(parsed, "px");
    expect(result).toBe(50);
  });
});

describe("parseChannelBindings", () => {
  it("should parse single binding", () => {
    const result = parseChannelBindings("x:--custom-x");
    expect(result.get("x")).toBe("--custom-x");
  });

  it("should parse multiple bindings", () => {
    const result = parseChannelBindings("x:--x y:--y opacity:--o");
    expect(result.get("x")).toBe("--x");
    expect(result.get("y")).toBe("--y");
    expect(result.get("opacity")).toBe("--o");
  });

  it("should handle extra whitespace", () => {
    const result = parseChannelBindings("  x:--x   y:--y  ");
    expect(result.get("x")).toBe("--x");
    expect(result.get("y")).toBe("--y");
  });

  it("should ignore invalid entries", () => {
    const result = parseChannelBindings("x:--x invalid y:--y");
    expect(result.get("x")).toBe("--x");
    expect(result.get("y")).toBe("--y");
    expect(result.has("invalid")).toBe(false);
  });
});

describe("getDefaultChannels", () => {
  it("should return standard channel list", () => {
    const channels = getDefaultChannels();
    expect(channels).toContain("x");
    expect(channels).toContain("y");
    expect(channels).toContain("opacity");
    expect(channels).toContain("rotate");
  });
});

describe("getDefaultChannelBinding", () => {
  it("should return standard binding for channel", () => {
    expect(getDefaultChannelBinding("x")).toBe("--ga-x");
    expect(getDefaultChannelBinding("y")).toBe("--ga-y");
    expect(getDefaultChannelBinding("opacity")).toBe("--ga-opacity");
  });
});
