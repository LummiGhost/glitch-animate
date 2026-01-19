# Copilot Coding Agent Instructions (glitch-animate)

## 项目描述

此项目是一个 Node 20+ 的 Vite/Vitest 项目，且使用 package.json 。
主要用 TypeScript 编写。
项目实现了一个基于物理动力学的动画引擎，支持状态管理、动力学通道、约束系统、交互适配与渲染输出等功能。代码结构清晰，模块划分明确，注重性能与可维护性。

项目结构如下：

```
/
  src/                # 核心代码
    core/            # 动画引擎核心模块
    constraints/     # 各类约束实现
    solvers/         # 物理求解器
    renderers/       # 渲染适配器
    adapters/        # 交互适配器
    utils/           # 工具函数
    index.ts         # 入口文件
  demo/              # Vite 演示项目(用于调试的 playground)
  doc/               # 文档
    develop/        # 开发相关文档
    report/         # 任务报告
    user/           # 用户使用文档
    README.md       # 总文档
  tests/            # 测试代码
  package.json      # 项目配置与依赖
  tsconfig.json     # TypeScript 配置
  vite.config.ts   # Vite 配置
  vitest.config.ts  # Vitest 配置
  README.md         # 项目说明
```

## 基本原则

- **最小改动、可验证**：优先做小而可验证的改动，避免无关重构。
- **保持 API 一致性**：除非任务明确要求，否则不破坏对外 API（导出、类型、行为）。
- **TypeScript 优先**：遵循现有 TS/ESM 风格（`type: module`）。
- **可维护性**：代码清晰、命名准确；避免引入不必要依赖。

## 开发流程（每次变更）

1. **先建待办**：对非 trivial 任务使用待办列表（plan）拆解步骤。
2. **实现变更**：完成代码与必要的 demo/test 调整。
3. **更新文档（强制）**：每次代码/行为/API 有变化后，必须检查并更新 `doc/` 下相关文档。
4. **运行验证**：在将待办标为“完成”之前，必须确保功能正常且测试通过。

## 文档要求（严格）

- 任何影响使用方式、行为、API、配置、演示的改动，都必须同步更新 `doc/`。
- 变更后请至少检查：
  - `doc/README.md`
  - `doc/develop/` 下与实现相关的文档（如 API/结构、开发说明、ROADMAP）
  - 需要时更新 demo 文档：`demo/README.md`
- 文档更新以“用户能用、开发者能接手”为标准：描述清晰、示例可运行、与代码一致。

## 待办事项状态规则（强制）

- **只有在“确认功能正常且测试通过”后，才允许把待办标记为 completed。**
- 未运行测试或测试失败时：
  - 待办只能保持 `not-started`/`in-progress`。
  - 必须在回复中明确说明“未验证/未测试”的原因与下一步。
- 如果任务不适合自动测试，也必须说明手动验证方式，并在手动验证完成后再勾选。

## 验证要求

- 优先使用项目已有脚本：
  - 测试：`npm test`（Vitest）
  - 类型检查：`npm run typecheck`
- 修改核心逻辑（`src/core`, `src/constraints`, `src/solvers` 等）后，通常需要至少跑 `npm test`。

## 交付规范

- 变更完成后，回复需包含：
  - 改了什么（指到具体文件/模块）
  - 文档是否已更新（指到 `doc/` 内具体文件）
  - 是否已跑测试与结果（通过/失败/未运行及原因）
  - 任何需要注意的事项（如潜在影响、后续任务等）
