export type SolverType = "force" | "projection";

export type Pose = Partial<Record<string, number>>;

export interface ChannelParams {
  mass?: number;
  stiffness?: number;
  damping?: number;
  vmax?: number;
  friction?: number;
  epsilon?: number;
}

export interface EngineOptions {
  dtClamp?: number;
  substeps?: number;
  iterations?: number;
  solverType?: SolverType; // Note: Only "force" is currently implemented

  sleepPositionEps?: number;
  sleepVelocityEps?: number;
  sleepFrames?: number;

  enableLayoutRead?: boolean; // Reserved for future use
  renderer?: Renderer;

  onFrameStats?: (stats: FrameStats) => void;
}

export interface FrameStats {
  now: number;
  dt: number;
  substeps: number;
  iterations: number;
  nodeCount: number;
  channelCount: number;
  constraintCount: number;
  solveMs: number;
  renderMs: number;
}

export type ChannelRef = string;

export interface SolveContext {
  get(channelRef: ChannelRef): import("./channel").Channel;
  addForce(ch: ChannelRef, f: number): void;
  project(ch: ChannelRef, newValue: number): void;
}

export interface Constraint {
  id: string;
  type: string;
  solve(ctx: SolveContext, dt: number): void;
}

export interface Solver {
  type: SolverType;
  solve(dt: number, substeps: number): void;
}

export interface Renderer {
  prepare?(engine: import("./engine").Engine): void;
  render(engine: import("./engine").Engine): void;
}
