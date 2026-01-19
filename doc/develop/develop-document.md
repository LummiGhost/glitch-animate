# 约束动画系统设计文档

## 背景与目标

本系统面向 Web 应用的交互动效与布局过渡，采用非关键帧的约束动画方式。开发者为组件定义若干离散状态下的目标样式快照，并为属性通道配置动力学约束（速度上限、阻尼、惯性、受力等），再声明组件与组件、属性与属性之间的关联约束（对齐、距离、吸附、边界、比例等）。当状态发生变化时，运行时通过数值求解计算中间状态并逐帧渲染到 DOM。

目标如下。

1. 状态声明式：状态仅提供目标值快照，动画路径由动力学与约束决定。
2. 可打断与可叠加：状态切换、交互拖拽、外力注入可在任意时刻加入，系统保持稳定收敛。
3. 性能可控：默认只写入 transform 与 opacity；强调读写分离与批量提交。
4. 可扩展：约束类型、属性类型、渲染后端与框架适配可插拔。
5. 可测试：提供确定性 stepping 与纯函数约束求解，便于单元测试与回归。

## 术语与概念

1. 组件 Node：一个可动画实体，对应一个 DOM 元素或虚拟节点。
2. 属性通道 Channel：一个标量动画量，包含 value、target、velocity、forces 与 params。
3. 姿态 Pose：一组通道的集合，典型包含 x、y、scaleX、scaleY、rotate、opacity 等。
4. 状态 State：组件在某场景下的目标姿态快照，也可由样式解析器从 CSS 变量或对象生成。
5. 约束 Constraint：描述若干通道之间关系的规则，可产生纠正力或执行投影修正。
6. 求解器 Solver：每帧执行约束迭代与积分更新的流程。
7. 渲染器 Renderer：将内部姿态映射为 DOM 样式并提交。

## 需求范围

### 功能需求

1. 状态管理

   1. 组件可注册多个状态快照。
   2. 支持 setState 切换目标状态。
   3. 支持局部覆写目标值，例如只更新 x 与 y。
2. 动力学通道

   1. 每个通道支持质量 mass、刚度 stiffness、阻尼 damping、速度上限 vmax、摩擦 friction、死区阈值 epsilon。
   2. 支持外力 force 与冲量 impulse 注入。
3. 约束系统

   1. 支持至少以下约束：跟随、对齐、距离、边界、吸附、比例。
   2. 约束可绑定多个通道并具有参数。
   3. 约束求解支持迭代次数配置。
4. 交互

   1. 提供拖拽适配器，将指针输入转换为目标值或外力。
   2. 支持惯性滑动与松手回弹。
5. 渲染

   1. 默认输出 transform 与 opacity。
   2. 可选输出 width、height 等布局属性，需开启布局测量与隔离策略。
6. 调试

   1. 提供调试钩子与统计信息：每帧 dt、迭代次数、约束耗时、节点数量。
   2. 可选可视化叠加层展示约束线与吸附线。

### 非功能需求

1. 平台：现代浏览器，支持 requestAnimationFrame。
2. 性能：在 60fps 目标下，1,000 个通道、200 条约束的基础场景保持平稳；更大规模需给出退化策略。
3. 稳定性：dt 夹断与子步进避免切后台回来数值爆炸。
4. 可维护性：核心引擎无框架依赖，适配层与渲染层隔离。

### 非目标

1. 不提供时间轴关键帧编辑器。
2. 不实现完整刚体碰撞与复杂物理。
3. 不覆盖所有 CSS 属性的物理化过渡，优先覆盖高价值的数值属性。

## 总体架构

系统划分为六个模块。

1. Core
   • Channel、Node、Pose、State、Integrator、EngineLoop
2. Constraints
   • 约束接口、常用约束实现、约束迭代策略
3. Solvers
   • 力驱动求解器 ForceSolver
   • 位置投影求解器 ProjectionSolver，可选
4. Renderers
   • DOMRenderer，默认
   • 其他渲染后端预留接口
5. Adapters
   • PointerDragAdapter
   • FrameworkAdapter（React、Vue、Web Components）
6. Devtools
   • Profiler、Overlay、日志与参数面板

数据流如下。
输入事件与状态切换写入 target 或 forces，求解器按帧更新 value，渲染器将 value 写入 DOM。

## 数据模型

### Channel

字段。

1. value：当前值。
2. target：目标值。
3. v：当前速度。
4. force：本帧累计外力。
5. params：mass、stiffness、damping、vmax、friction、epsilon。

接口。

1. setTarget(x)
2. addForce(f)
3. addImpulse(j)
4. step(dt)

### Node

字段。

1. id
2. element：DOM 元素引用，可选
3. channels：Map<string, Channel>
4. state：当前状态名
5. meta：自定义元数据

默认姿态通道。
• x, y, scaleX, scaleY, rotate, opacity

### State

形态。

1. 直接目标值：{ x: 120, y: 40, opacity: 1 }
2. 样式解析：从 CSS 变量或 style 对象解析成目标值

