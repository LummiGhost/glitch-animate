import type { Renderer } from "../core/types";
import type { Engine } from "../core/engine";

export class DOMRenderer implements Renderer {
  prepare(engine: Engine): void {
    for (const node of engine.nodes.values()) {
      if (!node.element) continue;
      node.element.style.willChange = "transform, opacity";
    }
  }

  render(engine: Engine): void {
    for (const node of engine.nodes.values()) {
      const el = node.element;
      if (!el) continue;

      const x = node.getChannel("x").value;
      const y = node.getChannel("y").value;
      const scaleX = node.getChannel("scaleX").value;
      const scaleY = node.getChannel("scaleY").value;
      const rotate = node.getChannel("rotate").value;
      const opacity = node.getChannel("opacity").value;

      el.style.transform = `translate(${x}px, ${y}px) rotate(${rotate}rad) scale(${scaleX}, ${scaleY})`;
      el.style.opacity = String(opacity);
    }
  }
}
