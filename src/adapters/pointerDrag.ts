import type { Engine } from "../core/engine";

export interface DragOptions {
  mode: "target" | "force";
  pickOffset?: boolean;
  pointerCapture?: boolean;
  forceK?: number;
  forceC?: number;
}

function getLocalXY(el: HTMLElement, clientX: number, clientY: number): { x: number; y: number } {
  const parent = el.parentElement;
  const rect = (parent ?? el).getBoundingClientRect();
  return { x: clientX - rect.left, y: clientY - rect.top };
}

export function attachPointerDrag(engine: Engine, nodeId: string, opts: DragOptions): () => void {
  const node = engine.getNode(nodeId);
  const el = node.element;
  if (!el) throw new Error(`Node has no element: ${nodeId}`);

  const mode = opts.mode;
  const pickOffset = opts.pickOffset ?? true;
  const pointerCapture = opts.pointerCapture ?? true;
  const forceK = opts.forceK ?? 1200;
  const forceC = opts.forceC ?? 120;

  let dragging = false;
  let offX = 0;
  let offY = 0;

  const onDown = (e: PointerEvent) => {
    dragging = true;

    if (pointerCapture) {
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    const p = getLocalXY(el, e.clientX, e.clientY);
    if (pickOffset) {
      offX = node.getChannel("x").value - p.x;
      offY = node.getChannel("y").value - p.y;
    } else {
      offX = 0;
      offY = 0;
    }

    node.wake();
  };

  const onMove = (e: PointerEvent) => {
    if (!dragging) return;

    const p = getLocalXY(el, e.clientX, e.clientY);
    const x = p.x + offX;
    const y = p.y + offY;

    if (mode === "target") {
      engine.overrideTarget(nodeId, { x, y });
      return;
    }

    const chX = node.getChannel("x");
    const chY = node.getChannel("y");

    const ex = x - chX.value;
    const ey = y - chY.value;

    chX.externalForce = forceK * ex - forceC * chX.v;
    chY.externalForce = forceK * ey - forceC * chY.v;

    node.wake();
  };

  const onUp = () => {
    if (!dragging) return;
    dragging = false;

    if (mode === "target") {
      const state = node.currentState;
      if (state) engine.setState(nodeId, state, { merge: true });
    }
  };

  el.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  return () => {
    el.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  };
}
