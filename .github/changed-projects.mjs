// Use Git trees, not the path filters' truncated file lists. Never execute project code here.
import { execFileSync } from 'node:child_process'
import { appendFileSync } from 'node:fs'
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd()
const pr = process.env.GITHUB_EVENT_NAME === 'pull_request'
let base = pr ? 'HEAD^1' : process.env.BEFORE
if (!base || /^0+$/.test(base)) {
  base = git('merge-base', 'origin/main', 'HEAD')
} else if (!pr && !/^[a-f0-9]{40}$/.test(base)) throw Error('Invalid base SHA')
const paths = git('diff', '--no-renames', '--name-only', '-z', base, 'HEAD').split('\0').filter(Boolean)
const ids = new Set()
let platform = false
for (const name of paths) {
  if (!name.startsWith('projects/')) {
    platform = true
    continue
  }
  const id = name.split('/')[1]
  if (!/^[a-z][a-z0-9-]{1,39}$/.test(id)) throw Error('Invalid game directory')
  ids.add(id)
}
if (pr && ids.size && (platform || ids.size > 1)) {
  throw Error('每个游戏 PR 只能改动一个 projects/<gameId>/ 目录。请拆分平台和其他游戏的变更。')
}
const games = [...ids].sort()
for (const id of games) {
  const tree = 'HEAD:projects/' + id
  const paths = git('ls-tree', '-r', '-z', tree).split('\0').filter(Boolean)
  if (paths.some(entry => !/^100(644|755) blob /.test(entry))) throw Error('Links and submodules are not allowed')
  if (JSON.parse(git('show', tree + '/game.json')).id !== id) throw Error('Game ID mismatch: ' + id)
}
const summary = 'platform=' + platform + '\ngames=' + JSON.stringify(games)
console.log(summary)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, summary + '\n')
