# V0.2 架构设计（提案）

> 目标：让绝大多数常规动效场景做到“只需在 HTML 中引入 script，即可生效；不需要写额外 JS”。
>
> 本文为 v0.2 预发布阶段的架构设计提案，允许破坏性变更。

## 1. 设计原则

1. **零代码默认**：默认脚本自动初始化，使用者通过 HTML/CSS 声明动效。
2. **声明式优先**：把“状态、目标值、约束、参数”尽量放在 CSS 变量中描述，利用浏览器的选择器与层叠系统。
3. **最小依赖**：运行时避免引入完整 CSS AST 解析器；优先使用 `getComputedStyle()`、`MutationObserver`、`requestAnimationFrame`、`matchMedia` 等原生能力。
4. **渐进增强**：可选能力（MutationObserver、CSS 变量输出、enter/exit、调试）默认关闭或轻量启用。
5. **可扩展**：约束、通道、解析器、渲染器、触发器可插拔；JSON 作为未来独立设计工具的中间格式。
6. **可访问性默认正确**：尊重 `prefers-reduced-motion`，可全局禁用或降级策略。

## 2. v0.2 范围与非目标

### 2.1 范围（必须）

- 自动初始化：`DOMContentLoaded` 扫描 + 可选 `MutationObserver` 支持动态插入/移除
- 声明式 API：
  - 通过 **CSS DSL（基于 CSS Variables）** 声明：通道绑定、通道类型、约束与生命周期
  - 通过 **class / data-state 等运行时状态** 切换状态（本质是触发 CSS 选择器变化）
- 支持三类 API 形态：
  1) 原生（CSS DSL + CSS 选择器）
  2) 预处理器（LESS / SASS 编译到原生）
  3) JSON（未来设计工具输入，编译/映射到原生）
- enter/exit：声明式入场与出场；出场支持“播放完成后再移除”
- 样式输出：`transform`/`opacity` 为主；可选把通道值写回 CSS variables（用于联动其他样式）
- 基础单位：`px / % / deg`（以及无单位 number）

### 2.2 非目标（v0.2 不强制）

- 不做完整关键帧时间轴系统
- 不做全面 CSS 属性物理化（只覆盖高价值通道）
- 不保证所有复杂布局（width/height/left/top）都能零成本支持（留扩展点）

## 3. 总体架构（在现有引擎之上新增 Declarative Runtime）

v0.1 已有核心引擎（Engine/Node/Channel/Constraint/Solver/Renderer）。v0.2 在此之上新增 **声明式运行时层**：

- **Declarative Runtime（新）**
  - 负责从 DOM/CSS “解析”出 Node/Channel/Constraint/State
  - 负责自动初始化、生命周期、状态变化监听与 enter/exit
  - 负责把解析到的目标值写入 Engine
- **Core / Constraints / Solvers / Renderers（复用现有）**
  - 负责物理求解与输出

### 3.1 模块划分（建议目录）

> 仅为实现建议，预发布可调整。

- `src/declarative/bootstrap/`
  - 自动初始化入口（IIFE/auto bundle）
  - 全局配置解析（script 标签属性 / meta 标签）
- `src/declarative/scanner/`
  - DOM 扫描：按选择器收集候选元素
  - 辅助元素（anchor/track）的注册
- `src/declarative/style/`
  - `getComputedStyle` 读取与缓存
  - CSS variable 解析（数值/单位/列表/字符串）
- `src/declarative/model/`
  - 运行时声明模型：`DeclNode`, `DeclChannel`, `DeclConstraint`, `DeclLifecycle`
- `src/declarative/adapter/`
  - DOM/属性变更监听（MutationObserver）
  - `prefers-reduced-motion` 监听
  - `resize` / `scroll` 等环境变化监听（可选）
- `src/declarative/enter-exit/`
  - 入场初始化策略
  - 出场拦截与延迟移除
- `src/declarative/debug/`（可选）
  - 开发调试输出、错误提示、性能统计

## 4. 数据流与生命周期

### 4.1 启动与自动初始化

1. **Bootstrap**：在 `DOMContentLoaded` 时触发 `scan()`；可选启用 `MutationObserver` 用于动态增删与属性变化。
2. **Scan（DOM 扫描）**：找到动画元素（例如默认 `.ga`），并解析每个元素的 Native API 变量（角色、目标、motion、约束、bind）。
3. **Build（构建运行时模型）**：为元素创建 `Node/Channel`，并根据 DSL 创建/更新约束（follow/bounds/snap 等）。
4. **Run（驱动 Engine）**：复用 Engine 的 `requestAnimationFrame` 循环，逐帧求解并通过渲染器写回 DOM。

### 4.2 状态变化（无 JS）

核心思路：**状态就是 CSS 选择器切换**（class/data-\* 改变 → computed style 改变 → 目标值改变）。

- 当检测到元素的运行时状态变化（典型是 `class` / `data-state` / `style`）：
  - 重新读取该元素的 Native API 变量（角色/目标/motion/约束/bind）
  - 将新的目标值写入 Node 的通道 target
  - 生命周期以“状态选择器驱动”的方式体现（例如 `.on-enter`/`.on-exit` 状态下提供不同目标值）

### 4.3 enter（入场）

