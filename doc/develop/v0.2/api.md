# V0.2 API 设计（提案）

本文定义 glitch-animate v0.2 的“声明式（默认零 JS）”对外 API。

## 1. 目标与约束

### 1.1 目标

1. **默认零 JS**：常规用例只需通过 `script` 引入库，并编写 HTML + CSS，即可得到可打断、可叠加的物理动效。
2. **HTML 只表达运行时状态**：HTML 仅用于承载运行时状态（如 class / `data-state`），不承担动画定义。
3. **CSS 负责动画定义**：动画定义通过 CSS DSL（基于 CSS custom properties）描述。
4. **目标值复用业务变量**：目标值优先复用业务侧的 CSS custom properties（例如 `--transform/--opacity/--color`），避免强制引入一套新的“目标值变量命名体系”。
5. **参数函数式表达**：motion/约束参数使用函数形式（例如 `spring(...)`、`bounds(...)`、`face-to(...)`），便于未来扩展（例如 tween、曲线、表达式）。
6. **三种 API 形态一致**：原生 CSS DSL、LESS/SASS 语法糖、JSON 格式三者语义一致，且能互相编译/映射。

### 1.2 非目标（v0.2 不强制）

1. 不强制提供完整的 CSS AST 解析（以 computed style 读取为主）。
2. 不强制覆盖所有 CSS 属性的物理化过渡（先覆盖高价值通道）。

## 2. API 形态

v0.2 对外提供三种等价表达：

1. **原生格式（推荐）**：CSS DSL + 任意 CSS 选择器（由 class / `data-state` 等运行时状态驱动）。
2. **预处理器格式**：LESS/SASS 提供语法糖，编译输出为原生格式。
3. **JSON 格式**：为未来独立设计工具保留，编译输出为原生格式。

## 3. 术语

- **运行时状态（Runtime State）**：由应用/框架维护的状态表达，典型为 class 或 `data-state`。
- **目标变量（Target Variables）**：业务侧自定义的 CSS custom properties（例如 `--x`）。不同状态下，目标变量的 computed 值不同。
- **CSS DSL（系统变量）**：由系统约定的 custom properties（例如 `--ga`、`--ga-drag`、`--*-motion`、`--*-bind`、`--x-constraint`），用于描述“如何把目标变量映射为动画系统”的规则。
- **通道（Channel）**：动画系统内部的标量量（x/y/rotate/opacity 等）。
- **通道类型（Channel Type）**：通道的动画模型（例如 spring、tween）。
- **约束（Constraint）**：跨通道/跨元素的关系规则（follow/bounds/snap 等）。
- **生命周期（Lifecycle）**：通过选择器（class / `data-state`）提供不同目标值，以状态切换的方式体现 enter/exit。

## 4. HTML：仅承载运行时状态

HTML 不引入任何“动画定义属性”（不新增 `data-ga`、`data-ga-id`、`data-scope` 等）。

推荐的运行时状态表达方式：

- class：`.is-hover`、`.is-open`、`.is-leaving`
- `data-state`：`[data-state='open']`、`[data-state='leaving']`

动画系统只依赖“状态变化导致 computed style 变化”这一事实。

## 5. 元素识别（不依赖 data-*）

运行时需要一个可 query 的入口来定位候选元素；同时还需要一个“角色声明”来区分不同用途的元素（动画元素、拖拽控制柄、锚点等）。

v0.2 约定：

1. 候选元素由全局 selector 决定（默认 `.ga`，实现阶段可调整）。
2. 候选元素是否参与系统、以及参与的角色，由 CSS 变量 `--ga` 决定。

全局 selector 覆盖（实现阶段再定，文档级约定）：

- `meta` 配置：`<meta name="glitch-animate" content="selector=.ga">`

> 说明：仅靠 CSS custom properties 无法直接在 DOM 中 query 出“设置过某个变量的元素”，因此仍需要一个全局 selector 作为候选集入口。

## 6. 原生格式：Native CSS API（v0.2）

本节定义的 Native CSS API 参考以下设计原则：

