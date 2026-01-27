/**
 * Bootstrap - auto-initialization system for declarative API
 */

import { Engine } from "../core/engine";
import { bounds } from "../constraints/bounds";
import { follow } from "../constraints/follow";
import { snap } from "../constraints/snap";
import { NodeRegistry, ConstraintRegistry, ClipRegistry } from "./registry";
import {
  findAnimatedElements,
  findMotionScripts,
  getNodeId,
  getChannels,
  getState,
  getConstraintSpecs,
} from "./scanner";
import {
  parseCSSVariable,
  parseChannelParams,
  getDefaultChannelBinding,
  parseChannelBindings,
} from "./parser";
import type { BootstrapOptions, NodeBinding, MotionDocV1, ConstraintSpec } from "./types";

/**
 * Main declarative bootstrap class
 */
export class DeclarativeBootstrap {
  private engine: Engine;
  private nodeRegistry: NodeRegistry;
  private constraintRegistry: ConstraintRegistry;
  private clipRegistry: ClipRegistry;
  private options: Required<BootstrapOptions>;
  private observer: MutationObserver | null = null;
  private stateObservers = new Map<HTMLElement, MutationObserver>();
  private rafId: number | null = null;

  constructor(options: BootstrapOptions = {}) {
    this.options = {
      observeDynamicContent: options.observeDynamicContent ?? false,
      debug: options.debug ?? false,
      respectReducedMotion: options.respectReducedMotion ?? true,
      disabled: options.disabled ?? false,
      engine: options.engine ?? {},
    };

    // Check for reduced motion preference
    if (this.options.respectReducedMotion && this.prefersReducedMotion()) {
      this.options.disabled = true;
      if (this.options.debug) {
        console.log("[glitch-animate] Disabled due to prefers-reduced-motion");
      }
    }

    // Initialize engine
    this.engine = new Engine({
      substeps: this.options.engine.substeps ?? 3,
      dtClamp: this.options.engine.dtClamp ?? 0.033,
      iterations: this.options.engine.iterations ?? 2,
      solverType: this.options.engine.solverType ?? "force",
    });

    this.nodeRegistry = new NodeRegistry();
    this.constraintRegistry = new ConstraintRegistry();
    this.clipRegistry = new ClipRegistry();
  }

  /**
   * Initialize the declarative system
   */
  init(): void {
    if (this.options.disabled) {
      if (this.options.debug) {
        console.log("[glitch-animate] Initialization skipped (disabled)");
      }
      return;
    }

    if (this.options.debug) {
      console.log("[glitch-animate] Initializing declarative system");
    }

    // Load motion documents
    this.loadMotionDocuments();

    // Scan and setup nodes
    this.scanAndSetup();

    // Setup mutation observer if enabled
    if (this.options.observeDynamicContent) {
      this.setupMutationObserver();
    }

    // Start engine
    if (!this.options.disabled) {
      this.engine.start();
      this.startUpdateLoop();
    }

    if (this.options.debug) {
      console.log("[glitch-animate] Initialized successfully");
    }
  }

  /**
   * Refresh - rescan DOM and rebuild bindings
   */
  refresh(): void {
    if (this.options.debug) {
      console.log("[glitch-animate] Refreshing");
    }

    this.scanAndSetup();
  }

