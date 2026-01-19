import type { ChannelRef, Constraint } from "../core/types";
import { clamp } from "../utils/math";

export function bounds(opts: {
  id?: string;
  ch: ChannelRef;
  min: number;
  max: number;
  mode: "soft" | "hard";
  kC?: number;
  cC?: number;
}): Constraint {
  const id = opts.id ?? `bounds:${opts.ch}`;
  return {
    id,
    type: "bounds",
    solve(ctx) {
      const ch = ctx.get(opts.ch);
      if (opts.mode === "hard") {
        const v = clamp(ch.value, opts.min, opts.max);
        if (v !== ch.value) ctx.project(opts.ch, v);
        return;
      }

      const kC = opts.kC ?? 800;
      const cC = opts.cC ?? 60;

      if (ch.value < opts.min) {
        const e = ch.value - opts.min;
        const f = -kC * e - cC * ch.v;
        ctx.addForce(opts.ch, f);
      } else if (ch.value > opts.max) {
        const e = ch.value - opts.max;
        const f = -kC * e - cC * ch.v;
        ctx.addForce(opts.ch, f);
      }
    }
  };
}
