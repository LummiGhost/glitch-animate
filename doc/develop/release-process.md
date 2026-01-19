# 发布流程（CI/CD）

本项目使用 GitHub Actions 进行持续集成（CI）与持续交付（CD）。

## 目标

- CI：在 PR / main 分支提交时自动执行 `typecheck`、`test`、`build`。
- CD：通过 **tag push** 或 **手动触发** 发布。
  - 自动创建 GitHub Release（可为 pre-release）。
  - 自动发布到 npm（pre-release 默认发布到 `next` dist-tag）。

## 产物结构

- 库构建产物：`dist/lib/`
- demo 构建产物：`dist/demo/`

发布到 npm 的内容仅包含 `dist/lib`（由 `package.json#files` 控制）。

## 前置条件

1. npm 包权限
   - 需要确保 npm 账号拥有 `glitch-animate` 的发布权限。

2. GitHub 仓库 Secret（仅在发布到 npm 时需要）
    - 在 GitHub 仓库 Settings → Secrets and variables → Actions 中添加：
       - `NPM_TOKEN`：用于 `npm publish` 的 token。

## 发布策略

### 预发布（pre-release）建议

建议使用 semver 预发布版本号：

- `0.1.0-next.0`
- `0.1.0-next.1`
- `0.1.0-rc.0`

并使用对应的 tag：

- `v0.1.0-next.0`

GitHub Actions 会根据 tag 名是否包含 `-` 自动判断是否为 pre-release：

- tag 含 `-` → GitHub Release 为 pre-release，默认 **不发布到 npm**
- tag 不含 `-` → GitHub Release 为正式版，默认发布到 npm dist-tag `latest`

## 具体操作

### 方式 A：推送 tag（推荐）

1. 更新版本号（示例：预发布）

- 将版本设置为 `0.1.0-next.0`：
  - 手动改 `package.json#version`，或使用 npm：
    - `npm version 0.1.0-next.0 --no-git-tag-version`

2. 提交并打 tag

- `git add package.json package-lock.json`
- `git commit -m "chore(release): v0.1.0-next.0"`
- `git tag v0.1.0-next.0`
- `git push origin HEAD --tags`

3. 等待 GitHub Actions

- 工作流：`.github/workflows/release.yml`
- 执行内容：`npm ci` → `typecheck` → `test` → `build` → `npm publish` → GitHub Release

### 方式 B：手动触发（workflow_dispatch）

进入 GitHub Actions → Release → Run workflow：

- `publishNpm`：是否发布到 npm（默认 `false`）
- `distTag`：默认 `next`（预发布推荐）
- `prerelease`：默认 `true`

注意：手动触发不会自动修改 `package.json#version`，请先确保版本号正确。

## 常见问题

1. `npm publish` 权限失败
   - 检查 `NPM_TOKEN` 是否有发布权限。
   - 确认包名 `glitch-animate` 是否已被占用。

2. 产物不完整
   - 检查是否先执行了 `npm run build`。
   - 确认 `dist/lib` 内包含 `index.js` 与 `index.d.ts`。
