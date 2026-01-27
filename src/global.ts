/**
 * Global API and auto-initialization for declarative mode
 */

import { DeclarativeBootstrap } from "./declarative/bootstrap";
import type { BootstrapOptions } from "./declarative/types";

declare global {
  interface Window {
    GlitchAnimate: {
      bootstrap: DeclarativeBootstrap | null;
      refresh(): void;
      setDebug(enabled: boolean): void;
      play(selectorOrId: string, clipName: string): void;
    };
  }
}

let bootstrap: DeclarativeBootstrap | null = null;

/**
 * Initialize the global API
 */
export function initGlobalAPI(options?: BootstrapOptions): void {
  if (bootstrap) {
    console.warn("[glitch-animate] Global API already initialized");
    return;
  }

  bootstrap = new DeclarativeBootstrap(options);

  // Expose global API
  window.GlitchAnimate = {
    bootstrap,
    refresh() {
      bootstrap?.refresh();
    },
    setDebug(enabled: boolean) {
      bootstrap?.setDebug(enabled);
    },
    play(selectorOrId: string, clipName: string) {
      bootstrap?.play(selectorOrId, clipName);
    },
  };

  // Auto-initialize on DOMContentLoaded
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      bootstrap?.init();
    });
  } else {
    // DOM already loaded
    bootstrap.init();
  }
}

// Auto-initialize if script is loaded directly (not as module import)
if (typeof window !== "undefined" && !window.GlitchAnimate) {
  // Check if we should auto-init (look for a data attribute on script tag)
  const currentScript = document.currentScript as HTMLScriptElement | null;
  if (currentScript && currentScript.hasAttribute("data-ga-auto-init")) {
    initGlobalAPI();
  }
}
