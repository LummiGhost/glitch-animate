# V0.2 API 设计（提案）

> 目标：让用户只通过 HTML + CSS 即可声明动画；必要时才编写少量 JS/TS（仅用于复杂动画函数）。
> 
> API 提供三种形态：
> 1) 原生格式：HTML 属性 + CSS 自定义选择器 + CSS Variables
> 2) 预处理器：LESS/SASS 语法糖（编译为原生格式）
> 3) JSON：为未来独立设计工具保留（可编译为原生格式）

## 0. 命名约定与总体模型

- 库前缀：`ga`（glitch-animate）
- CSS 变量前缀：`--ga-`
- “动画元素”识别：通过 HTML 属性标记（推荐 `data-ga`）或由全局选择器配置
- “状态”不直接是 JS 概念，而是 **CSS 选择器造成的 computed values 变化**。

### 0.1 核心映射

- 每个元素对应一个 Node。
- Node 的每个通道对应一个 Channel（标量）。
- CSS 变量提供：
  - 通道目标值（target）
  - 通道动力学参数（mass/stiffness/damping/vmax/friction/epsilon）
  - 约束声明（follow/bounds/snap …）
  - 生命周期（enter/exit）

## 1. 原生格式 API（HTML + CSS Variables）

### 1.1 HTML 属性

#### `data-ga`

将该元素标记为“参与声明式动画”。

- 形式：`data-ga`（boolean）
- 示例：`<div data-ga></div>`

#### `data-ga-id`（可选）

给元素一个稳定 ID，用于约束引用与调试。

- 形式：`data-ga-id="cardA"`
- 默认：若缺省则自动生成（不保证稳定）

#### `data-ga-scope`（可选）

约束 selector 的查找范围。

- 形式：`data-ga-scope="parent|document|closest(.foo)"`
- v0.2 最小实现建议：先支持 `parent|document` 两种。

#### `data-ga-enter` / `data-ga-exit`（可选）

显式触发 enter/exit 行为。

- `data-ga-enter="1"`：触发入场（常用于动态插入的元素）
- `data-ga-exit="1"`：触发出场（与 `data-ga-exit-remove` 配合）
- `data-ga-exit-remove="1"`：动画结束后由库移除该元素

> 注：如果用户只通过 class 切换状态，也可以完全不写 enter/exit 属性。

### 1.2 通道目标值：`--ga-<channel>`

在 CSS 中声明目标值。

- `--ga-x`: `12px` / `50%`
- `--ga-y`: `8px` / `-10%`
- `--ga-rotate`: `45deg`
- `--ga-scale`: `1.1`
- `--ga-scale-x`, `--ga-scale-y`: `1.0`
- `--ga-opacity`: `0..1`

示例（通过 class 切换状态）：

```css
.card[data-ga] {
  --ga-x: 0px;
  --ga-y: 0px;
  --ga-rotate: 0deg;
  --ga-scale: 1;
  --ga-opacity: 1;
}

.card[data-ga].is-hover {
  --ga-y: -8px;
  --ga-rotate: 2deg;
  --ga-scale: 1.03;
}

.card[data-ga].is-hidden {
  --ga-opacity: 0;
  --ga-scale: 0.98;
}
```

> 说明：用户不需要写 JS 来“setState”，只要切换 class（由业务/框架做）即可。

### 1.3 通道动力学参数：`--ga-<channel>-*`

对单个通道配置动力学。

- `--ga-x-mass: 1`
- `--ga-x-stiffness: 220`
- `--ga-x-damping: 26`
- `--ga-x-vmax: 1200`
- `--ga-x-friction: 0.02`
- `--ga-x-epsilon: 0.001`

通用默认值（建议由库内置，无需用户写）：

- mass=1
- stiffness=220
- damping=26
- vmax=Infinity
- friction=0
- epsilon=0.001

示例：

```css
.card[data-ga] {
  --ga-x-stiffness: 260;
  --ga-x-damping: 28;

  --ga-rotate-stiffness: 140;
  --ga-rotate-damping: 18;
}
```

### 1.4 约束声明（v0.2 最小集合）

#### 1) follow：`--ga-follow-<name>`

让当前元素跟随另一个元素（anchor）的某些通道。

- 变量：`--ga-follow: <selector> [offsetX] [offsetY] [strength]`
- selector：CSS 选择器字符串，建议写成带引号的字符串（可选实现：不带引号也能解析）
- offset：默认 `0px`
- strength：可选，映射到约束刚度/阻尼比例

示例：

```css
.follower[data-ga] {
  --ga-follow: ".anchor" 12px -8px 1;
}
```

解释：follower 的 (x,y) 跟随 `.anchor` 的 (x,y) 并加偏移。

#### 2) bounds：`--ga-bounds`

限制 x/y 在一定范围。

- `--ga-bounds-x: [min] [max] [mode]`
- `--ga-bounds-y: [min] [max] [mode]`
- mode：`soft|hard`（v0.2 建议先实现 soft）

示例：

```css
.panel[data-ga] {
  --ga-bounds-x: -20px 20px soft;
  --ga-bounds-y: -10px 10px soft;
}
```

