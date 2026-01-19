import type { ChannelParams } from "./types";

const DEFAULT_PARAMS: Required<ChannelParams> = {
  mass: 1,
  stiffness: 320,
  damping: 34,
  vmax: Number.POSITIVE_INFINITY,
  friction: 0,
  epsilon: 0.01
};

export class Channel {
  value: number;
  target: number;
  v: number;
  force: number;
  externalForce: number;
  params: Required<ChannelParams>;

  constructor(initial: number, params?: ChannelParams) {
    this.value = initial;
    this.target = initial;
    this.v = 0;
    this.force = 0;
    this.externalForce = 0;
    this.params = { ...DEFAULT_PARAMS, ...(params ?? {}) };
    
    // Validate mass to prevent division by zero or negative dynamics
    if (this.params.mass <= 0) {
      throw new Error(`Channel mass must be positive, got ${this.params.mass}`);
    }
  }

  setTarget(x: number): void {
    this.target = x;
  }

  addForce(f: number): void {
    this.force += f;
  }

  addImpulse(j: number): void {
    const m = this.params.mass;
    this.v += j / m;
  }

  step(dt: number): void {
    const m = this.params.mass;
    const k = this.params.stiffness;
    const c = this.params.damping;

    const x = this.value;
    const v = this.v;

    const spring = k * (this.target - x);
    const damper = -c * v;

    const a = (spring + damper + this.force + this.externalForce) / m;

    let v2 = v + a * dt;

    const vmax = this.params.vmax;
    if (Number.isFinite(vmax)) {
      if (v2 > vmax) v2 = vmax;
      if (v2 < -vmax) v2 = -vmax;
    }

    const fr = this.params.friction;
    if (fr > 0 && this.force === 0 && this.externalForce === 0) {
      v2 *= 1 - fr;
    }

    const x2 = x + v2 * dt;

    this.v = v2;
    this.value = x2;
    this.force = 0;
    this.externalForce = 0;

    const eps = this.params.epsilon;
    if (Math.abs(this.target - this.value) < eps && Math.abs(this.v) < eps) {
      this.snapToTarget();
    }
  }

  snapToTarget(): void {
    this.value = this.target;
    this.v = 0;
    this.force = 0;
    this.externalForce = 0;
  }

  isSleeping(posEps: number, velEps: number): boolean {
    return Math.abs(this.target - this.value) < posEps && Math.abs(this.v) < velEps;
  }
}
