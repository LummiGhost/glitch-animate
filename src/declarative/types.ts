/**
 * Types for V0.2 declarative architecture
 */

/**
 * Motion document format (v1)
 */
export interface MotionDocV1 {
  version: 1;
  clips: Record<string, ClipV1>;
  meta?: {
    generator?: string;
    createdAt?: string;
    units?: "px" | "mixed";
  };
}

/**
 * Animation clip
 */
export interface ClipV1 {
  duration: number; // seconds
  loop?: boolean;
  yoyo?: boolean;
  easing?: EasingRef;
  tracks: TrackV1[];
}

/**
 * Animation track - binds keyframes to a specific element's channel
 */
export interface TrackV1 {
  selector: string; // CSS selector
  channel: string; // e.g. "x" | "y" | "opacity" | "rotate"
  keyframes: KeyframeV1[];
  easing?: EasingRef;
  blend?: {
    mode?: "override" | "add";
    weight?: number;
  };
}

/**
 * Keyframe in a track
 */
export interface KeyframeV1 {
  t: number; // time in seconds
  v: number | string; // value (number or string with unit)
  easing?: EasingRef;
}

/**
 * Easing function reference
 */
export type EasingRef =
  | { type: "linear" }
  | { type: "easeIn"; power?: 1 | 2 | 3 | 4 }
  | { type: "easeOut"; power?: 1 | 2 | 3 | 4 }
  | { type: "easeInOut"; power?: 1 | 2 | 3 | 4 }
  | { type: "cubicBezier"; x1: number; y1: number; x2: number; y2: number };

/**
 * Node binding - maps DOM element to engine node
 */
export interface NodeBinding {
  nodeId: string;
  element: HTMLElement;
  channels: Set<string>;
  channelBindings: Map<string, string>; // channel -> CSS var name
}

/**
 * Constraint specification from HTML
 */
export interface ConstraintSpec {
  type: "follow" | "bounds" | "snap";
  element: HTMLElement;
  data: Record<string, unknown>;
}

/**
 * Clip playback state
 */
export interface ClipPlayback {
  clipName: string;
  startTime: number;
  paused: boolean;
  loop: boolean;
  yoyo: boolean;
}

/**
 * Options for the declarative bootstrap
 */
export interface BootstrapOptions {
  /** Enable MutationObserver for dynamic content */
  observeDynamicContent?: boolean;
  /** Enable debug logging */
  debug?: boolean;
  /** Respect prefers-reduced-motion */
  respectReducedMotion?: boolean;
  /** Global disable flag */
  disabled?: boolean;
  /** Engine options to pass through */
  engine?: {
    substeps?: number;
    dtClamp?: number;
    iterations?: number;
    solverType?: "force";
  };
}

/**
 * Value with unit
 */
export interface ParsedValue {
  value: number;
  unit: "px" | "deg" | "rad" | "%" | "none";
}