1. **角色用 `--ga` 声明**：元素是否参与系统、参与的角色由 `--ga` 决定。
2. **目标值复用业务变量**：不同状态下通过 `--transform/--color/--rotate/--scale/...` 等目标变量表达目标值。
3. **动画定义按属性/通道分散声明**：通过 `--<prop>-motion`、`--<channel>-constraint`、`--<prop>-bind` 为属性/通道声明其动画模型、约束与绑定。

### 6.1 角色声明：`--ga`

语法：

```css
--ga: element;
```

允许值（提案）：

- `element`：参与动画系统（默认角色）。
- `none`：显式不参与（用于候选 selector 过大时排除）。

> v0.2 仅要求 `element` 与 `none`；未来可扩展 `anchor`、`track`、`handler` 等，但不强制。

### 6.2 交互声明：`--ga-drag`

语法：

```css
--ga-drag: free;
```

允许值（提案）：

- `free`：自由拖拽（x/y）。
- `x`：仅 x 方向。
- `y`：仅 y 方向。

### 6.3 目标变量（Targets）

目标变量用于表达“当前状态下的目标值”，由业务 CSS 在不同选择器下赋值。

v0.2 建议内置识别（提案）：

- `--transform`：目标 transform（最小支持 `translate(x,y)`，可扩展 rotate/scale）。
- `--color`：目标颜色（HEX/RGB/HSL/OKLCH 等，取决于实现）。
- `--rotate`：目标旋转（角度或关键字）。
- `--scale`：目标缩放（number）。

示例：

```css
.animation_element[data-status="idle"] {
  --transform: translate(0px, 0px);
  --color: #888888;
  --rotate: locked;
}

.animation_element[data-status="1"] {
  --transform: translate(300px, 200px);
  --color: #ff0000;
}
```

约定：

- `--rotate: locked` 表示旋转通道锁定（语义等价于硬约束）；该关键字是否支持由实现决定。

### 6.4 动画模型：`--<prop>-motion`

为某个目标变量指定动画模型。

语法：

```css
--transform-motion: spring(stiffness=200, damping=25);
--color-motion: tween(colorSpace=oklch, curve=easeInOut3th, duration=500ms);
--rotate-motion: face-to(#handler, offsetX=0, offsetY=0);
```

定义：

- `--<prop>-motion` 的 `<prop>` 与目标变量名对齐（例如 `transform`/`color`/`rotate`/`scale`）。
- motion 值为“函数调用”。v0.2 最小集合建议：
  - `spring(...)`：二阶弹簧阻尼模型
  - `tween(...)`：补间模型（可在 v0.2 后期落地；文档先定义）
  - `face-to(...)`：面向目标（更像约束/派生通道，文档先定义）

#### 6.4.1 spring

```css
--transform-motion: spring(stiffness=200, damping=25, mass=1);
```

参数（提案）：

- `stiffness`（number）
- `damping`（number）
- `mass`（number，可选）

#### 6.4.2 tween（预留）

```css
--scale-motion: tween(curve=easeOut2th, duration=300ms);
```

参数（提案）：

- `curve`：内置曲线名或自定义曲线名
- `duration`：`ms/s`
- `colorSpace`：颜色插值空间（如 `oklch`）

#### 6.4.3 face-to（预留）

```css
--rotate-motion: face-to(#handler, offsetX=0, offsetY=0);
```

语义：

- 将 `rotate` 的目标值派生为“指向目标元素”的方向。

### 6.5 约束：`--<channel>-constraint`

约束按通道声明，变量名形如 `--x-constraint`、`--y-constraint`。

示例：

```css
--x-constraint: bounds(min=0px, max=300px);
--y-constraint: bounds(min=0px, max=200px);
```

也允许简写为直接值（提案）：

```css
--y-constraint: 200px;
```

语义（提案）：

- `--<channel>-constraint: <value>` 的 `<value>` 如果是单个 length/number，则等价于 `lock(value)`。

支持的约束函数（v0.2 最小集合建议）：

- `bounds(min=<len>, max=<len>)`

### 6.6 绑定：`--<prop>-bind`

绑定用于将某个属性的目标值表示为表达式（而不是直接常量）。

