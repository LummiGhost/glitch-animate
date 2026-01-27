/**
 * Registry for managing nodes, constraints, and clips in the declarative system
 */

import type { Engine } from "../core/engine";
import type { NodeBinding, MotionDocV1, ClipV1, ClipPlayback, TrackV1 } from "./types";

/**
 * Manages the mapping between DOM elements and engine nodes
 */
export class NodeRegistry {
  private bindings = new Map<string, NodeBinding>();
  private elementToNodeId = new WeakMap<HTMLElement, string>();

  /**
   * Register a node binding
   */
  register(binding: NodeBinding): void {
    this.bindings.set(binding.nodeId, binding);
    this.elementToNodeId.set(binding.element, binding.nodeId);
  }

  /**
   * Get binding by node ID
   */
  getById(nodeId: string): NodeBinding | undefined {
    return this.bindings.get(nodeId);
  }

  /**
   * Get binding by element
   */
  getByElement(element: HTMLElement): NodeBinding | undefined {
    const nodeId = this.elementToNodeId.get(element);
    return nodeId ? this.bindings.get(nodeId) : undefined;
  }

  /**
   * Unregister a node
   */
  unregister(nodeId: string): void {
    const binding = this.bindings.get(nodeId);
    if (binding) {
      this.elementToNodeId.delete(binding.element);
      this.bindings.delete(nodeId);
    }
  }

  /**
   * Get all bindings
   */
  getAll(): NodeBinding[] {
    return Array.from(this.bindings.values());
  }

  /**
   * Clear all bindings
   */
  clear(): void {
    this.bindings.clear();
  }
}

/**
 * Manages constraints created from HTML declarations
 */
export class ConstraintRegistry {
  private constraints = new Map<string, { id: string; type: string; element: HTMLElement }>();
  private elementConstraints = new WeakMap<HTMLElement, Set<string>>();

  /**
   * Register a constraint
   */
  register(id: string, type: string, element: HTMLElement): void {
    this.constraints.set(id, { id, type, element });
    
    let set = this.elementConstraints.get(element);
    if (!set) {
      set = new Set();
      this.elementConstraints.set(element, set);
    }
    set.add(id);
  }

  /**
   * Get constraints for an element
   */
  getForElement(element: HTMLElement): string[] {
    const set = this.elementConstraints.get(element);
    return set ? Array.from(set) : [];
  }

  /**
   * Unregister a constraint
   */
  unregister(id: string): void {
    const constraint = this.constraints.get(id);
    if (constraint) {
      const set = this.elementConstraints.get(constraint.element);
      if (set) {
        set.delete(id);
      }
      this.constraints.delete(id);
    }
  }

  /**
   * Clear all constraints
   */
  clear(): void {
    this.constraints.clear();
  }
}

/**
 * Manages animation clips and their playback
 */
export class ClipRegistry {
  private clips = new Map<string, ClipV1>();
  private playbacks = new Map<string, ClipPlayback[]>(); // nodeId -> playbacks

  /**
   * Register a clip
   */
  registerClip(name: string, clip: ClipV1): void {
    this.clips.set(name, clip);
  }

  /**
   * Get a clip by name
   */
  getClip(name: string): ClipV1 | undefined {
    return this.clips.get(name);
  }

  /**
   * Load clips from a motion document
   */
  loadDocument(doc: MotionDocV1): void {
    if (doc.version !== 1) {
      throw new Error(`Unsupported motion document version: ${doc.version}`);
    }

    for (const [name, clip] of Object.entries(doc.clips)) {
      this.registerClip(name, clip);
    }
  }

  /**
   * Start playing a clip
   */
  play(nodeId: string, clipName: string, options?: { loop?: boolean; yoyo?: boolean }): void {
    const clip = this.clips.get(clipName);
    if (!clip) {
      console.warn(`Clip not found: ${clipName}`);
      return;
    }

    const playback: ClipPlayback = {
      clipName,
      startTime: performance.now() / 1000,
      paused: false,
      loop: options?.loop ?? clip.loop ?? false,
      yoyo: options?.yoyo ?? clip.yoyo ?? false,
    };

    let playbacks = this.playbacks.get(nodeId);
    if (!playbacks) {
      playbacks = [];
      this.playbacks.set(nodeId, playbacks);
    }
    playbacks.push(playback);
  }

