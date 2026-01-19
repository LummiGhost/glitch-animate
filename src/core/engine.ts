import type {
  Constraint,
  EngineOptions,
  FrameStats,
  Renderer,
  SolveContext,
  Solver
} from "./types";
import { clamp } from "../utils/math";
import { Node, type NodeInit } from "./node";
import { ForceSolver } from "../solvers/forceSolver";
import { DOMRenderer } from "../renderers/domRenderer";

type ResolvedRef = { node: Node; name: string };

const DEFAULT_OPTIONS: Required<EngineOptions> = {
  dtClamp: 0.033,
  substeps: 3,
  iterations: 2,
  solverType: "force",

  sleepPositionEps: 0.01,
  sleepVelocityEps: 0.01,
  sleepFrames: 10,

  enableLayoutRead: false,
  renderer: new DOMRenderer(),

  onFrameStats: () => {}
};

export class Engine {
  options: Required<EngineOptions>;
  nodes: Map<string, Node>;
  constraints: Constraint[];

  private running: boolean;
  private lastNow: number;
  private rafId: number | null;

  private solver: Solver;
  private renderer: Renderer;

  private refCache: Map<string, ResolvedRef>;

  constructor(options?: EngineOptions) {
    this.options = { ...DEFAULT_OPTIONS, ...(options ?? {}) };
    this.nodes = new Map();
    this.constraints = [];

    this.running = false;
    this.lastNow = 0;
    this.rafId = null;

    this.refCache = new Map();

    // MVP: force solver only
    this.solver = new ForceSolver(this);
    this.renderer = this.options.renderer;
    // Note: prepare() is now called per-node in registerNode() to ensure
    // willChange is applied after nodes are registered
  }

  registerNode(init: NodeInit): Node {
    if (this.nodes.has(init.id)) throw new Error(`Node already exists: ${init.id}`);
    const node = new Node(init);
    this.nodes.set(init.id, node);
    this.refCache.clear();

    // Apply renderer preparation for this specific node
    if (node.element) {
      node.element.style.willChange = "transform, opacity";
    }

    if (this.renderer.prepare) {
      this.renderer.prepare(this);
    }

    return node;
  }

  getNode(id: string): Node {
    const node = this.nodes.get(id);
    if (!node) throw new Error(`Node not found: ${id}`);
    return node;
  }

  defineState(nodeId: string, stateName: string, pose: Record<string, number>): void {
    this.getNode(nodeId).defineState(stateName, pose);
  }

  setState(nodeId: string, stateName: string, opts?: { merge?: boolean }): void {
    this.getNode(nodeId).setState(stateName, opts);
  }

  overrideTarget(nodeId: string, pose: Record<string, number>): void {
    this.getNode(nodeId).overrideTarget(pose);
  }

  addConstraint(c: Constraint): void {
    this.constraints.push(c);
  }

  removeConstraint(id: string): void {
    this.constraints = this.constraints.filter((c) => c.id !== id);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastNow = performance.now();

    const tick = (now: number) => {
      if (!this.running) return;
      const dtRaw = (now - this.lastNow) / 1000;
      this.lastNow = now;
      this.step(dtRaw);
      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId != null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  step(dtRaw: number): void {
    const now = performance.now();
    const dt = clamp(dtRaw, 0, this.options.dtClamp);

    const solveStart = performance.now();
    this.solver.solve(dt, this.options.substeps);
    const solveMs = performance.now() - solveStart;

    const renderStart = performance.now();
    this.renderer.render(this);
    const renderMs = performance.now() - renderStart;

    // Update sleep states
    let channelCount = 0;
    for (const node of this.nodes.values()) {
      channelCount += node.channels.size;
      node.isSleeping(
        this.options.sleepPositionEps,
        this.options.sleepVelocityEps,
        this.options.sleepFrames
      );
    }

    const stats: FrameStats = {
      now,
      dt,
      substeps: this.options.substeps,
      iterations: this.options.iterations,
      nodeCount: this.nodes.size,
      channelCount,
      constraintCount: this.constraints.length,
      solveMs,
      renderMs
    };

    this.options.onFrameStats(stats);
  }

  createSolveContext(): SolveContext {
    return {
      get: (ref: string) => {
        const { node, name } = this.resolveRef(ref);
        return node.getChannel(name);
      },
      addForce: (ref: string, f: number) => {
        const { node, name } = this.resolveRef(ref);
        const ch = node.getChannel(name);
        ch.addForce(f);
        if (f !== 0) node.wake();
      },
      project: (ref: string, newValue: number) => {
        const { node, name } = this.resolveRef(ref);
        const ch = node.getChannel(name);
        if (newValue === ch.value) return;
        ch.value = newValue;
        ch.target = newValue;
        ch.v = 0;
        node.wake();
      }
    };
  }

  resolveRef(ref: string): ResolvedRef {
    const cached = this.refCache.get(ref);
    if (cached) return cached;

    const dot = ref.indexOf(".");
    if (dot < 1 || dot === ref.length - 1) {
      throw new Error(`Invalid ChannelRef: ${ref}`);
    }

    const nodeId = ref.slice(0, dot);
    const name = ref.slice(dot + 1);

    const node = this.getNode(nodeId);
    node.ensureChannel(name, 0);

    const resolved = { node, name };
    this.refCache.set(ref, resolved);
    return resolved;
  }
}
