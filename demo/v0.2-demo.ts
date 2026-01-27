/**
 * V0.2 Demo - Declarative API showcase
 */

import { initGlobalAPI } from "../src/global";

// Initialize the declarative system
initGlobalAPI({
  debug: true,
  respectReducedMotion: true,
  observeDynamicContent: false,
});

// Wait for initialization
setTimeout(() => {
  const btnToggleState = document.getElementById("btn-toggle-state");
  const btnToggleVisibility = document.getElementById("btn-toggle-visibility");
  const btnDebug = document.getElementById("btn-debug");

  const cardA = document.querySelector('[data-ga-id="card-a"]') as HTMLElement;
  const cardC = document.querySelector('[data-ga-id="card-c"]') as HTMLElement;

  let focusState = false;
  let visibilityState = true;
  let debugEnabled = true;

  // Toggle focus state
  btnToggleState?.addEventListener("click", () => {
    focusState = !focusState;
    
    // Update state attribute - the declarative system will react automatically
    cardA?.setAttribute("data-ga-state", focusState ? "focus" : "idle");
    
    // Also update card B
    const cardB = document.querySelector('[data-ga-id="card-b"]') as HTMLElement;
    cardB?.setAttribute("data-ga-state", focusState ? "focus" : "idle");
  });

  // Toggle visibility
  btnToggleVisibility?.addEventListener("click", () => {
    visibilityState = !visibilityState;
    cardC?.setAttribute("data-ga-state", visibilityState ? "visible" : "hidden");
  });

  // Toggle debug mode
  btnDebug?.addEventListener("click", () => {
    debugEnabled = !debugEnabled;
    window.GlitchAnimate.setDebug(debugEnabled);
  });

  console.log("[V0.2 Demo] Ready! Try toggling states and watch the smooth physics-based animations.");
  console.log("[V0.2 Demo] Card B follows Card A with an offset constraint.");
  console.log("[V0.2 Demo] All animation targets are defined purely in CSS!");
}, 100);