  /**
   * Stop all playbacks for a node
   */
  stop(nodeId: string): void {
    this.playbacks.delete(nodeId);
  }

  /**
   * Get active playbacks for a node
   */
  getPlaybacks(nodeId: string): ClipPlayback[] {
    return this.playbacks.get(nodeId) || [];
  }

  /**
   * Update and clean up finished playbacks
   */
  update(currentTime: number, engine: Engine): void {
    for (const [nodeId, playbacks] of this.playbacks.entries()) {
      // Filter out finished non-looping clips
      const activePlaybacks = playbacks.filter((pb) => {
        const clip = this.clips.get(pb.clipName);
        if (!clip) return false;

        const elapsed = currentTime - pb.startTime;
        if (pb.loop) return true;
        return elapsed <= clip.duration;
      });

      if (activePlaybacks.length === 0) {
        this.playbacks.delete(nodeId);
      } else {
        this.playbacks.set(nodeId, activePlaybacks);
      }

      // Apply clip values
      for (const pb of activePlaybacks) {
        this.applyClipToNode(nodeId, pb, currentTime, engine);
      }
    }
  }

  /**
   * Apply clip values to a node
   */
  private applyClipToNode(nodeId: string, playback: ClipPlayback, currentTime: number, engine: Engine): void {
    const clip = this.clips.get(playback.clipName);
    if (!clip) return;

    let elapsed = currentTime - playback.startTime;
    
    // Handle looping
    if (playback.loop && elapsed > clip.duration) {
      elapsed = elapsed % clip.duration;
    }

    // Apply each track
    for (const track of clip.tracks) {
      // Find the appropriate keyframes
      const value = this.interpolateTrack(track, elapsed);
      if (value === null) continue;

      // Apply to the channel
      // Note: This is a simplified version - a full implementation would
      // need to resolve selectors and handle blend modes properly
      const node = engine.getNode(nodeId);
      if (node) {
        const channel = node.getChannel(track.channel);
        if (channel) {
          const blendMode = track.blend?.mode || "override";
          if (blendMode === "override") {
            channel.target = value;
          } else if (blendMode === "add") {
            channel.target += value;
          }
        }
      }
    }
  }

  /**
   * Interpolate a track value at a given time
   */
  private interpolateTrack(track: TrackV1, time: number): number | null {
    if (track.keyframes.length === 0) return null;
    if (track.keyframes.length === 1) {
      return this.parseKeyframeValue(track.keyframes[0].v);
    }

    // Find surrounding keyframes
    let prevKf = track.keyframes[0];
    let nextKf = track.keyframes[track.keyframes.length - 1];

    for (let i = 0; i < track.keyframes.length - 1; i++) {
      if (track.keyframes[i].t <= time && track.keyframes[i + 1].t >= time) {
        prevKf = track.keyframes[i];
        nextKf = track.keyframes[i + 1];
        break;
      }
    }

    // Linear interpolation for now
    const t0 = prevKf.t;
    const t1 = nextKf.t;
    const v0 = this.parseKeyframeValue(prevKf.v);
    const v1 = this.parseKeyframeValue(nextKf.v);

    if (t1 - t0 === 0) return v0;

    const t = (time - t0) / (t1 - t0);
    return v0 + (v1 - v0) * t;
  }

  /**
   * Parse a keyframe value to number
   */
  private parseKeyframeValue(v: number | string): number {
    if (typeof v === "number") return v;
    
    // Simple parsing - extract number from string
    const match = v.match(/(-?[\d.]+)/);
    return match ? parseFloat(match[1]) : 0;
  }

  /**
   * Clear all clips and playbacks
   */
  clear(): void {
    this.clips.clear();
    this.playbacks.clear();
  }
}