- 触发条件（建议）：
  - 元素首次被扫描注册
  - 或元素状态切换命中 enter 规则（由 CSS DSL 定义）
- 行为：
  - 将通道 **initial value** 初始化为当前 computed style 对应的值（或渲染器默认值）
  - 将通道 **target** 设为当前状态下的目标变量（例如 `--transform`/`--opacity`）解析结果

### 4.4 exit（出场与延迟移除）

- 触发条件（建议二选一或同时支持）：
  1. 元素进入“退出状态”（例如 class 变为 `.on-exit` 或 `.is-leaving`），其 CSS 在该状态下声明退出目标
  2. （进阶）元素被从 DOM 移除（MutationObserver 观察到 remove），库选择拦截并延迟移除（需要回插/占位策略）
- 行为：
  - 退出时将 target 切到退出状态下的目标（例如 `.on-exit { --transform: ... }`）
  - 进入“待移除队列”，当满足结束条件（所有通道睡眠/达到阈值/超时）后执行真正移除

> 注意：拦截 DOM remove 并延迟移除需要“占位/回插”策略（详见开发文档）。v0.2 允许先实现“退出状态驱动 + 延迟 remove（由库执行）”，再扩展到拦截 remove。

## 5. 声明解析策略（轻量实现）

### 5.1 不解析 CSS 文本，解析 computed 值

- 运行时只关心每个元素的 **computed style** 中的少量 Native API 变量值
- 这样可以天然支持：
  - 任意 CSS 选择器（class、属性、层级、媒体查询等）
  - 层叠、继承与主题变量

在 Native API 方案中：

- `--ga` 用于声明元素角色（例如 `element`/`none`）。
- `--<prop>-motion` 用于声明某个目标属性的动画模型。
- `--<channel>-constraint` 用于声明通道约束（如 `bounds(...)`）。
- `--<prop>-bind` 用于将属性目标表示为表达式（可选）。

### 5.2 值类型与单位

建议支持以下值类型：

- **number**：`0`, `1.25`
- **length**：`12px`, `-8px`, `50%`
- **angle**：`45deg`, `-90deg`
- **list**：`".anchor" 12px -8px`（用于约束参数）
- **string**：CSS 字符串（用于 selector/function ref）

单位换算策略（建议）：

- `px`：直接使用数值
- `%`：
  - 对平移 x/y：默认以元素自身 box 或父容器为基准（由配置决定）
  - v0.2 允许先仅支持“以元素自身 bounding box”为基准并提供扩展点
- `deg`：内部统一转为弧度或保留 deg（由 renderer 约定）；建议内部存 rad，输出时按现有 DOMRenderer 行为

### 5.3 通道与约束的最小集合

- 通道（建议内置）：`x`, `y`, `rotate`, `scale`, `scaleX`, `scaleY`, `opacity`
- 约束（复用现有）：`follow`, `bounds`, `snap`

## 6. 配置与可访问性

### 6.1 全局配置来源（无 JS）

建议优先支持“零 JS 配置”：

- `meta` 标签，例如：`<meta name="glitch-animate" content="selector=.ga; observe=1; reducedMotion=respect">`

可选（实现阶段再定）：

- 全局对象配置：`globalThis.GlitchAnimate = { ... }`

### 6.2 prefers-reduced-motion

默认策略：

- `prefers-reduced-motion: reduce` 时：
  - 方案 A（推荐）：将所有通道 `snapToTarget()`，直接跳到目标值
  - 方案 B：降低刚度、增加阻尼、减少子步（更“慢”但仍动画）

并支持全局覆盖：`reducedMotion=always|never|respect`。

## 7. 性能与稳定性

### 7.1 性能关键点

- 控制 `getComputedStyle` 的调用频率：
  - 默认只在初始化、属性变化、环境变化时读取
  - 提供 `mode=always` 调试模式：每帧读取（便于排查样式联动问题）
- 只读取一小组“白名单变量”（例如 `--ga`、`--ga-drag`、`--transform`、`--transform-motion`、`--x-constraint` 等）
- 只写入 `transform`/`opacity`（与现有 DOMRenderer 一致）
- sleep：复用现有 Node/Channel sleeping 机制

### 7.2 数值稳定

复用 v0.1 引擎策略：dt 夹断 + 子步 + vmax + epsilon。

## 8. 扩展点

- **通道扩展**：注册新通道名与单位类型（例如 `blur`, `hue`）
- **约束扩展**：从声明模型映射到 `Constraint` 实例
- **值解析扩展**：为 CSS var 增加自定义语法（例如路径、表达式）
- **渲染扩展**：替换 Renderer（SVG / Canvas / WebGL 未来版本）
- **触发器扩展**：viewport / intersection / attribute-change 触发（v0.3+ 可加强）

## 9. 失败模式与降级

- 解析失败（非法单位/selector 找不到）：
  - 默认忽略该声明并在 debug 模式输出警告
- 元素未找到 anchor：
  - follow 约束不生效，但仍可做自身通道动画
- reduced-motion：
  - 直接跳目标或降级参数

---

下一步：在 [V0.2 API 设计](./api.md) 中定义 Native API 的变量命名规则与解析边界，并在开发文档中给出实现路线与坑位处理。
