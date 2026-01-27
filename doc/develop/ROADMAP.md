# Roadmap

## MVP V0.1

- Channel + integrator (semi-implicit Euler)
- Engine loop with deterministic `step(dt)`
- Force-based constraints solver
- DOM renderer (transform + opacity)
- Constraints: follow, bounds (soft), snap
- Pointer drag adapter

## V0.2

- 支持从 HTML 标签中获取状态、值、约束条件等
- support get state, value, constraints etc. from HTML tags
- 更易用的 API 来定义约束条件
- Friendly API for defining constraints
- 更丰富的 demo 示例
- More demo examples
- 基础文档完善
- Basic documentation improvement

## V0.3

- 提供更多补间函数支持
    - 线性缓入缓出函数（一次、二次、三次、四次），可指定在多长时间内完成补间
- More easing functions support
    - Linear ease-in/ease-out (1st, 2nd, 3rd, 4th), with duration specification
- 支持定时器控制
- Timer control support
- 支持循环动画、LFO 功能
- Looping animations, LFO support

## V0.4

- 支持更多控制目标
    - Canvas 2D context
    - SVG elements
    - WebGL context
    - Three.js objects
- Support more target types
    - Canvas 2D context
    - SVG elements
    - WebGL context
    - Three.js objects
- 支持更多跟踪目标
    - 滚动位置
    - 元素尺寸变化
    - 视口尺寸变化
- More tracking targets
    - Scroll position
    - Element size changes
    - Viewport size changes

## Future Plans

- More constraints: align, distance, ratio
- Sleep optimization and frame stats
- Basic overlay/devtools
- CSS variables / style parsing
