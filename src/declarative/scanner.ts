/**
 * HTML DSL scanner - parses data-ga-* attributes
 */

import type { ConstraintSpec } from "./types";

/**
 * Check if element has data-ga attribute
 */
export function isAnimatedElement(element: Element): element is HTMLElement {
  return element instanceof HTMLElement && element.hasAttribute("data-ga");
}

/**
 * Get node ID from element
 * Priority: data-ga-id > id > auto-generate
 */
export function getNodeId(element: HTMLElement): string {
  const gaId = element.getAttribute("data-ga-id");
  if (gaId) return gaId;
  
  const id = element.getAttribute("id");
  if (id) return id;
  
  // Generate unique ID
  return `ga-node-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Get channels from element
 * Returns array from data-ga-channels or defaults
 */
export function getChannels(element: HTMLElement): string[] {
  const attr = element.getAttribute("data-ga-channels");
  if (attr) {
    return attr.trim().split(/\s+/).filter(Boolean);
  }
  // Default channels
  return ["x", "y", "scaleX", "scaleY", "rotate", "opacity"];
}

/**
 * Get current state from element
 */
export function getState(element: HTMLElement): string | null {
  return element.getAttribute("data-ga-state");
}

/**
 * Get presence flag
 */
export function getPresence(element: HTMLElement): boolean {
  const attr = element.getAttribute("data-ga-present");
  return attr !== "false";
}

/**
 * Get enter animation spec
 */
export function getEnterSpec(element: HTMLElement): string | null {
  return element.getAttribute("data-ga-enter");
}

/**
 * Get exit animation spec
 */
export function getExitSpec(element: HTMLElement): string | null {
  return element.getAttribute("data-ga-exit");
}

/**
 * Get auto-remove flag
 */
export function shouldAutoRemove(element: HTMLElement): boolean {
  return element.getAttribute("data-ga-auto-remove") === "true";
}

/**
 * Check if element is an anchor
 */
export function isAnchor(element: HTMLElement): boolean {
  return element.hasAttribute("data-ga-anchor");
}

/**
 * Parse follow constraint from data-ga-follow attribute
 * Format: "x=#anchor.x+0; y=#anchor.y+0"
 */
export function parseFollowConstraint(element: HTMLElement): ConstraintSpec | null {
  const attr = element.getAttribute("data-ga-follow");
  if (!attr) return null;

  const rules: Array<{ channel: string; ref: string; offset: number }> = [];
  
  const parts = attr.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    // Parse: channel = ref + offset or channel = ref - offset
    const match = trimmed.match(/^(\w+)\s*=\s*([#\w.-]+)\s*([+-])\s*([\d.]+)$/);
    if (match) {
      const channel = match[1];
      const ref = match[2];
      const sign = match[3];
      const value = parseFloat(match[4]);
      const offset = sign === "+" ? value : -value;
      rules.push({ channel, ref, offset });
    } else {
      // Try without offset (default to 0)
      const simpleMatch = trimmed.match(/^(\w+)\s*=\s*([#\w.-]+)$/);
      if (simpleMatch) {
        const channel = simpleMatch[1];
        const ref = simpleMatch[2];
        rules.push({ channel, ref, offset: 0 });
      }
    }
  }

  if (rules.length === 0) return null;

  return {
    type: "follow",
    element,
    data: { rules },
  };
}

/**
 * Parse bounds constraint from data-ga-bounds attribute
 * Format: "x y" (channels to bound)
 */
export function parseBoundsConstraint(element: HTMLElement): ConstraintSpec | null {
  const attr = element.getAttribute("data-ga-bounds");
  if (!attr) return null;

  const channels = attr.trim().split(/\s+/).filter(Boolean);
  if (channels.length === 0) return null;

  return {
    type: "bounds",
    element,
    data: { channels },
  };
}

/**
 * Parse snap constraint from data-ga-snap attribute
 * Format: "x:0,320,640; y:0"
 */
export function parseSnapConstraint(element: HTMLElement): ConstraintSpec | null {
  const attr = element.getAttribute("data-ga-snap");
  if (!attr) return null;

  const specs: Array<{ channel: string; points: number[] }> = [];
  
  const parts = attr.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    const [channel, pointsStr] = trimmed.split(":");
    if (!channel || !pointsStr) continue;

    const points = pointsStr.split(",").map((p) => parseFloat(p.trim())).filter((n) => !isNaN(n));
    if (points.length > 0) {
      specs.push({ channel: channel.trim(), points });
    }
  }

  if (specs.length === 0) return null;

  return {
    type: "snap",
    element,
    data: { specs },
  };
}

/**
 * Get all constraint specs from an element
 */
export function getConstraintSpecs(element: HTMLElement): ConstraintSpec[] {
  const specs: ConstraintSpec[] = [];

  const follow = parseFollowConstraint(element);
  if (follow) specs.push(follow);

  const bounds = parseBoundsConstraint(element);
  if (bounds) specs.push(bounds);

  const snap = parseSnapConstraint(element);
  if (snap) specs.push(snap);

  return specs;
}

/**
 * Find all animated elements in the document
 */
export function findAnimatedElements(root: Document | HTMLElement = document): HTMLElement[] {
  const elements: HTMLElement[] = [];
  const candidates = root.querySelectorAll("[data-ga]");
  
  for (const el of candidates) {
    if (isAnimatedElement(el)) {
      elements.push(el);
    }
  }
  
  return elements;
}

/**
 * Parse motion JSON from inline script tags
 */
export function findMotionScripts(root: Document | HTMLElement = document): string[] {
  const scripts: string[] = [];
  const elements = root.querySelectorAll('script[type="application/json"][data-ga-motion]');
  
  for (const el of elements) {
    const content = el.textContent;
    if (content) {
      scripts.push(content);
    }
  }
  
  return scripts;
}