### Constraint

约束接口。

1. id
2. type
3. endpoints：引用若干 Channel
4. params
5. solve(ctx, dt)

ctx 提供。
• addForce(channel, f)
• project(channel, newValue)
• read(channel)
• write(channel)

## 运行时帧循环

每一帧执行以下阶段。

1. Input Phase
   • 读取输入事件队列，更新拖拽目标、外力、冲量。
2. Read Phase
   • 可选读取布局信息，例如 getBoundingClientRect；集中读一次，写入测量缓存。
3. Solve Phase
   • 子步进：将 dt 分为若干 h。
   • 每个子步执行约束求解与通道积分更新。
4. Write Phase
   • 由 Renderer 批量写入 transform 与 opacity。
5. Sleep Phase
   • 若节点所有通道满足 |target − value| 与 |v| 小于阈值，则进入休眠，降低计算。

关键工程约束。

1. dt 夹断，例如 dt 最大 0.033s。
2. 子步进默认 2 至 4，刚度越大子步越多。
3. DOM 读写严格分离。

## 数值模型与求解策略

### 通道动力学

采用二阶弹簧阻尼模型。
• m x'' = k (target − x) − c x' + Fext

积分方法采用半隐式欧拉。

1. v += (F / m) dt
2. x += v dt

稳定性策略。

1. dt 夹断。
2. 子步进。
3. vmax 限制。
4. friction 作为速度衰减因子，可在无外力时逐步减速。

### 约束求解路线

提供两种实现，默认路线为力驱动求解。

1. ForceSolver
   • 将约束误差 e 转成纠正力 f，并叠加到相关通道的 force。
   • 优点：自然、可打断、容易叠加外力。
   • 缺点：严格满足约束需要迭代或更大约束刚度。

2. ProjectionSolver
   • 预测位置后对约束进行投影修正。
   • 适用：硬对齐、硬边界、距离保持等。
   • 速度回写：v = (x_new − x_old) / dt。

建议：MVP 使用 ForceSolver，ProjectionSolver 作为可选增强。

## 约束类型定义

以下给出可直接开发的约束规格，每个约束都实现 solve(ctx, dt)。

### 跟随 FollowConstraint

目的：B 跟随 A 的某个通道加偏移。
参数。
• offset
• kC 约束刚度
• cC 约束阻尼
公式。
• e = (B − A) − offset
• relV = vB − vA
• f = −kC e − cC relV
施加。
• B 加 +f
• A 加 −f

### 对齐 AlignConstraint

目的：使多个节点在某轴对齐。
实现方式。

1. 力驱动：对齐点误差 e 产生纠正力。
2. 投影：直接将若干通道投影到同一个值。
   参数。
   • axis：x 或 y
   • anchor：start、center、end
   • weight：每个节点权重

### 距离 DistanceConstraint

目的：保持 A 与 B 的距离为 d。
参数。
• d
• kC、cC
公式。
• e = (B − A) − d
同 FollowConstraint。

### 边界 BoundsConstraint

目的：将通道限制在 [min, max]。
参数。
• min、max
• mode：soft 或 hard
• kC、cC
策略。
• soft：超界时产生恢复力，接近边界时阻尼增强。
• hard：投影修正，超界直接截断，并回写速度。

### 吸附 SnapConstraint

目的：当通道接近吸附点集合时产生吸附力。
参数。
• points：吸附点数组
• radius：生效半径
• strength
策略。
• 找到最近点 p，若 |x − p| < radius
• f = −strength (x − p) − cC v

### 比例 RatioConstraint

目的：保持 B = a A + b。
参数。
• a、b
• kC、cC
公式。
• e = B − (aA + b)
• f = −kC e − cC relV

## 状态系统与样式解析

### 状态数据来源

1. 直接对象：由开发者以数值方式提供。
2. CSS 变量：例如通过 data attribute 切换状态后，读取 CSS custom properties。

建议 MVP 以直接对象为主，后续加入 CSS 变量解析。

### 单位规范

内部统一单位。
• x, y：px
• rotate：弧度
• scale：无量纲
• opacity：0 至 1

若从 CSS 解析，需实现 parseValue。
• px
• deg 转弧度
• 数字字符串

### 状态应用策略

1. setState(name) 将 stateName 写入节点。
2. 将状态快照映射到对应通道的 target。
3. 未提供的通道保持原 target。
4. 支持 overrideTarget(partial)

## 渲染策略

### 默认 DOM 渲染

输出字段。
• transform：translate, rotate, scale
• opacity

写入策略。

1. 每帧构建 transform 字符串。
2. 批量写入 style，尽量避免多次 setProperty。
3. 设置 willChange: transform, opacity。

### 可选布局属性

若需要 width、height、left、top。

1. 元素使用绝对定位或独立容器。
2. 对读写分离要求更高，Read Phase 读取布局，Write Phase 写入。
3. 建议通过 transform 模拟大部分几何变化，减少回流。

## 交互适配

### 拖拽 Drag

