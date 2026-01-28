# V0.2 开发文档（落地指南）

本文面向贡献者：如何把 v0.2 的“声明式（零 JS 默认）”能力落到代码里。

## 1. 目标与验收

### 1.1 用户侧验收（必须）

- 用户只需：
  1) `script` 引入库（或 Vite demo 引入构建产物）
  2) 在 HTML 上写 `data-ga`
  3) 在 CSS 写 `--ga-*`
  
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

1. **元素识别**：实现 `scan(root=document)`，找到 `[data-ga]`。
2. **通道解析**：对每个元素读取以下 variables：
   - `--ga-x`, `--ga-y`, `--ga-rotate`, `--ga-scale`, `--ga-opacity`
3. **Node 构建**：为每个元素注册 Node，并把通道目标写入 `Node.setState/overrideTarget`。
4. **渲染**：复用 `DOMRenderer`。

验收：

- 写一段 HTML + CSS，元素会动。

### Milestone B：状态切换（class/data-*）

1. 启用 `MutationObserver`（默认可关闭）
2. 监听 attribute changes：`class`, `style`, `data-*`（可按前缀过滤）
3. 当变化发生：重新读取该元素的 `--ga-*`，更新 targets

验收：

- 改 class（例如 `.is-hover`）后动效自动切换。

### Milestone C：约束（follow/bounds/snap）

1. 定义声明到约束实例的映射：
   - `--ga-follow` → `follow(...)`
   - `--ga-bounds-x/y` → `bounds(...)`
   - `--ga-snap-x/y` → `snap(...)`
2. 约束引用解析：
   - selector 在 `document` 或 `parent` 范围内查找
   - 找到目标元素后获取其 Node/channel ref

验收：

- follower 跟随 anchor；bounds 限制范围；snap 在接近时吸附。

### Milestone D：enter/exit + 延迟移除

#### enter

- 触发：首次注册或 `data-ga-enter=1`
- 行为：
  1) 若存在 `--ga-enter-*`，将通道当前值设为 enter 值（直接写 Channel.value + v=0）
  2) target 设为当前 `--ga-*`

#### exit

v0.2 推荐优先实现“退出状态驱动”方案：

- 用户设置 `data-ga-exit=1`（或切换 class 到 `.is-leaving`，其 CSS 定义 `--ga-exit-*`）
- 库将 target 切换到 exit 值
- 若 `data-ga-exit-remove=1`：当满足结束条件后，库移除元素

结束条件（建议可配置）：

- all channels sleeping
- 或距离目标 < epsilon 且速度 < eps
- 或超时（例如 500ms/1s 兜底）

> 进阶：拦截 DOM remove 需要“回插节点”与对外事件协调，复杂度较高；可在 v0.2 后半段再做。

## 4. 声明解析细节

### 4.1 只读取前缀为 `--ga-` 的变量

建议建立一个“读取列表”，避免扫描所有 computed styles。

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

并预留扩展：

- `data-ga-percent-base="self|parent"`

## 5. MutationObserver 策略

建议：

- observe：`childList: true, subtree: true, attributes: true`
- attributes 过滤：
  - 先只监听 `class`, `style`, `data-ga-*` 相关属性，降低噪声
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

- debug 开关来源：script tag `data-ga-debug=1`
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