#### 3) snap：`--ga-snap`

接近吸附点时产生吸附。

- `--ga-snap-x: <p1> <p2> ... [radius]`
- `--ga-snap-y: ...`

示例：

```css
.card[data-ga] {
  --ga-snap-x: 0px 120px 240px 12px;
}
```

> 说明：最后一个 `12px` 作为半径/阈值（具体规则在实现阶段定）。

### 1.5 生命周期：enter / exit

#### enter 目标值：`--ga-enter-<channel>`

- 在元素首次注册或 enter 触发时，先把通道 value 设为 `--ga-enter-*`
- 然后 target 按当前 `--ga-*` 走

```css
.toast[data-ga] {
  --ga-enter-y: 12px;
  --ga-y: 0px;
  --ga-enter-opacity: 0;
  --ga-opacity: 1;
}
```

#### exit 目标值：`--ga-exit-<channel>`

当 exit 触发时，将 target 切到 `--ga-exit-*`。

```css
.toast[data-ga] {
  --ga-exit-y: 8px;
  --ga-exit-opacity: 0;
}
```

配合：

- `data-ga-exit="1"`
- `data-ga-exit-remove="1"`（动画完成后移除）

### 1.6 辅助元素（anchors / tracks）

v0.2 提案：提供一个“不可见 anchor 元素”，只提供通道值但不渲染/不占布局。

- HTML：`<div data-ga-anchor="menu" hidden></div>`
- CSS：对 anchor 也可声明 `--ga-*`，供其他元素 follow/snap

最小实现建议：

- `data-ga-anchor` 仅作为“可被选择器命中”的标识
- hidden 元素默认不渲染（由 CSS 控制）

## 2. 预处理器 API（LESS / SASS）

目标：让用户用更短、更结构化的语法生成上面的 CSS variables。

### 2.1 SASS（建议形态）

- `@mixin ga($opts)` 输出 `--ga-*` 系列变量
- `@mixin ga_channel($name, $opts)` 输出 `--ga-<channel>-*`
- `@mixin ga_follow($selector, $offsetX: 0px, $offsetY: 0px, $strength: 1)` 输出 `--ga-follow: ...`

示例（概念）：

```scss
.card {
  &[data-ga] {
    @include ga((x: 0px, y: 0px, rotate: 0deg, scale: 1));
    @include ga_channel(x, (stiffness: 260, damping: 28));
  }

  &.is-hover[data-ga] {
    @include ga((y: -8px, rotate: 2deg, scale: 1.03));
  }
}
```

> v0.2 文档先定义“应该长什么样”，实现可以后置。

### 2.2 LESS（建议形态）

- `.ga({...})` 输出 `--ga-*`
- `.ga-channel(x, {...})`
- `.ga-follow(".anchor", 12px, -8px, 1)`

## 3. JSON 格式 API（为独立设计工具保留）

JSON 不是运行时直接消费的唯一格式（可选），但必须具备：

- 可表达元素选择器、通道目标值、通道参数、约束、enter/exit
- 能够无损编译到“原生格式”（即一组 CSS vars + HTML attrs / selector rules）

### 3.1 JSON Schema（提案）

```json
{
  "version": "0.2",
  "globals": {
    "reducedMotion": "respect",
    "observe": true
  },
  "nodes": [
    {
      "selector": ".card",
      "id": "card",
      "channels": {
        "x": { "target": "0px", "params": { "stiffness": 260, "damping": 28 } },
        "y": { "target": "0px" },
        "rotate": { "target": "0deg" },
        "opacity": { "target": 1 }
      },
      "states": {
        "default": { "x": "0px", "y": "0px" },
        "hover": { "y": "-8px", "rotate": "2deg" }
      },
      "enter": { "opacity": 0, "y": "12px" },
      "exit": { "opacity": 0, "y": "8px" },
      "constraints": [
        { "type": "follow", "target": ".anchor", "offset": ["12px", "-8px"], "strength": 1 }
      ]
    }
  ]
}
```

### 3.2 JSON → 原生格式的编译规则（概要）

- `nodes[].selector` 生成 CSS 规则选择器
- `channels.<name>.target` 生成 `--ga-<name>`
- `channels.<name>.params.*` 生成 `--ga-<name>-*`
- `enter/exit` 生成 `--ga-enter-*` / `--ga-exit-*`
- `constraints[]` 编译为 `--ga-follow` / `--ga-bounds-x` / ...

## 4. JS/TS 扩展点（仅用于复杂动画函数）

为了满足“用户只在复杂场景才写 JS/TS”，保留一个可选扩展：

- `--ga-fn: "myEasing"` 或 `--ga-expr: "sin(t)"` 之类的声明
- 运行时从 `globalThis.GlitchAnimate` 注册表读取函数

最小约束：

- 默认不需要任何函数
- 未注册时要安全降级（忽略或 fallback 到线性）

> v0.2 可以只在文档定义这个扩展点，具体实现可后置。

---

下一步：在开发文档中给出“解析与构建”的实现步骤、MutationObserver 策略、单位换算、remove 拦截策略与调试方式。
