import type { ChannelRef, Constraint } from "../core/types";

export function follow(opts: {
  id?: string;
  a: ChannelRef;
  b: ChannelRef;
  offset: number;
  kC: number;
  cC: number;
}): Constraint {
  const id = opts.id ?? `follow:${opts.a}->${opts.b}`;
  return {
    id,
    type: "follow",
    solve(ctx) {
      const A = ctx.get(opts.a);
      const B = ctx.get(opts.b);

      const e = B.value - A.value - opts.offset;
      const relV = B.v - A.v;
      const f = -opts.kC * e - opts.cC * relV;

      ctx.addForce(opts.b, f);
      ctx.addForce(opts.a, -f);
    }
  };
}
