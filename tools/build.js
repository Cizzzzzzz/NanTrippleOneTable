import { build } from 'esbuild'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
const icons =
  'dice-five dice-three squares-four door-open users-three code user-circle bell arrow-right arrow-left arrow-up-right plus sign-in magnifying-glass x users armchair paper-plane-right check copy link-simple user-plus sign-out caret-down cards spade club diamond heart crown star lightning sun planet leaf sparkle lock-key'.split(
    ' ',
  )
const symbols = icons.map((name) => {
  const body = readFileSync('node_modules/@phosphor-icons/core/assets/regular/' + name + '.svg', 'utf8')
  return body.replace('<svg ', '<symbol id="' + name + '" ').replace('</svg>', '</symbol>')
})
mkdirSync('dist', { recursive: true })
writeFileSync('dist/icons.svg', '<svg xmlns="http://www.w3.org/2000/svg">' + symbols.join('') + '</svg>')
await build({
  entryPoints: ['web/app.jsx'],
  outdir: 'dist',
  minify: true,
  bundle: true,
  jsx: 'automatic',
  jsxImportSource: 'preact',
  target: 'es2022',
})
