import type { Solver } from "../core/types";
import type { Engine } from "../core/engine";

export class ForceSolver implements Solver {
  type: "force" = "force";
  private engine: Engine;

  constructor(engine: Engine) {
    this.engine = engine;
  }

  solve(dt: number, substeps: number): void {
    const h = dt / Math.max(1, substeps);
    const ctx = this.engine.createSolveContext();
    const iters = Math.max(1, this.engine.options.iterations);
    const hi = h / iters;

    for (let s = 0; s < substeps; s++) {
      for (let it = 0; it < iters; it++) {
        // clear forces (constraint forces) for this iteration
        for (const node of this.engine.nodes.values()) {
          for (const ch of node.channels.values()) ch.force = 0;
        }

        for (const c of this.engine.constraints) {
          c.solve(ctx, hi);
        }

        for (const node of this.engine.nodes.values()) {
          // sleeping nodes skip integration; any constraint force will wake them via ctx.addForce
          if (node.sleeping) continue;
          for (const ch of node.channels.values()) ch.step(hi);
        }
      }
    }

    // Clear external forces after all substeps and iterations are complete
    for (const node of this.engine.nodes.values()) {
      for (const ch of node.channels.values()) ch.externalForce = 0;
    }
  }
}
