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
- 设计文档（提案）：
    - Architecture: ./v0.2/architecture.md
    - API: ./v0.2/api.md
    - Develop: ./v0.2/develop.md
- 自动初始化：DOMContentLoaded 扫描 + 可选 MutationObserver（支持动态插入/移除）
- Auto init: DOMContentLoaded scan + optional MutationObserver (dynamic add/remove)
- 声明式 API：从 CSS 声明 约束、过渡行为、不同状态下的目标值（直接识别 CSS 样式中的变量作为目标值）（自定义 CSS variables + 自定义选择器）
- Declarative API: declare constraints, transition behaviors, target values for different states via CSS (use custom CSS variables + selectors)
- 支持 LESS 和 SASS 预处理器
- Support LESS and SASS preprocessors
- 通过修改 HTML class 属性或自定义的 data-* 属性切换状态
- State switching via HTML class attribute or custom data-* attributes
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
