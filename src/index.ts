// Core API (V0.1 - imperative)
export { Engine } from "./core/engine";
export { Channel } from "./core/channel";
export { Node } from "./core/node";

export type {
  ChannelParams,
  ChannelRef,
  Constraint,
  EngineOptions,
  FrameStats,
  Pose,
  SolverType
} from "./core/types";

export { DOMRenderer } from "./renderers/domRenderer";

export { follow } from "./constraints/follow";
export { bounds } from "./constraints/bounds";
export { snap } from "./constraints/snap";

export { attachPointerDrag } from "./adapters/pointerDrag";
export type { DragOptions } from "./adapters/pointerDrag";

// Declarative API (V0.2)
export {
  DeclarativeBootstrap,
  NodeRegistry,
  ConstraintRegistry,
  ClipRegistry,
} from "./declarative";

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
} from "./declarative";

export { initGlobalAPI } from "./global";
