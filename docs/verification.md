# 本地验收 · 2026-12-14
## 单游戏更新 · 2026-12-14

- `npm run build`、`npm run contracts`、`npm test`。35 个业务路径，21 项测试通过。`tests/updates.test.js` 覆盖签名 CLI、失败保持旧版、目标修订号、幂等、重启续清、在途动作、回执、旧链接、回退和另一桌连续操作。`tests/resources.test.js` 覆盖候选隔离、入口探针与动态封面。Chrome 缓存复测结果与下表一致。
- 独立实例 `NAN_DB=output/playwright/<新文件>.sqlite`，`node tests/preview.js` 启动。Chrome 在 14310 使用 `tests/browser-flow.js` 验证双端流程。另开干净会话运行 `tests/browser-update.js` 进入骰子局。维护端读取 plan，以同一库执行 `maintain dice 1.0.0 <revision> 9 "规则例行升级"`。检查页头截止时间、原房号、空选桌和大厅禁用。读取新 revision 后 promote 同版，卡片恢复。浏览器覆盖维护与重新开放，跨版本切换由独立接口与缓存测试覆盖。
- 线上同构数据库和媒体副本演练，7 款当前版本与 3 个历史版本的摘要、资源、规则开局和恢复投影通过，外键与完整性正常。未逐款实玩所有规则分支。以下是先前各轮的历史记录。


基线为 Windows、Node.js 24.13、npm 锁文件、SQLite 迁移 001 至 004、API v1、Chrome 无头浏览器。测试用户与试上传包只在临时或 output 下的独立数据库中。没有测试正式公网账号。

## 资源包 v1

执行 `npm run test:core`，7 项通过。增加清单格式、文件签名范围、配额、路径、损坏与缺失对象、旧版本可恢复、游戏隔离、签名、CSP、内容地址和 ETag 验证。单独执行 `npm run test:resources`。用临时专属 Chrome 配置和真实测试 HTTP 服务，直接统计 HTTP 源站收到的媒体请求，避免把浏览器缓存响应记作网络下载。

| 测试步骤 | 启动请求 | 点击后请求 |
| --- | ---: | ---: |
| 首次启动两张图片的测试包 | 1 | 1 |
| 再次进入 | 0 | 0 |
| 完全关闭浏览器后复用同一配置重开 | 0 | 0 |
| 安装新版本，仅更换按需加载图片 | 0 | 1 |
| 返回旧版本 | 0 | 0 |

首次试验中，两个不同的裸 bundle.localhost 地址导致已缓存且未改变的图像被重新传输一次。现将本地有资源包的版本域名改为 bundle.game-ID.localhost，保留版本隔离且同一游戏处于稳定站点内，重跑结果如上。实际站点、所有代理层与移动端需要在目标环境核验。

已在临时 14680/14681 服务通过一次性测试密钥安装受信规则及 170 项媒体清单。使用 3 个独立 Chrome 上下文，通过注册及邀请接口开双人桌，核对 1、3 号席和旁观、头像 0、局内 ID、暗抽隐私、拿筹码、刷新和返回。此验收使用独立数据库和独立媒体目录。生产服务、密钥和历史房间未参与。

## 自动化

运行 `npm run build`、`npm run contracts`、`npm test`。本机最后一次结果为 17 个测试节点通过，包括 5 个隔离测试、2 个资源测试、1 个父测试和 9 个业务子测试。使用 Node 测试运行器及两条独立的回环端口 14671 和 14672。集成测试主动关闭 HTTP 连接以避免重启后复用旧连接。

| 检查 | 结果 |
|---|---|
| 初版 34 个业务路径与生成契约同步（新增 games/status 后为 35 个），受保护接口拒绝匿名请求 | 通过 |
| 注册、重复账号、Origin、资料、好友申请、WebSocket 刷新 | 通过 |
| 定向邀请、一次性分享、房号审批、非房主限制 | 通过 |
| 旧版本选座、已占用席位、全员准备 | 通过 |
| 重复开局、命令回执、私密选择、观众隔离、存档冲突和删除重建 | 通过，另外故意注入错误投影，确认事务回滚且无回执 |
| 关闭服务再打开同一数据库、其他设备接管、完成结算 | 通过 |
| 原房从暗牌切换到五子棋和骰子，保留聊天、隔离历史操作与存档 | 通过 |
| 登记审核、上传字段白名单、跨作者和同版本覆盖限制 | 通过 |
| 模拟时钟触发房主转移、退房、注销、外键与完整性 | 通过 |

