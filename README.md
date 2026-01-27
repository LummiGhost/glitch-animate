# glitch-animate

A constraint-based, physics-driven animation system for the web.

## Features

**V0.1 - Imperative API**
- Physics-based spring animations
- Channel system for independent properties
- Constraint solver (follow, bounds, snap)
- DOM renderer with transform/opacity
- Pointer drag interaction

**V0.2 - Declarative API (New!)**
- Zero-code animation via HTML + CSS
- State-driven with `data-ga-state`
- Declarative constraints
- Auto-initialization
- Respects `prefers-reduced-motion`

## Quick Start

### V0.2 Declarative (Recommended)

```html
<div data-ga data-ga-id="card" data-ga-state="idle">Card</div>

<style>
  [data-ga-id="card"] { --ga-x: 50px; --ga-opacity: 0.5; }
  [data-ga-id="card"][data-ga-state="active"] { --ga-x: 200px; --ga-opacity: 1; }
</style>

<script type="module">
  import { initGlobalAPI } from 'glitch-animate';
  initGlobalAPI();
</script>
```

See [V0.2 User Guide](./doc/user/v0.2-guide.md) for details.

## Development

- Install: `npm install`
- Dev demo: `npm run dev`
- Typecheck: `npm run typecheck`
- Test: `npm test`
- Build demo: `npm run build`

## Docs

See [doc/develop/develop-document.md](doc/develop/develop-document.md) and [doc/develop/api-and-struct.md](doc/develop/api-and-struct.md).

## License

This project is licensed under the Apache License 2.0 - see the [LICENSE](LICENSE) file for details.
