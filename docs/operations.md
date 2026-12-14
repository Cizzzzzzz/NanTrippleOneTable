# 平台运行、发布与数据维护

正式发布、生产包、计时器与故障恢复见 [CI 与交付](delivery.md)。平台和游戏分开升级。

## 进程边界

先读 [工程边界与发布权限](boundaries.md)。单台机器有一个平台主进程和按需创建的规则进程，包含两个只监听 127.0.0.1 的 HTTP 监听器。平台宿主处理登录、房间、HTTP 与 WebSocket，游戏站提供版本页面、公开媒体、版本探针和 SDK。SQLite 是唯一权威数据库。连接与速率限制在内存中，已提交动作与局面落盘。当前请勿使用多实例负载均衡来分摊连接。

| 环境变量 | 默认值 | 作用 |
|---|---|---|
| NAN_DELIVERY | 0 | 仅在已配置签名清单和更新任务的实例设为 1，开放发布者签名同步 |
| PORT | 4310 | 宿主回环端口 |
| GAME_PORT | 4311 | 游戏回环端口 |
| NAN_ORIGIN | http://127.0.0.1:4310 | 浏览器所见大厅来源，包含协议与非默认端口，不带末尾斜线 |
| NAN_GAME_ORIGIN | http://localhost:4311 | 游戏站来源，使用不同主机名 |
| NAN_RUNNER | local | 仅审核信任的代码可用本机模式。docker 部署要求见工程边界 |
| NAN_DB | data/platform.sqlite | SQLite 路径。相对路径按进程工作目录解析，建议固定绝对路径 |

开发时 `npm ci` 安装锁文件版本，`npm start` 构建并运行，`node server/start.js` 可直接使用已构建的 dist。若提示地址被占用，先检查是否已有实例。`/health` 可验证服务。使用前台运行时 Ctrl+C 关闭。Windows 双击 Start.bat 也可前台运行。

### 对外部署准备

1. 给平台及游戏站分别分配受控的 HTTPS 站点，建议使用不同注册域。例如 `play.example.com` 和 `games.example.net`。使用游戏静态包功能还需要 `*.games.example.net` 的 DNS 与 TLS，按内容摘要生成独立子域名。默认本地配置使用 `<摘要>.localhost:4311`。
2. 两个反向代理转发到不同回环端口，保留准确的对外 Host。大厅代理额外支持 `/api/v1/live` 的 WebSocket Upgrade，空闲超时超过心跳周期。遵守原始 Origin，禁止把任意来源改写成受信来源。主站 Cookie 仅限主站。代理不要记录口令、会话或邀请令牌。
3. 设置 NAN_ORIGIN、NAN_GAME_ORIGIN 与数据库地址，重启后检查主站、静态子域和游戏 frame-ancestors。仅开放受信的游戏来源。独立站页面会收到该玩家游戏视图，人工审核应确认域名归属、版本路径和外传风险。当前在游戏页允许 HTTPS 框架，实际跳转目标取自获准清单，客户端桥接仅向精确来源发送。
4. 配置持久卷、最小文件权限、磁盘配额、代理层限流、监控和备份。在多台真实设备和不同网络上验证，再决定开放范围。当前没有高并发压测、自动化内容审查、账号找回、独立身份提供者或跨节点故障切换的验收。

## 数据库模型

[001.sql](../migrations/001.sql) 、[002.sql](../migrations/002.sql) 至 [006.sql](../migrations/006.sql) 为可执行基线。打开数据库时按文件名顺序，在 BEGIN IMMEDIATE 内应用 migrations 表未登记的编号。新增例如 007.sql，已使用版本不要回填更改。每个连接启用外键、WAL、FULL 同步与 5 秒忙等待。写事务内不能 await。

| 表 | 权威职责 | 关键约束 |
|---|---|---|
| delivery_requests、delivery_jobs、delivery_channel | 签名检查请求、单游戏任务与全局清单代次 | 按游戏隔离、拒绝旧清单 |
| migrations | 记录已安装变更 | name 唯一 |
| users、sessions | 账号、昵称、头像、口令派生值与会话摘要 | UUID 主键，登录名不区分大小写，令牌摘要唯一并设到期时间 |
| friends | 双向关系和申请 | 对称唯一索引，不能添加自身 |
| rooms、members | 好友房、房号、房主、选择的版本、在线时间、座位与准备 | uid 同时只能属于一房，房内非空座次唯一，closed 标记关闭 |
| invites、requests、chat | 邀请与审批、最近聊天 | 链接只存摘要，兑换扣减与加入在同一事务。房间关闭清理相关记录 |
| releases、game_owners | 已核准版本、入口、规则指纹、创作者 | game 与 version 组成主键，每款游戏至多一个当前版本 |
| game_ops、release_site | 单游戏维护任务、修订号、截止时间与实例 HTTPS 游戏来源 | 一个游戏一份维护状态，发布 CLI 复用实例来源 |
| release_checks、deployment_events | 校验记录、公开时间、存档声明、封面、操作审计 | 发布转换按游戏与请求号幂等，matches.termination 记录维护中止原因 |
| applications、bundles | 待审内容和按版本保存的页面 | 批准后分配摘要并暂存。首次开放后才可访问游戏入口 |
| resource_packs、resource_objects | 每版资源清单和按游戏分区的媒体索引 | 对象存放在与数据库相邻的 .assets 目录，按内容哈希复用 |
| engines、templates、publisher_keys | 每版的规则副本、公共模板、工程公钥 | 规则按游戏与版本定位，公钥一对一绑定 |
| matches | 每场游戏的完整受限状态、已提交的观众与逐席投影、窗口、开始结束时间、结束原因 | 单房只允许一个未结束对局。严格引用 game 与 version |
| participants | 开局名单、固定席位、控制代次、结算分 | 每局每人和每席唯一。仅控制者可行动 |
| receipts | 动作指纹及原回执 | match、uid、command 组合唯一，随局面一起提交 |
| saves、save_counters | 个人槽与游戏内递增修订号 | uid、game、slot 组成主键，删除后重建也不会复用之前的修订号 |

