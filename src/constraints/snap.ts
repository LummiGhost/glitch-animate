import type { ChannelRef, Constraint } from "../core/types";
import { nearest } from "../utils/math";

export function snap(opts: {
  id?: string;
  ch: ChannelRef;
  points: number[];
  radius: number;
  strength: number;
  cC: number;
}): Constraint {
  const id = opts.id ?? `snap:${opts.ch}`;
  return {
    id,
    type: "snap",
    solve(ctx) {
      const ch = ctx.get(opts.ch);
      if (opts.points.length === 0) return;

      const { p, d } = nearest(opts.points, ch.value);
      if (d > opts.radius) return;

      const e = ch.value - p;
      const f = -opts.strength * e - opts.cC * ch.v;
      ctx.addForce(opts.ch, f);
    }
  };
}