策略选项。

1. 目标跟随：将 x.target 与 y.target 直接设为指针位置，松手后恢复状态约束。
2. 外力驱动：将指针与当前值差值转为外力，产生更物理的跟随。

惯性。
• 松手时将当前速度保留，施加摩擦衰减。

### 冲量 Impulse

用于点击弹跳、抖动反馈。
• addImpulse(channel, j) 等价于 v += j / m。

## API 设计

### Engine

1. createEngine(options)
2. engine.registerNode({ id, element, initialPose, params })
3. engine.defineState(nodeId, stateName, pose)
4. engine.setState(nodeId, stateName, options)
5. engine.addConstraint(constraint)
6. engine.addAdapter(adapter)
7. engine.start()
8. engine.stop()

options 建议。
• dtClamp
• substeps
• solverType: force 或 projection
• iterations
• sleepEpsilon

### Constraint 工厂

1. follow({ a, b, offset, kC, cC })
2. align({ nodes, axis, anchor, kC, cC })
3. distance({ a, b, d, kC, cC })
4. bounds({ x, min, max, mode, kC, cC })
5. snap({ x, points, radius, strength, cC })
6. ratio({ a, b, A, B, kC, cC })

### 最小使用示例

```js
const engine = createEngine({ substeps: 3, dtClamp: 0.033 });

engine.registerNode({
  id: "A",
  element: document.querySelector("#a"),
  initialPose: { x: 50, y: 80, scaleX: 1, scaleY: 1, rotate: 0, opacity: 1 }
});

engine.registerNode({
  id: "B",
  element: document.querySelector("#b"),
  initialPose: { x: 200, y: 80, scaleX: 1, scaleY: 1, rotate: 0, opacity: 1 }
});

engine.defineState("A", "idle",   { x: 50,  y: 80, opacity: 1 });
engine.defineState("A", "focus",  { x: 80,  y: 60, scaleX: 1.2, scaleY: 1.2 });
engine.defineState("B", "idle",   { x: 200, y: 80, opacity: 1 });
engine.defineState("B", "focus",  { x: 260, y: 100, opacity: 0.8 });

engine.addConstraint(follow({ a: "A.x", b: "B.x", offset: 140, kC: 600, cC: 50 }));

engine.setState("A", "idle");
engine.setState("B", "idle");
engine.start();
```

## 工程目录建议

建议采用以下目录结构。

1. src/core
   • channel.js
   • node.js
   • engine.js
   • integrator.js
2. src/constraints
   • constraint_base.js
   • follow.js
   • align.js
   • bounds.js
   • snap.js
3. src/solvers
   • force_solver.js
   • projection_solver.js
4. src/renderers
   • dom_renderer.js
5. src/adapters
   • pointer_drag_adapter.js
6. src/devtools
   • profiler.js
   • overlay.js
7. src/utils
   • math.js
   • parse_value.js

## 性能策略

1. 以通道数量与约束数量为主要规模指标。
2. 默认只更新活跃节点，休眠节点跳过 Solve 与 Write。
3. 约束迭代次数可按场景分级。
4. 大规模场景建议分层更新，低优先级节点降低更新频率。

## 测试策略

1. Integrator 单元测试
   • 固定 dt 下的收敛性与稳定性。
   • 速度上限、摩擦、死区行为。
2. Constraint 单元测试
   • 给定初值与目标，执行若干步后误差收敛。
   • 对齐与边界的极端值行为。
3. 确定性 stepping
   • 提供 engine.step(dt) 接口供测试使用。
4. 性能回归
   • 在固定规模下统计每帧耗时与 GC 次数。

## 里程碑

MVP

1. Channel 与 Integrator
2. EngineLoop 与 DOMRenderer
3. State 系统，直接对象
4. 约束：Follow、Bounds、Snap
5. Pointer 拖拽适配器

V1

1. 约束：Align、Distance、Ratio
2. 休眠与性能统计
3. Devtools Overlay 基础版
4. CSS 变量解析基础版

V1.1

1. ProjectionSolver 可选
2. 可选布局属性支持与隔离策略
3. 框架适配层完善

## 风险与对策

1. 数值不稳定
   • 对策：dt 夹断、子步进、参数预设、必要时引入投影求解。
2. 布局属性导致回流抖动
   • 对策：默认 transform 模型；布局属性作为可选高级功能并要求隔离容器。
3. 调参成本高
   • 对策：提供预设与参数可视化面板，增加按属性的默认配置。
4. 大规模约束图性能瓶颈
   • 对策：休眠、分级更新、约束分组与局部求解。

## 附录

### 参数预设建议

1. Snappy
   • stiffness 500
   • damping 45
   • mass 1
2. Soft
   • stiffness 220
   • damping 28
   • mass 1.2
3. Heavy
   • stiffness 280
   • damping 35
   • mass 2.5

### 渲染映射规则

1. transform 组合顺序建议：translate 后 rotate 后 scale。
2. rotate 使用弧度内部存储，输出时使用 rad。
