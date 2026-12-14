# NanTrippleOne 平台维护入口

先读 [工程边界](docs/boundaries.md)、[接入协议](docs/integration.md) 和 [宿主协议](docs/protocol.md)。机器入口为 `/.well-known/nan-platform.json`。

- 本目录只归平台维护者。游戏开发任务使用 `$nan-tabletop-integration` 并限定在获授权的游戏仓库。禁止修改本目录、别的游戏、运行数据库、预置发布包、签名配置与管理权限。平台需求另行立项。
- 平台管理身份、好友、房间、邀请、控制权、恢复、数据库与执行边界。禁止导入游戏源码、扫描开发目录、在平台进程中执行上传代码或按游戏 ID 定制业务逻辑。
- HTTP 契约源为 [server/schema.js](server/schema.js)，发布格式源为 [server/packages.js](server/packages.js)。生成物运行 `npm run contracts`。变更协议时保留兼容路径并同步 SDK、类型、说明和测试。迁移只追加新编号 SQL。数据库事务禁止 await。
- 验收用独立 NAN_DB。执行 `npm run build`、`npm run contracts` 和 `npm test`，不携带预置包时执行 `npm run test:core`。浏览器流程见 [验收](docs/verification.md)。保留现有用户数据库与旧版本。不得将联调成功表述为已获准发布。
- 单款游戏发布以 [维护手册](docs/game-updates.md) 为准。审核与暂存不能直接开放。维护、释放、切换、回退必须经单游戏命令及对应审批。禁止手写 active、循环发布、为游戏改大厅或重启平台。变更此流程须同步 discovery、契约、接入 Skill 和双游戏隔离测试。