## 工程隔离

`npm run test:core` 使用测试生成的临时密钥与最小规则，不读取预置游戏。验证跨 ID 签名、伪造清单、签后改动、密钥复用、网页抢占、同版覆盖均被拒绝。分别执行旧版、新版、暂停、回退，检查另一游戏的版本记录未变。将一款游戏的 4 个执行槽占满，确认第 5 次请求限流、SQLite 没有未结束的事务、另一游戏能完成计算。另测子进程异常退出、无效输出、输出上限、环境与权限。

平台集成同时提交两位玩家的选择，验证私密步不改变另一玩家视图。模拟旧库首个动作缺少 views 时重新生成投影。暂停该版本后仍能查看已提交快照，动作拒绝且可恢复。同一版客户端资产按摘要托管。

平台与三个独立游戏各自打包后，在新目录离线安装锁文件依赖、构建、测试。三个游戏重新构建的 SHA-256 均与批准的预置快照一致。Skill 的新工程、发布包检查、错误项目 ID 拒绝和自动校验通过。单独打开解压后的暗牌工程，不连接平台即可切换双方和观众，完成第一轮揭示。

这些检查覆盖约定中的关键行为。没有穷举全部输入组合，也没有进行安全渗透、并发容量或真实断电测试。

## 浏览器路径

使用临时项目库 `output/playwright/preview-v2.sqlite`，只绑定 127.0.0.1 的端口 14310、14311。需要本机 Chrome。以下为从空验收库开始的命令，在已有验收库时应改用新的测试路径或新版本号，不覆盖已有数据。

```powershell
node tests/preview.js
```

另一个 PowerShell 窗口在同一项目目录运行。

```powershell
$env:NAN_DB = 'output/playwright/preview-v2.sqlite'
node_modules/.bin/playwright-cli -s=nan open http://127.0.0.1:14310 --browser chrome
node_modules/.bin/playwright-cli -s=nan run-code --filename tests/browser-flow.js
node_modules/.bin/playwright-cli -s=nan run-code --filename tests/browser-upload.js
npm run platform -- list
npm run platform -- inspect <星辰骰申请ID>
npm run platform -- approve <核对过的星辰骰申请ID>
node_modules/.bin/playwright-cli -s=nan run-code --filename tests/browser-approved.js
node_modules/.bin/playwright-cli -s=nan close
Remove-Item Env:NAN_DB
```

双浏览器上下文分别按电脑与手机宽度完成注册、分享链接、入房、选座、准备、进入独立页面。第一人先选牌，刷新恢复选择，再模拟离线。第二人揭示后第一人重新联网，成功同步到下一轮。房主返回、中止、切换骰子桌、单人掷骰并结算成功。未记录浏览器脚本异常。

独立样例通过开发者页面上传，维护者逐文件核对后批准。大厅出现第四款游戏，独立子域加载成功，SDK 写入个人记录，刷新后读回相同点数，并完成结算。另用 Skill 从空目录生成 trial-score，在隔离库绑定测试公钥、安装签名包。用 tests/browser-signed.js 完成三分计分桌开局、点击、刷新恢复、继续计分和结算。原预览库用 tools/check-upgrade.js 创建新副本并迁移，保留骰子局窗口 8，观众和玩家投影有效，完整性与外键检查通过。常用维护命令见 [运维手册](operations.md)。

默认实例另行检查了 /health、发现文档、OpenAPI 与三款预置游戏。尚未验证独立公网 HTTPS 站点与第三方身份系统、移动真机、多地区连接、外部云服、现有 ForestEngine 麻将互通或长期运行容量。