所有时间字段使用 Unix 毫秒。rooms.updated 也充当单调版本。matches.state 包含恢复所需的完整局面，可能有未揭示牌面，不可作为观战或客户端快照。数据库与备份都含隐私材料，保存在非网页目录。账号口令使用独立随机盐与 scrypt。登录令牌和邀请链接使用随机值，查找用摘要。当前数据库文件本身未加密，生产环境使用加密卷并制定保留期。

## 运维命令

维护命令在项目根目录由本机运营者运行，没有公开的管理员 HTTP 接口。数据库连接配置须与目标实例一致。不要为检查陌生上传物执行其中的 JavaScript。

```powershell
npm run platform -- list
npm run platform -- inspect <申请ID>
npm run platform -- approve <申请ID>
npm run platform -- reject <申请ID>
npm run platform -- publish ./path/to/game.json
npm run platform -- plan <游戏ID>
npm run platform -- verify <游戏ID> <版本>
npm run platform -- backup ./data/backup-001.sqlite
```

- list 显示版本、激活标志和待审申请。inspect 仅输出内容。检查归属、页面、规则、资源和固定域名后再选择批准或拒绝。publish 供维护者直接登记含 entry 的外部清单。首个获批作者取得该游戏 ID 的提交归属，官方预置 ID 不可被其他作者接管。
- approve、publish、stage 或其别名 install 都只暂存。按[单款游戏维护手册](game-updates.md)执行预检、维护、释放、开放、下架或回退。使用与平台一致的服务账号和环境。
- 托管版本指纹覆盖清单、静态文件、规则、契约与存档声明。清单中的 bundleId 还绑定资源索引。独立外站仍需自行保证 URL 内容不可变。规则包的验签安装、暂停和恢复按 [工程边界](boundaries.md) 操作。

### 004 到 005

在包含 .assets 的隔离备份上执行 `node tools/check-releases.js <副本路径> --test-copy`。此操作会写入副本。通过后在平台维护窗口停旧进程、完整备份，切换新平台并启动。核对健康、目录、全部版本站探针和公开契约。无需重装已发布的游戏或执行 samples。

### 更早版本迁移

先在线备份，并运行 `node tools/check-upgrade.js <旧库> <新建测试副本路径>`。该命令只在新副本迁移，核验已安装规则、在局状态、窗口、投影与外键。对原库切换时先停旧进程，保留旧数据库及 WAL，设置新实例的 NAN_DB 并执行 `npm run samples`。仅匹配旧指纹的已审核版本可自动迁移，遇到未知规则需单独评审。检查所有版本及运行日志后再启动新版。禁止新旧平台同时写同一数据库。恢复旧版需使用切换前的备份。

### 资源对象备份

迁移 004 追加公开资源清单和按游戏隔离的内容索引。使用资源包后，SQLite 备份要同时配套备份 `<数据库路径>.assets/`。在数据库快照完成后备份对象，并保留全部旧版本。恢复时按新目标库的绝对路径重命名相邻目录，确保只读服务能读取，操作员能安装。不要将数据库放在静态代理根下。分发、代理缓存、验收与回退见[资源手册](resources.md)。

### 备份和恢复

backup 使用 SQLite 在线备份接口，拒绝覆盖已有文件。不要只复制运行中的主文件。备份同时保留对应代码、规则版本、前端静态资源与域名配置。恢复前停止相关服务，保留原库及 WAL 文件。将备份复制到全新目录的新文件名，设置 NAN_DB 指向新文件，执行下方只读检查。确认完整性结果为 ok、外键结果为空后再启动并复查目录、账号、活动局面和未完成的决定。恢复旧备份时注意已撤销的会话可能被恢复，需要按实际风险安排强制重新登录。

```powershell
$env:NAN_DB = 'D:\NewData\restored.sqlite'
node --input-type=module -e "import {DatabaseSync} from 'node:sqlite';const db=new DatabaseSync(process.env.NAN_DB,{readOnly:true});console.log(db.prepare('PRAGMA integrity_check').all(),db.prepare('PRAGMA foreign_key_check').all());db.close()"
```

### 已知运维边界

房间、对局、个人进度、申请与回执由单机数据库统一管理。过期邀请、会话、审批会定时回收，但已结算状态、历史回执、已发布版本和关闭房间的索引未配置自动删除。大规模使用前需要归档与清理制度。规则超时会被终止，共享机器资源仍受总容量约束。
