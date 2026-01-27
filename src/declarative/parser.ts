/**
 * Utilities for parsing CSS values and units
 */

import type { ParsedValue } from "./types";

/**
 * Parse a CSS value with unit into value and unit components
 */
export function parseValue(input: string | number): ParsedValue {
  if (typeof input === "number") {
    return { value: input, unit: "none" };
  }

  const trimmed = input.trim();
  
  // Match number followed by optional unit
  const match = trimmed.match(/^(-?[\d.]+)(px|deg|rad|%)?$/);
  
  if (!match) {
    // Try to parse as plain number
    const num = parseFloat(trimmed);
    if (!isNaN(num)) {
      return { value: num, unit: "none" };
    }
    throw new Error(`Invalid value: ${input}`);
  }

  const value = parseFloat(match[1]);
  const unit = (match[2] || "none") as ParsedValue["unit"];

  return { value, unit };
}

/**
 * Convert value to target unit if needed
 */
export function convertValue(parsed: ParsedValue, targetUnit: ParsedValue["unit"]): number {
  if (parsed.unit === targetUnit || parsed.unit === "none" || targetUnit === "none") {
    return parsed.value;
  }

  // Convert angles
  if (parsed.unit === "deg" && targetUnit === "rad") {
    return (parsed.value * Math.PI) / 180;
  }
  if (parsed.unit === "rad" && targetUnit === "deg") {
    return (parsed.value * 180) / Math.PI;
  }

  // For other conversions, just return the value
  // (more complex conversions like % would need context)
  return parsed.value;
}

/**
 * Parse a CSS variable value from computed style
 */
export function parseCSSVariable(
  element: HTMLElement,
  varName: string
): ParsedValue | null {
  const style = getComputedStyle(element);
  const value = style.getPropertyValue(varName).trim();
  
  if (!value) {
    return null;
  }

  try {
    return parseValue(value);
  } catch {
    return null;
  }
}

/**
 * Parse channel parameters from CSS variables
 */
export function parseChannelParams(
  element: HTMLElement,
  channel: string
): { stiffness?: number; damping?: number } {
  const params: { stiffness?: number; damping?: number } = {};

  const stiffnessVar = `--ga-${channel}-stiffness`;
  const dampingVar = `--ga-${channel}-damping`;

  const stiffness = parseCSSVariable(element, stiffnessVar);
  if (stiffness) {
    params.stiffness = stiffness.value;
  }

  const damping = parseCSSVariable(element, dampingVar);
  if (damping) {
    params.damping = damping.value;
  }

  return params;
}

/**
 * Parse constraint parameters from CSS variables
 */
export function parseConstraintParams(
  element: HTMLElement,
  prefix: string
): Record<string, number> {
  const params: Record<string, number> = {};
  const style = getComputedStyle(element);

  // Get all CSS variables with the prefix
  for (let i = 0; i < style.length; i++) {
    const prop = style[i];
    if (prop.startsWith(`--ga-${prefix}-`)) {
      const key = prop.slice(`--ga-${prefix}-`.length);
      const value = parseCSSVariable(element, prop);
      if (value) {
        params[key] = value.value;
      }
    }
  }

  return params;
}

/**
 * Get default channels
 */
export function getDefaultChannels(): string[] {
  return ["x", "y", "scaleX", "scaleY", "rotate", "opacity"];
}

/**
 * Get default channel to CSS variable binding
 */
export function getDefaultChannelBinding(channel: string): string {
  return `--ga-${channel}`;
}

/**
 * Parse channel bindings from data-ga-bind attribute
 * Format: "x:--x y:--y opacity:--o"
 */
export function parseChannelBindings(bindAttr: string): Map<string, string> {
  const bindings = new Map<string, string>();
  
  const parts = bindAttr.trim().split(/\s+/);
  for (const part of parts) {
    const [channel, varName] = part.split(":");
    if (channel && varName) {
      bindings.set(channel.trim(), varName.trim());
    }
  }
  
  return bindings;
}
