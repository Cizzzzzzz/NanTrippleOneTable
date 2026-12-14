# 本机美术和音效来源

下载于 2026-12-14。下表中 OpenGameArt 各来源页面均标明 CC0，保留下载包以便核对。网页仅使用列出的位图、矢量图和声音，原压缩包不由本机 HTTP 服务提供。

| 资源 | 作者及来源 | 用途 |
| --- | --- | --- |
| Gems_-_No_Background.zip | Cethiel [Gems & Jewels](https://opengameart.org/content/gems-jewels) | 蓝、绿、红宝石 |
| Card_0.zip、Update.zip | Cethiel [Card Template](https://opengameart.org/content/card-template-0) | 桌角、费用区和牌背装饰 |
| gem-ocal-scalable_0.zip | AntumDeluge 汇集 [CC0 Gem Icons](https://opengameart.org/content/cc0-gem-icons) | 钻石和玛瑙 |
| ingot-ocal-scalable_20201227.zip | AntumDeluge 汇集 [CC0 Ingot Icons](https://opengameart.org/content/cc0-ingot-icons) | 黄金 |
| boardgamePack_v2.zip | Kenney [Boardgame Pack](https://opengameart.org/content/boardgame-pack) | 五色筹码、牌背、碰撞和翻牌声音 |
| assetsgemstonesv2.zip | Wenrexa [Gem Stones](https://opengameart.org/content/assets-free-ui-sprites-gem-stones) | 备选资源，默认不显示 |
| wood.jpg | Poly Haven [Dark Wood](https://polyhaven.com/a/dark_wood) · [授权](https://polyhaven.com/license) | 本机桌面木纹 |
| gallery 目录 | [The Metropolitan Museum of Art 开放获取计划](https://www.metmuseum.org/hubs/open-access) | 32 幅作品，22 张风景和城市场景、8 张人物、另 2 张头像。两张头像同时用于人物 |
| paintings 目录 | [内置 ImageGen 增补插图](PAINTINGS.md) | 产地 13、航路 13、商埠 12，合计 38 张竖版 PNG，按牌号独立绑定 |
| 界面线性图标 | [Lucide](https://lucide.dev/license) | 通过 npm 的 lucide-static 获取，许可文本附在前端产物及 licenses 目录 |

每幅 JPG 都有对应的 JSON，保留 objectID、作者、原名、日期、馆藏链接、原图下载链接与 isPublicDomain 标记。显示采用 CSS 裁切、缩放、遮罩和色彩调整。中文短名用于本地游戏。下载素材与新增文件的摘要见 [SHA256SUMS](SHA256SUMS)。

## 本地映射

[映射表](mapping.json) 随构建打包。gems 和 chips 从钻石、蓝宝石、祖母绿、红宝石到玛瑙顺序排列，gems 的第六位是黄金。decks 顺序是产地、航路、商埠。avatars 以本地头像数字编号取图。catalogue.js 中的 art 是对应画作编号。910001–910013、920001–920013 和 930001–930012 对应 paintings 中的 PNG。编号为 4 开头的馆藏作品保留原始 JPG 和元数据。

需要接入自己有权使用的图片时，可在 gallery 放入数字名的 JPG，例如 900001.jpg。将 mapping.json 的 cards 设成 `{"m000":900001}` 可单独替换一张商贸牌的图片。paintings 可用原画编号映射到新的数字文件名，cards 优先。头像可通过 avatars 的 "0" 等键分别替换。请另存新增作品的授权信息。运行 `npm run build` 后刷新页面。自动测试核验这里随包的 32 条博物馆记录，新增馆藏记录时请同步更新目录清单与测试。

pieces 和 sounds 由 scripts/unpack.ps1 从 downloads 按白名单提取。仅在需重提取时用 PowerShell 7 从项目根运行。重新提取会覆盖同名文件。新增、替换图片时请保留自己的备份。2.2.0 使用 prepare-media.js 将运行图按用途导出。原图保留于本机开发包，预览和平台使用同一份清单，按需读取 dist/resources。单独下载的原始素材压缩包不参与平台运行。

## 馆藏目录

- [435581 · Portrait of a Young Man](https://www.metmuseum.org/art/collection/search/435581)　Antonello da Messina (Antonello di Giovanni d'Antonio)
- [435802 · Portrait of a Young Man](https://www.metmuseum.org/art/collection/search/435802)　Bronzino (Agnolo di Cosimo di Mariano)
- [435842 · A State Yacht and Other Craft in Calm Water](https://www.metmuseum.org/art/collection/search/435842)　Jan van de Cappelle
- [435909 · View of La Crescenza](https://www.metmuseum.org/art/collection/search/435909)　Claude Lorrain (Claude Gellée)
- [435973 · Italian Landscape](https://www.metmuseum.org/art/collection/search/435973)　Camille Corot
- [436489 · Francesco Sassetti (1421–1490) and His Son Teodoro](https://www.metmuseum.org/art/collection/search/436489)　Domenico Ghirlandaio (Domenico Bigordi)
- [436596 · Venice from the Bacino di San Marco](https://www.metmuseum.org/art/collection/search/436596)　Francesco Guardi
- [436598 · Santa Maria della Salute](https://www.metmuseum.org/art/collection/search/436598)　Francesco Guardi
- [436599 · The Grand Canal above the Rialto](https://www.metmuseum.org/art/collection/search/436599)　Francesco Guardi
- [436652 · Entrance to a Village](https://www.metmuseum.org/art/collection/search/436652)　Meyndert Hobbema
- [436739 · Portrait of a Woman](https://www.metmuseum.org/art/collection/search/436739)　Italian (Florentine) Painter (possibly Jacopo Zucchi, Florence 1541–1590 Rome)
- [436817 · A Mountainous Landscape with a Waterfall](https://www.metmuseum.org/art/collection/search/436817)　Kerstiaen de Keuninck
- [436896 · Portrait of a Woman with a Man at a Casement](https://www.metmuseum.org/art/collection/search/436896)　Fra Filippo Lippi
- [437146 · Portrait of a Woman](https://www.metmuseum.org/art/collection/search/437146)　Francesco Montemezzano
- [437241 · Portrait of a Young Man](https://www.metmuseum.org/art/collection/search/437241)　Bernardino Detti
- [437322 · Portrait of a Woman](https://www.metmuseum.org/art/collection/search/437322)　Piero del Pollaiuolo (Piero di Jacopo Benci)
- [437547 · Grainfields](https://www.metmuseum.org/art/collection/search/437547)　Jacob van Ruisdael
- [437585 · Market by the Seashore](https://www.metmuseum.org/art/collection/search/437585)　Salomon van Ruysdael
- [437589 · Ferry near Gorinchem](https://www.metmuseum.org/art/collection/search/437589)　Salomon van Ruysdael
- [437590 · View of the Town of Alkmaar](https://www.metmuseum.org/art/collection/search/437590)　Salomon van Ruysdael
- [437610 · Portrait of a Man](https://www.metmuseum.org/art/collection/search/437610)　Andrea del Sarto (Andrea d'Agnolo)
- [437859 · Portrait of a Woman](https://www.metmuseum.org/art/collection/search/437859)　Giovanni di Francesco del Cervelliera
- [437876 · Entrance to a Dutch Port](https://www.metmuseum.org/art/collection/search/437876)　Willem van de Velde II
- [437886 · Harbor Scene with a Grotto and Fishermen Hauling in Nets](https://www.metmuseum.org/art/collection/search/437886)　Joseph Vernet
- [437914 · Calm Sea](https://www.metmuseum.org/art/collection/search/437914)　Simon de Vlieger
- [437941 · Lake Nemi and Genzano from the Terrace of the Capuchin Monastery](https://www.metmuseum.org/art/collection/search/437941)　Richard Wilson
- [438100 · The Grand Canal, Venice, Looking South toward the Rialto Bridge](https://www.metmuseum.org/art/collection/search/438100)　Canaletto (Giovanni Antonio Canal)
- [438103 · Campo Sant'Angelo, Venice](https://www.metmuseum.org/art/collection/search/438103)　Canaletto (Giovanni Antonio Canal)
- [438640 · Mountainous Landscape at Vicovaro](https://www.metmuseum.org/art/collection/search/438640)　Simon Denis
- [459030 · The Bacino, Venice, with the Dogana and a Distant View of the Isola di San Giorgio](https://www.metmuseum.org/art/collection/search/459030)　Luca Carlevaris
- [459052 · A Goldsmith in his Shop](https://www.metmuseum.org/art/collection/search/459052)　Petrus Christus
- [459598 · The Grand Canal with the Rialto Bridge, from the North](https://www.metmuseum.org/art/collection/search/459598)　Bernardo Bellotto