示例：

```css
--scale-bind: scale-handler.transform.x / 300;
```

表达式语法（提案，v0.2 可先实现最小子集）：

- 支持运算：`+ - * /` 与括号
- 支持 number 与 length
- 支持引用：`<ref>.<prop>.<field>`
  - `<ref>`：目标元素引用（推荐 `#id`；也允许省略 `#` 的 id 简写）
  - `<prop>`：`transform` / `rotate` / `scale` 等
  - `<field>`：`x` / `y` / `z` / `angle` / `value` 等（取决于 prop）

说明：

- 上例中的 `scale-handler` 视为 `#scale-handler` 的简写。

### 6.7 生命周期与状态约定

Native API 不要求专门的生命周期函数声明；生命周期可以直接通过“状态选择器”表达。

建议约定以下 class（提案）：

- `.on-enter`：入场初始值（由库自动添加/移除，或由业务控制）。
- `.on-exit`：出场目标值（由库自动添加/移除，或由业务控制）。
- `.on-hover`：hover 增强状态（通常由业务用 `:hover` 或 class 控制）。

示例：

```css
.animation_element.on-enter {
  --transform: translate(-100px, -100px);
  --color: #000000;
  --scale: 0;
}

.animation_element.on-exit {
  --transform: translate(500px, 0px);
  --color: #ffffff;
  --scale: 2;
}
```

> v0.2 允许后续再引入“库自动触发 enter/exit”的更强语义（例如 `--ga-enter`/`--ga-exit`），但不作为 Native API 的必要条件。

### 6.8 单位与值类型（v0.2 最小集合）

- length：`px`、`%`
- angle：`deg`
- time：`ms`、`s`
- color：HEX（v0.2 最小要求），可扩展 RGB/HSL/OKLCH

## 7. Native API 示例（参考）

以下示例为 Native API 的推荐写法，状态由 `data-status` 驱动。

```html
<div class="animation_element" id="anim1" data-status="idle">...</div>
<div id="handler" class="handler"></div>
<div id="scale-handler" class="scale-handler"></div>
```

```css
#scale-handler {
  --ga: element;
  --ga-drag: free;

  --transform-motion: spring(stiffness=200, damping=25);
  --x-constraint: bounds(min=0px, max=300px);
  --y-constraint: 200px;
}

#handler {
  --ga: element;
  --ga-drag: free;

  --x-constraint: bounds(min=0px, max=300px);
  --y-constraint: bounds(min=0px, max=200px);
}

.animation_element {
  --ga: element;

  --transform-motion: spring(stiffness=200, damping=25);
  --rotate-motion: face-to(#handler, offsetX=0, offsetY=0);
  --color-motion: tween(colorSpace=oklch, curve=easeInOut3th, duration=500ms);
  --scale-motion: tween(curve=easeOut2th, duration=300ms);
  --scale-bind: scale-handler.transform.x / 300;
}

.animation_element[data-status="idle"] {
  --transform: translate(0px, 0px);
  --color: #888888;
  --rotate: locked;
}

.animation_element[data-status="1"] {
  --transform: translate(300px, 200px);
  --color: #ff0000;
}

.animation_element[data-status="2"] {
  --transform: translate(100px, 400px);
  --color: #0000ff;
}

.animation_element.on-enter {
  --transform: translate(-100px, -100px);
  --color: #000000;
  --scale: 0;
}

.animation_element.on-exit {
  --transform: translate(500px, 0px);
  --color: #ffffff;
  --scale: 2;
}

.animation_element.on-hover {
  --scale: 1.2;
  --color: #00ff00;
}
```

## 8. 预处理器 API（LESS / SASS）

预处理器 API 只负责生成第 6 节定义的变量：`--ga`、`--ga-drag`、`--<prop>-motion`、`--<channel>-constraint`、`--<prop>-bind`。

### 8.1 SASS（建议形态）

