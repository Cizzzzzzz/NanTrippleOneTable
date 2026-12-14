import { build } from 'esbuild'
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
const base='dist/local/'
mkdirSync(base+'dist/resources',{recursive:true})
const pkg=JSON.parse(readFileSync('dist/release.json','utf8'))
for(const file of ['lab.js','lab.html','preview.json','ASSETS.md','BARLOW-OFL.txt','dist/release.json'])
  copyFileSync(file,base+file)
for (const e of pkg.resources.entries) {
  const key=e.sha256+'.'+e.path.split('.').at(-1)
  copyFileSync('dist/resources/'+key,base+'dist/resources/'+key)
}
await build({entryPoints:['preview.js'],outfile:base+'server.mjs',bundle:true,format:'esm',platform:'node',target:'node24'})
writeFileSync(base+'play.cmd','@echo off\r\ncd /d "%~dp0"\r\nnode server.mjs\r\nif errorlevel 1 pause\r\n')
writeFileSync(base+'README.txt','四色牌桌 · 本机版 '+pkg.manifest.version+'\r\n安装 Node.js 24.13 或更高版本。解压全部文件，双击 play.cmd，或在本目录运行 node server.mjs。\r\n打开 http://127.0.0.1:19846/ 。如果本机试玩服务已运行，直接打开网址即可。\r\n默认与三名电脑对手同桌。左上角返回房间可另开 2 至 10 人的电脑陪玩、同机轮流或多窗口桌，然后选择基础或扩展模式。\r\n点击可出的手牌，再点一次或拖到明牌上。左侧牌背摸牌。剩两张时，可先点报单再出牌。右上角书本图标查看完整玩法。\r\n同机轮流模式允许切换座位，请仅与互相信任的玩家使用。关闭服务会结束本地房间。\r\n')
