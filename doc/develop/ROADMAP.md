# Roadmap

## MVP V0.1

- Channel + integrator (semi-implicit Euler)
- Engine loop with deterministic `step(dt)`
- Force-based constraints solver
- DOM renderer (transform + opacity)
- Constraints: follow, bounds (soft), snap
- Pointer drag adapter

## V0.2

- 方向：轻量、易用、声明式（script 引入即可，默认不需要写 JS）
- Direction: lightweight, easy, declarative (script-only, no JS required by default)
- 自动初始化：DOMContentLoaded 扫描 + 可选 MutationObserver（支持动态插入/移除）
- Auto init: DOMContentLoaded scan + optional MutationObserver (dynamic add/remove)
- 从 HTML/CSS 标签声明 state / target value / constraints（data-* / 自定义属性）
- Declare state / target value / constraints from HTML (data-* / custom attributes)
- CSS/LESS DSL：用 selector + CSS variables 声明状态目标值与参数
- CSS/LESS DSL: use selectors + CSS variables to declare targets and params
- JSON motion 通道：导入外部设计工具的 keyframes/clips 并绑定到通道
- JSON motion channel: import keyframes/clips from design tools and bind to channels
- 状态切换：通过修改属性触发（例如 data-state），可配置过渡行为
- State switching: triggered by attribute changes (e.g. data-state), configurable transitions
- 入场/出场：声明 enter/exit 动画；出场支持“延迟移除/播放完成再移除”
- Enter/exit: declarative enter/exit; exit can delay removal until animation completes
- 辅助元素/标签：提供不可见 anchor/track 元素，其他元素可 follow/snap 到其通道
- Helper elements/tags: invisible anchor/track elements, others can follow/snap to their channels
- 样式解析与输出增强：transform / opacity + CSS variables（可选），基础单位处理（px/%/deg）
- Style parsing/output: transform/opacity + optional CSS variables, basic units (px/%/deg)
- 可访问性：默认尊重 prefers-reduced-motion，支持全局禁用/降级策略
- Accessibility: respect prefers-reduced-motion, global disable/degrade options
- 更丰富的 demo 示例 + 基础文档完善（以“复制一段 HTML 就能跑”为目标）
- More demos + docs (goal: works by copying a snippet of HTML)

## V0.3

- 声明式编排能力：延迟/并行/序列（不依赖 JS 初始化）
- Declarative orchestration: delay/parallel/sequence (no JS initialization required)
- 更多补间函数支持（可选）：线性缓入缓出（一次、二次、三次、四次），支持 duration
- More easing (optional): linear ease-in/ease-out (1st-4th) with duration
- 定时器与触发器（轻量）：interval/timeout、基于属性变化/元素进入视口触发（可选）
- Timers & triggers (light): interval/timeout, attribute-change / in-viewport triggers (optional)
- 循环动画、yoyo、LFO（以声明式参数暴露）
- Looping, yoyo, LFO (exposed via declarative params)
- 可选 JS 扩展点：仅用于复杂自定义 easing/表达式，不影响默认零代码使用
- Optional JS extension points: for advanced easing/expressions, without impacting zero-code usage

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
- Minimal debug overlay (opt-in)
- CSS variables / style parsing