- `@mixin ga_role($role)` → `--ga: <role>;`
- `@mixin ga_drag($mode)` → `--ga-drag: <mode>;`
- `@mixin ga_motion($prop, $fn, $args...)` → `--#{$prop}-motion: ...;`
- `@mixin ga_constraint($channel, $fnOrValue)` → `--#{$channel}-constraint: ...;`
- `@mixin ga_bind($prop, $expr)` → `--#{$prop}-bind: <expr>;`

### 8.2 LESS（建议形态）

- `.ga-role(@role)`
- `.ga-drag(@mode)`
- `.ga-motion(@prop, @expr)`
- `.ga-constraint(@channel, @expr)`
- `.ga-bind(@prop, @expr)`

## 9. JSON 格式（为独立设计工具保留）

JSON 格式用于表达与 Native CSS API 等价的信息，并能编译输出为第 6 节变量。

### 9.1 JSON Schema（提案）

```json
{
  "version": "0.2",
  "globals": {
    "selector": ".animation_element, #handler, #scale-handler",
    "reducedMotion": "respect",
    "observe": true
  },
  "nodes": [
    {
      "selector": ".animation_element",
      "role": "element",
      "drag": null,
      "motions": {
        "transform": { "type": "spring", "stiffness": 200, "damping": 25 },
        "rotate": { "type": "face-to", "target": "#handler", "offset": [0, 0] },
        "color": { "type": "tween", "colorSpace": "oklch", "curve": "easeInOut3th", "duration": "500ms" },
        "scale": { "type": "tween", "curve": "easeOut2th", "duration": "300ms" }
      },
      "constraints": {
        "x": null,
        "y": null
      },
      "bind": {
        "scale": "scale-handler.transform.x / 300"
      },
      "states": {
        "[data-status='idle']": { "transform": "translate(0px, 0px)", "color": "#888888", "rotate": "locked" },
        "[data-status='1']": { "transform": "translate(300px, 200px)", "color": "#ff0000" },
        "[data-status='2']": { "transform": "translate(100px, 400px)", "color": "#0000ff" },
        ".on-enter": { "transform": "translate(-100px, -100px)", "color": "#000000", "scale": 0 },
        ".on-exit": { "transform": "translate(500px, 0px)", "color": "#ffffff", "scale": 2 },
        ".on-hover": { "scale": 1.2, "color": "#00ff00" }
      }
    }
  ]
}
```

### 9.2 JSON → Native CSS API 编译规则（概要）

- `role` → `--ga: <role>`
- `drag` → `--ga-drag: <mode>`
- `motions.<prop>` → `--<prop>-motion: <fn(...)>`
- `constraints.<channel>` → `--<channel>-constraint: <fn(...)|value>`
- `bind.<prop>` → `--<prop>-bind: <expr>`
- `states` → 生成对应选择器下的 `--transform/--color/...` 赋值

## 10. 扩展点（少量 JS/TS，仅复杂场景）

Native API 中，扩展点主要用于：

1. 自定义补间曲线（`curve=<name>`）
2. 自定义 motion 类型（`<prop>-motion: <fn(...)>`）
3. 扩展表达式内置函数（用于 `--<prop>-bind`）

### 10.1 注册表（提案）

运行时通过全局注册表查找扩展：

```js
globalThis.GlitchAnimate = globalThis.GlitchAnimate || {};
globalThis.GlitchAnimate.curves = {
  easeInOut3th(t) {
    // t: 0..1
    return t;
  }
};
```

约定：

- 未注册的名称必须安全降级（忽略并警告，或退化为默认行为）。
- 内置曲线/内置 motion 应覆盖常见场景。

### 10.2 motion/约束扩展（预留）

后续版本可允许通过注册表扩展：

- 新 motion 类型：`inertial(...)`、`noise(...)` 等
- 新约束类型：`align(...)`、`distance(...)` 等

## 11. 兼容性与失败模式

1. 目标变量未定义或为空：该通道保持当前值（或使用默认值），并在 debug 模式警告。
2. selector 未命中（follow 等）：该约束不生效，但元素自身通道仍可动画。
3. 解析失败（非法单位/格式）：忽略该项并警告。
4. reduced-motion：遵循全局策略（见架构/开发文档），可直接 snap 或降级参数。

---

实现落地细节与工程策略见：./develop.md
