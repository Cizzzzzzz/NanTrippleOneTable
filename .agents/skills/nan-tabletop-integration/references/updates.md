# 单款游戏更新交付清单

1. 确认获授权的唯一游戏 ID、项目目录与目标大厅。读取 `/.well-known/nan-platform.json` 中的 updates、releaseSchema、resources。通过 updates.status 检查线上版本。未列出可能是首次交付、候选或下架，不代表 ID 可占用。离线时说明未核验的能力，不凭猜测更改平台。
2. 网站仓库只提交 `projects/<gameId>/` 内的变更。只更新自己的代码、资源、game.json、package.json 与锁文件。每个改包都给新版本。候选也不可覆盖。独立站使用永久版本路径，保留上个入口。大厅封面可选 `boot/cover.webp`，所有媒体均为公开资源。
3. 对支持 updates.format=1 的签名工程，在 release.json 顶层附 `"compatibility":{"saveSchema":1,"reads":[1],"notes":""}`。saveSchema 为写入的正整数，reads 包含自己和已实测能读取的格式，最多 32 项。notes 可省略，最多 500 字符。模板读取 compatibility.json。旧平台未声明支持时先确认格式，禁止修改已签名文件。网页模板及外站按原清单提交，另附兼容说明。
4. 准备本项目测试存档，验证新版本能读取旧存档、旧版能否读取新版写入的数据。若回退不兼容，明确风险与可逆方案，不直接操作平台库。没有存档功能也要说明。禁止为过检编造 reads。
5. 用本项目依赖执行测试和构建。新签名版本运行 `node "<Skill目录>/scripts/check.mjs" . <分配ID> release --require-compatibility`，核对锁文件根包、package.json 和 game.json 版本。验证最小和最大席位、局面投影恢复、观众与私密数据、冷启动、变更资源与回退。只在获准的隔离联调环境验证维护行为。宿主负责暂停新局、截止后中止和返回原好友房。游戏无需轮询后台或持有发布权限。旧控制权、局面和待发动作不得带到新局。
6. 交付 ID、旧版和新版、协议、具体变更、时间建议、资源变化、存档兼容与回退结果、测试证据及未验项。签名工程交付 dist/release.json、dist/release.sig、引用的 dist/resources/、SHA-256。禁止分发签名私钥。
7. 维护端依据 updates.guide 处理预检、证书、审批、维护与正式开放。游戏开发者不执行生产命令，禁止自行切 active、重启平台、发布其他游戏或把整个工作区打包。
