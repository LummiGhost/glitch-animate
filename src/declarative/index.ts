/**
 * Declarative API for glitch-animate V0.2
 */

export { DeclarativeBootstrap } from "./bootstrap";
export { NodeRegistry, ConstraintRegistry, ClipRegistry } from "./registry";
export type {
  BootstrapOptions,
  MotionDocV1,
  ClipV1,
  TrackV1,
  KeyframeV1,
  EasingRef,
  NodeBinding,
  ConstraintSpec,
  ClipPlayback,
  ParsedValue,
} from "./types";
