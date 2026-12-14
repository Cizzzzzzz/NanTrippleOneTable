# 潮汐泡泡战本地验收记录

2026-12-14　Windows · Node 24.13.0 · Chrome · SDK v1

## 制品

| 项目 | 本次结果 |
|---|---|
| 本地游戏 ID | tide-pop |
| 清单版本及驱动 | 1.1.0 · tide-pop-v1 |
| 模式 | 自定义规则，1 至 4 位真人，支持旁观和电脑补位 |
| 交付文件 | dist/release.json，583068 字节，format 1，未签名 |
| SHA-256 | 65cac420887d459bb50bf18d817398e1cf0bf9438fbc5b2c1ec5559cc89d71e8 |

本地目标 ID 在生成工程前选定，已检查 4310 公开目录和版本契约。该大厅未安装该版本。公开发现接口未声明 resources，游戏使用代码绘图和音效，不需要加载额外资源。平台维护者没有在本次任务中分配正式 ID 或绑定公钥。

## 可复现检查

- 独立工程内执行 npm test，通过 21 项。新增全地图通路与出生区检查、选图权限和回执、传送带、传送门、冰面、加速板、泥潭、喷泉与 20 张地图的电脑对局结算及快照恢复。覆盖非连续席位、身份、头像 0、观众投影、动作校验、控制权交接、房间恢复、移动碰撞、连锁水浪、拾取、护盾、伤害、计分和电脑对局。
- npm run build 和接入 Skill 的 check.mjs 通过。检查目标为 tide-pop，模式为 release。
- npm run test:release 从打包后的 JSON 读取 worker，执行 36 次独立 Node 进程调用。每次限制 64 MiB 老生代、3.5 秒和 2 MiB 输出，逐一切换 20 张地图，验证开局锁图，检查 setup、project、act、拒绝越权、补时、位移、放弹和非连续席位分数顺序。
- 在本项目的 output/clean-1.1.0 中只复制本工程输入，排除先前的 dist 和 node_modules。执行 npm ci --offline、npm test、npm run build、npm run check、npm run test:release，依赖均解析到副本内，SHA-256 相同。未在独立物理机或 Docker 内测试。
- 预览运行后，在本项目目录用 Playwright CLI 打开 http://127.0.0.1:24390/，用 run-code --filename 分别执行下表脚本。截图位于 output/playwright。

| 脚本 | 验收结果 |
|---|---|
| scripts/maps.pw | 两名玩家逐张切换 20 张地图，另一端同步。通过传送带和传送门筛选、随机选图、对战锁图、星门穿越、旁观及刷新检查。修正受邀玩家刷新会额外占座的问题，开局前后均保留原身份 |
| scripts/slide.pw | 平移验证。Chrome 中向右两格再向下两格，采集 213 帧，两个方向各覆盖 65 个像素位置。横移高度恒定，竖移横坐标恒定，停下后保持原位 |
| scripts/duel.pw | 点击邀请并打开新标签页，双人加旁观。双端移动并放弹，一人躲避，一人扣血。破箱拾取后刷新保留弹量和 ID，三端同时结算，刷新终局后回房再战通过 |
| scripts/four.pw | 四个玩家加一个观众，四端同时放弹，五个窗口一致显示四人各剩两颗心 |
| scripts/sdk-fixture.pw | 模拟网站宿主，不带本机预览标记。实测 SDK 消息桥、座位 2 与 4、完整局内 ID、头像 0、超时查询原命令回执、控制权转移、旁观禁用和 back |
| scripts/mobile.pw | 模拟触屏点击头像、移动、放弹、避开水浪、拾取。检查 320、375、390、412、800、844、1024 像素宽度下的操作区 |

[选图面板](output/playwright/atlas.png) · [手机选图](output/playwright/map-mobile-list.png) · [双月星港传送](output/playwright/warp.png) · [齿轮车间](output/playwright/stage-8.png) · [星环终点](output/playwright/stage-20.png)
 
[原版桌面](output/playwright/desktop.png) · [手机](output/playwright/phone-play.png) · [双人水浪](output/playwright/splash.png) · [四人同步](output/playwright/four.png) · [模拟身份](output/playwright/sdk-fixture.png) · [结算](output/playwright/result.png)

## 仍待网站联调

未更改大厅、账号、运行库、密钥或其他游戏。未执行正式登记、签名、安装、升级或回退。浏览器中的本机试玩身份和 SDK 测试身份都是模拟数据。仍需获准的真实账号房间核对邀请、身份及头像图集、多人高频窗口争用、时钟推进、控制权交接和结算。局域网模式未对外开启，未使用实体手机或跨设备网络实测。
