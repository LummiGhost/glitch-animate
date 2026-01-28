# V0.2 开发文档（落地指南）

本文面向贡献者：如何把 v0.2 的“声明式（零 JS 默认）”能力落到代码里。

## 1. 目标与验收

### 1.1 用户侧验收（必须）

- 用户只需：
  1) `script` 引入库（或 Vite demo 引入构建产物）
  2) 在 HTML 上用 class / data-state 表达状态（例如加上 `.ga` 类、`.is-hover` 状态类）
  3) 在 CSS 写 Native API 变量（例如 `--ga`、`--transform`、`--transform-motion`、`--x-constraint`）
  
  即可看到动画效果。
- 用户切换状态只需改 class / data-\*（由业务/框架做），库能自动更新目标值。

### 1.2 开发侧验收（建议）

- 不引入大型第三方依赖（例如完整 CSS parser）
- 大多数场景不需要每帧 `getComputedStyle`
- MutationObserver 关闭时仍能工作（至少 DOMContentLoaded 扫描）

## 2. 技术选型（v0.2）

- 样式来源：`getComputedStyle(element)`
- 变化监听：
  - `DOMContentLoaded`（必选）
  - `MutationObserver`（可选）
- 动画驱动：复用现有 `Engine.start()` 的 RAF 循环
- reduced motion：`matchMedia('(prefers-reduced-motion: reduce)')`
- 单位处理：轻量 parser（number/px/%/deg）

## 3. 建议实现路径（按里程碑）

### Milestone A：最小可用（零 JS）

1. **元素识别**：实现 `scan(root=document)`，默认找到 `.ga`（并允许未来通过配置覆盖 selector）。
1. **角色过滤**：读取 `--ga`，仅处理 `--ga: element` 的元素（并允许 `--ga: none` 显式排除）。
1. **目标解析**：读取目标变量（v0.2 最小：`--transform` 与 `--opacity`），从中解析出通道目标（例如 x/y/rotate/scale）。
1. **motion 解析**：读取 `--transform-motion`（v0.2 最小：`spring(...)`），为通道配置动力学参数。
1. **Node 构建**：为每个元素注册 Node，并把通道目标写入 `Node.overrideTarget`。
1. **渲染**：复用 `DOMRenderer`。

验收：

- 写一段 HTML + CSS，元素会动。

### Milestone B：状态切换（class/data-*）

1. 启用 `MutationObserver`（默认可关闭）。
1. 监听 attribute changes：`class`, `style`, `data-*`（可按前缀过滤）。
1. 当变化发生：重新读取该元素的相关变量（角色/目标/motion/约束/bind），更新 targets。

验收：

- 改 class（例如 `.is-hover`）后动效自动切换。

### Milestone C：约束（follow/bounds/snap）

1. 定义声明到约束实例的映射：解析 `--x-constraint` / `--y-constraint`（以及未来的 `--rotate-constraint` 等），生成 `bounds/snap/...` 等 Constraint。
1. 约束引用解析：若约束需要 selector（例如 `face-to(#handler, ...)`），默认在 `document` 范围内查找；找到目标元素后获取其 Node/channel ref。

验收：

- follower 跟随 anchor；bounds 限制范围；snap 在接近时吸附。

### Milestone D：enter/exit + 延迟移除

#### enter

v0.2 的 Native API 推荐将 enter 视为“初始状态”问题：

- 触发：元素首次被扫描注册
- 行为：读取当前 computed style 下的目标变量（例如 `--transform`），作为初始 target；并按 `--*-motion` 初始化通道参数

> 若需要“入场前初始值”再过渡到目标值，建议通过业务在同一帧/下一帧切换 class（例如从 `.on-enter` 到默认状态）来完成。

#### exit

v0.2 推荐实现“退出状态驱动”方案（不依赖函数名变量）：

- 用户切换 class 到 `.on-exit`（或 `data-state="leaving"`），其 CSS 在该状态下提供退出目标（例如 `--transform: ...`）
- 库检测到状态变化后刷新目标；达到结束条件后，由业务或库执行 remove（两者择一，先实现易落地方案）

结束条件（建议可配置）：

- all channels sleeping
- 或距离目标 < epsilon 且速度 < eps
- 或超时（例如 500ms/1s 兜底）

> 进阶：拦截 DOM remove 需要“回插节点”与对外事件协调，复杂度较高；可在 v0.2 后半段再做。

## 4. 声明解析细节

### 4.1 只读取一小组“白名单变量”

建议建立一个“读取列表”，避免扫描所有 computed styles。最小集合建议包括：

- 角色与交互：`--ga`、`--ga-drag`
- 目标：`--transform`、`--opacity`（后续可扩展 `--color` 等）
- motion：`--transform-motion`（以及未来的 `--opacity-motion` 等）
- 约束：`--x-constraint`、`--y-constraint`（以及未来的 `--rotate-constraint` 等）
- bind：`--*-bind`（可选）

### 4.2 变量解析器（建议接口）

- `parseNumber("1.2") -> 1.2`
- `parseLength("12px") -> { value: 12, unit: 'px' }`
- `parseAngle("45deg") -> { value: 45, unit: 'deg' }`
- `parseList("\".anchor\" 12px -8px 1") -> tokens[]`

实现注意：

- computed style 中的字符串可能包含引号，也可能被标准化
- 值为空字符串时视为“未声明”

### 4.3 % 的基准

建议先做最小一致策略：

- x/y 的 `%` 默认以元素自身 `getBoundingClientRect()` 的 width/height 为基准

并预留扩展（CSS DSL，而不是 HTML 属性）：

- `--ga-percent-base: self|parent`

## 5. MutationObserver 策略

建议：

- observe：`childList: true, subtree: true, attributes: true`
- attributes 过滤：
  - 先只监听 `class`, `style`, `data-state`（或项目约定的少量 data- 状态属性），降低噪声
- 批处理：
  - mutation 回调里不要立即 `getComputedStyle`，而是把元素加入队列
  - 在下一帧或微任务合并处理（debounce）

## 6. reduced-motion 策略

- 默认 `respect`：
  - reduce 时：直接 `snapToTarget()` + 只渲染一次
- 提供全局覆盖：
  - `always`: 永远 snap
  - `never`: 忽略系统偏好

## 7. Debug 与错误提示（建议）

- debug 开关来源：建议用 meta 配置或全局配置（避免把动画定义写进 HTML 属性）
- 输出内容：
  - 解析失败的变量名与值
  - selector 未命中
  - exit remove 超时

## 8. 文件与模块建议（与现有代码对齐）

现有导出入口在 `src/index.ts`。v0.2 建议：

- 保持现有 core API 不变
- 新增一个可选的“自动初始化入口”用于 script 标签场景（例如 `dist/auto.js`）

> 文档层面先定义清楚，具体打包产物与 exports 可在实现阶段确定。

---

相关设计文档：

- 架构设计：./architecture.md
- API 设计：./api.md
