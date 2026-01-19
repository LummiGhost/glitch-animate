import { Channel } from "./channel";
import type { ChannelParams, Pose } from "./types";

export interface NodeInit {
  id: string;
  element?: HTMLElement;
  initialPose?: Pose;
  channelParams?: Partial<Record<string, ChannelParams>>;
}

const DEFAULT_POSE: Required<Pick<Pose, "x" | "y" | "scaleX" | "scaleY" | "rotate" | "opacity">> = {
  x: 0,
  y: 0,
  scaleX: 1,
  scaleY: 1,
  rotate: 0,
  opacity: 1
};

export class Node {
  id: string;
  element?: HTMLElement;
  channels: Map<string, Channel>;
  states: Map<string, Pose>;
  currentState?: string;

  private sleepCounter: number;
  sleeping: boolean;
  private channelParams?: Partial<Record<string, ChannelParams>>;

  constructor(init: NodeInit) {
    this.id = init.id;
    this.element = init.element;
    this.channels = new Map();
    this.states = new Map();
    this.currentState = undefined;

    this.sleepCounter = 0;
    this.sleeping = false;
    this.channelParams = init.channelParams;

    const initial = { ...DEFAULT_POSE, ...(init.initialPose ?? {}) };
    for (const [k, v] of Object.entries(initial)) {
      this.ensureChannel(k, v, this.channelParams?.[k]);
    }
  }

  getChannel(name: string): Channel {
    const ch = this.channels.get(name);
    if (!ch) throw new Error(`Channel not found: ${this.id}.${name}`);
    return ch;
  }

  ensureChannel(name: string, initial = 0, params?: ChannelParams): Channel {
    const existing = this.channels.get(name);
    if (existing) return existing;

    const mergedParams = { ...(this.channelParams?.[name] ?? {}), ...(params ?? {}) };
    const ch = new Channel(initial, mergedParams);
    this.channels.set(name, ch);
    return ch;
  }

  defineState(name: string, pose: Pose): void {
    this.states.set(name, { ...pose });
  }

  setState(name: string, opts?: { merge?: boolean }): void {
    const pose = this.states.get(name);
    if (!pose) throw new Error(`State not defined: ${this.id}.${name}`);

    this.currentState = name;

    const merge = opts?.merge ?? true;

    if (merge) {
      // Merge mode: only update channels specified in the pose
      for (const [k, v] of Object.entries(pose)) {
        if (v == null) continue;
        const ch = this.ensureChannel(k, v, this.channelParams?.[k]);
        ch.setTarget(v);
      }
    } else {
      // Non-merge mode: reset all channels to their default values, then apply pose
      for (const ch of this.channels.values()) {
        ch.setTarget(ch.value);
      }
      for (const [k, v] of Object.entries(pose)) {
        if (v == null) continue;
        const ch = this.ensureChannel(k, v, this.channelParams?.[k]);
        ch.setTarget(v);
      }
    }

    this.wake();
  }

  overrideTarget(pose: Pose): void {
    for (const [k, v] of Object.entries(pose)) {
      if (v == null) continue;
      const ch = this.ensureChannel(k, v, this.channelParams?.[k]);
      ch.setTarget(v);
    }
    this.wake();
  }

  isSleeping(posEps: number, velEps: number, sleepFrames: number): boolean {
    let allSleeping = true;
    for (const ch of this.channels.values()) {
      if (!ch.isSleeping(posEps, velEps)) {
        allSleeping = false;
        break;
      }
    }

    if (allSleeping) {
      this.sleepCounter += 1;
      if (this.sleepCounter >= sleepFrames) this.sleeping = true;
    } else {
      this.sleepCounter = 0;
      this.sleeping = false;
    }

    return this.sleeping;
  }

  wake(): void {
    this.sleepCounter = 0;
    this.sleeping = false;
  }
}
