# 同一仓库中的独立游戏工程

网站仓库根目录包含大厅和平台服务。每款游戏的开发根目录为 `projects/<gameId>/`，目录名、分配的游戏 ID 和 `game.json` 的 id 必须一致。日常维护直接在该目录提交。不要在游戏目录执行 git init、另建远端或使用子模块。旧仓库和早期交付副本仅供追溯。

## 修改一款游戏

例如开发千帆港，在网站仓库根目录执行下列命令。先阅读项目内的 AGENTS.md。安装、构建和测试都以当前游戏为工作目录。

```sh
cd projects/manila
npm ci
npm run build
npm test
node ../../.agents/skills/nan-tabletop-integration/scripts/check.mjs . manila release
git status --short -- .
```

检查器由维护者从接入 Skill 单独运行。游戏的构建和运行不引用该路径。单独分发时只给开发者本游戏与接入 Skill，独立副本可从外部调用检查器。

- 本项目内固定依赖、SDK 与锁文件。禁止使用根目录 npm workspace、共享 node_modules、跨目录导入、符号链接、共享签名目录及写入其他工程。不要直接从平台代码加载游戏源码。
- 只提交源码、可公开素材、来源说明和测试。不要提交 dist、缓存、数据库、凭据或签名材料。公开仓库中的历史也会公开。
- 每个 PR 只改一个游戏。修改公共契约或宿主时单独提交平台 PR。仓库写权限只交给维护者，其他开发者用 PR。CODEOWNERS 标示审阅责任人。路径和 CI 用于检查变更范围，直接写权限仍由 GitHub 仓库管理。
- CI 从 Git 比较涉及的路径，平台工作仅运行平台与接入模板检查。游戏工作逐款在独立执行器检出并运行测试，校验有效 ID 和发布包。CI 不使用签名密钥、生产数据库或正式发布权限。新游戏按目录发现，无需在大厅维护源码列表。

## 新增、交付和上线

新 ID 经确认后，在仓库根目录执行 `node .agents/skills/nan-tabletop-integration/scripts/new-game.mjs projects/my-table my-table`，按实际分配替换两个 my-table。开发者只维护该目录。以 `<gameId>/v<版本号>` 区分标签，例如 `manila/v1.5.0`。历史仓库合并时保留原提交，其历史版本里的游戏位于当时的仓库根目录。

只提取一款游戏和 Skill，可以在仓库根目录运行以下命令。输出文件应放在仓库外或已忽略的 output 目录。

```sh
git archive --format=zip --prefix=manila/ --output=../manila-source.zip HEAD:projects/manila
git archive --format=zip --prefix=nan-tabletop-integration/ --output=../skill.zip HEAD:.agents/skills/nan-tabletop-integration
```

平台部署使用平台文件清单或排除 projects 的稀疏检出。平台启动不安装游戏依赖。签名发行物与 Git 提交分开管理。申请、暂存、维护、开放和回退遵守[发布规范](game-updates.md)，每次只操作获批的单个 ID。目录加入、合并或删除均不触发线上游戏变更。