  /**
   * Check if user prefers reduced motion
   */
  private prefersReducedMotion(): boolean {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /**
   * Load motion documents from inline scripts
   */
  private loadMotionDocuments(): void {
    const scripts = findMotionScripts();
    
    for (const scriptContent of scripts) {
      try {
        const doc = JSON.parse(scriptContent) as MotionDocV1;
        this.clipRegistry.loadDocument(doc);
        
        if (this.options.debug) {
          console.log("[glitch-animate] Loaded motion document:", doc);
        }
      } catch (err) {
        console.warn("[glitch-animate] Failed to parse motion document:", err);
      }
    }
  }

  /**
   * Scan DOM and setup all nodes and constraints
   */
  private scanAndSetup(): void {
    const elements = findAnimatedElements();

    for (const element of elements) {
      this.setupNode(element);
    }

    // Setup constraints after all nodes are registered
    for (const element of elements) {
      this.setupConstraints(element);
    }
  }

  /**
   * Setup a single node from an element
   */
  private setupNode(element: HTMLElement): void {
    const nodeId = getNodeId(element);
    
    // Skip if already registered
    if (this.nodeRegistry.getById(nodeId)) {
      return;
    }

    const channels = getChannels(element);
    const channelBindings = new Map<string, string>();

    // Parse custom bindings or use defaults
    const bindAttr = element.getAttribute("data-ga-bind");
    if (bindAttr) {
      const customBindings = parseChannelBindings(bindAttr);
      for (const channel of channels) {
        channelBindings.set(
          channel,
          customBindings.get(channel) || getDefaultChannelBinding(channel)
        );
      }
    } else {
      for (const channel of channels) {
        channelBindings.set(channel, getDefaultChannelBinding(channel));
      }
    }

    // Create binding
    const binding: NodeBinding = {
      nodeId,
      element,
      channels: new Set(channels),
      channelBindings,
    };

    this.nodeRegistry.register(binding);

    // Register with engine
    const initialPose: Record<string, number> = {};
    for (const channel of channels) {
      const varName = channelBindings.get(channel)!;
      const value = parseCSSVariable(element, varName);
      initialPose[channel] = value?.value ?? 0;
    }

    this.engine.registerNode({
      id: nodeId,
      element,
      initialPose,
    });

    // Set initial state if specified
    const state = getState(element);
    if (state) {
      this.applyState(element, state);
    }

    // Setup state observer
    this.setupStateObserver(element);

    if (this.options.debug) {
      console.log(`[glitch-animate] Setup node: ${nodeId}`, binding);
    }
  }

  /**
   * Apply CSS state targets to a node
   */
  private applyState(element: HTMLElement, state: string): void {
    const binding = this.nodeRegistry.getByElement(element);
    if (!binding) return;

    const targets: Record<string, number> = {};
    
    for (const channel of binding.channels) {
      const varName = binding.channelBindings.get(channel);
      if (!varName) continue;

      const value = parseCSSVariable(element, varName);
      if (value) {
        targets[channel] = value.value;
      }

      // Also update channel params if specified
      const params = parseChannelParams(element, channel);
      const node = this.engine.getNode(binding.nodeId);
      if (node && params) {
        const ch = node.getChannel(channel);
        if (ch) {
          if (params.stiffness !== undefined) {
            ch.params.stiffness = params.stiffness;
          }
          if (params.damping !== undefined) {
            ch.params.damping = params.damping;
          }
        }
      }
    }

    // Define state in engine
    this.engine.defineState(binding.nodeId, state, targets);
    this.engine.setState(binding.nodeId, state);

    if (this.options.debug) {
      console.log(`[glitch-animate] Applied state "${state}" to ${binding.nodeId}:`, targets);
    }
  }

  /**
   * Setup state observer for an element
   */
  private setupStateObserver(element: HTMLElement): void {
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "attributes" && mutation.attributeName === "data-ga-state") {
          const state = getState(element);
          if (state) {
            this.applyState(element, state);
          }
        }
      }
    });

    observer.observe(element, {
      attributes: true,
      attributeFilter: ["data-ga-state"],
    });

    this.stateObservers.set(element, observer);
  }

  /**
   * Setup constraints for an element
   */
  private setupConstraints(element: HTMLElement): void {
    const binding = this.nodeRegistry.getByElement(element);
    if (!binding) return;

    const specs = getConstraintSpecs(element);

    for (const spec of specs) {
      this.createConstraint(binding, spec);
    }
  }

  /**
   * Create a constraint from a spec
   */
  private createConstraint(binding: NodeBinding, spec: ConstraintSpec): void {
    const constraintId = `${binding.nodeId}-${spec.type}-${Math.random().toString(36).substring(2, 11)}`;

    try {
      if (spec.type === "follow") {
        const rules = spec.data.rules as Array<{ channel: string; ref: string; offset: number }>;
        for (const rule of rules) {
          // Parse reference: #nodeId.channel
          const refMatch = rule.ref.match(/^#([\w-]+)\.([\w-]+)$/);
          if (!refMatch) {
            console.warn(`[glitch-animate] Invalid follow reference: ${rule.ref}`);
            continue;
          }

          const [, refNodeId, refChannel] = refMatch;
          const localChannel = `${binding.nodeId}.${rule.channel}`;
          const remoteChannel = `${refNodeId}.${refChannel}`;

          this.engine.addConstraint(
            follow({
              a: localChannel,
              b: remoteChannel,
              offset: rule.offset,
              kC: 650,
              cC: 70,
            })
          );
        }
      } else if (spec.type === "bounds") {
        const channels = spec.data.channels as string[];
        for (const channel of channels) {
          const channelRef = `${binding.nodeId}.${channel}`;
          
          // Get bounds from CSS variables
          const minVar = `--ga-bounds-${channel}-min`;
          const maxVar = `--ga-bounds-${channel}-max`;
          const minVal = parseCSSVariable(binding.element, minVar);
          const maxVal = parseCSSVariable(binding.element, maxVar);

          this.engine.addConstraint(
            bounds({
              ch: channelRef,
              min: minVal?.value ?? 0,
              max: maxVal?.value ?? 1000,
              mode: "soft",
              kC: 1200,
              cC: 110,
            })
          );
        }
      } else if (spec.type === "snap") {
        const specs = spec.data.specs as Array<{ channel: string; points: number[] }>;
        for (const snapSpec of specs) {
          const channelRef = `${binding.nodeId}.${snapSpec.channel}`;
          
          this.engine.addConstraint(
            snap({
              ch: channelRef,
              points: snapSpec.points,
              radius: 10,
              strength: 1600,
              cC: 120,
            })
          );
        }
      }

      this.constraintRegistry.register(constraintId, spec.type, binding.element);

      if (this.options.debug) {
        console.log(`[glitch-animate] Created constraint: ${constraintId}`, spec);
      }
    } catch (err) {
      console.warn(`[glitch-animate] Failed to create constraint:`, err);
    }
  }

  /**
   * Setup mutation observer for dynamic content
   */
  private setupMutationObserver(): void {
    this.observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        // Handle added nodes
        for (const node of mutation.addedNodes) {
          if (node instanceof HTMLElement) {
            if (node.hasAttribute("data-ga")) {
              this.setupNode(node);
              this.setupConstraints(node);
            }
            // Check descendants
            const children = node.querySelectorAll("[data-ga]");
            for (const child of children) {
              if (child instanceof HTMLElement) {
                this.setupNode(child);
                this.setupConstraints(child);
              }
            }
          }
        }

        // Handle removed nodes
        for (const node of mutation.removedNodes) {
          if (node instanceof HTMLElement) {
            const binding = this.nodeRegistry.getByElement(node);
            if (binding) {
              // Clean up state observer
              const observer = this.stateObservers.get(node);
              if (observer) {
                observer.disconnect();
                this.stateObservers.delete(node);
              }
              
              // Unregister from registry
              this.nodeRegistry.unregister(binding.nodeId);
              
              // Note: Engine node cleanup would require engine.removeNode() API
              // which is not yet implemented. For now, the node will remain in
              // the engine but won't receive updates from the declarative system.
            }
          }
        }
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    if (this.options.debug) {
      console.log("[glitch-animate] MutationObserver enabled");
    }
  }

  /**
   * Start update loop for clip playback
   */
  private startUpdateLoop(): void {
    const update = (time: number) => {
      const currentTime = time / 1000;
      this.clipRegistry.update(currentTime, this.engine);
      this.rafId = requestAnimationFrame(update);
    };

    this.rafId = requestAnimationFrame(update);
  }

  /**
   * Stop the system
   */
  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    this.engine.stop();

    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    for (const observer of this.stateObservers.values()) {
      observer.disconnect();
    }
    this.stateObservers.clear();

    if (this.options.debug) {
      console.log("[glitch-animate] Stopped");
    }
  }

  /**
   * Get the engine instance
   */
  getEngine(): Engine {
    return this.engine;
  }

  /**
   * Get the clip registry
   */
  getClipRegistry(): ClipRegistry {
    return this.clipRegistry;
  }

  /**
   * Play a clip
   */
  play(selectorOrId: string, clipName: string): void {
    const element = document.querySelector(selectorOrId) as HTMLElement;
    if (!element) {
      console.warn(`[glitch-animate] Element not found: ${selectorOrId}`);
      return;
    }

    const binding = this.nodeRegistry.getByElement(element);
    if (!binding) {
      console.warn(`[glitch-animate] Node not registered: ${selectorOrId}`);
      return;
    }

    this.clipRegistry.play(binding.nodeId, clipName);

    if (this.options.debug) {
      console.log(`[glitch-animate] Playing clip "${clipName}" on ${binding.nodeId}`);
    }
  }

  /**
   * Enable debug mode
   */
  setDebug(enabled: boolean): void {
    this.options.debug = enabled;
  }
}
