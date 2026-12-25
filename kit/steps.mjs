// Compares the summary of each command with what left the disk. Usage: node steps.mjs <out.json> tag=bin ... | node steps.mjs --report <json> ...
import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'
import { OTHER, OWN, childEnv, cmd } from './host.mjs'
const report = process.argv[2] === '--report', out = process.argv[2], bins = report ? [] : process.argv.slice(3).map(a => { const i = a.indexOf('='); return [a.slice(0, i), a.slice(i + 1)] })
const dirs = d => { try { return fs.readdirSync(d).filter(x => !x.startsWith('.')).flatMap(x => x.startsWith('@') ? fs.readdirSync(path.join(d, x)).map(y => x + '/' + y) : [x]).map(n => [n, path.join(d, n)]) } catch { return [] } }
function disk (roots) {
  const seen = new Set(), res = new Set(), q = roots.flatMap(r => dirs(path.join(r, 'node_modules')).map(x => x[1])), tops = roots.map(r => path.join(fs.realpathSync(r), 'node_modules'))
  while (q.length) {
    let r; try { r = fs.realpathSync(q.pop()) } catch { continue }
    if (seen.has(r)) continue; seen.add(r)
    let m; try { m = JSON.parse(fs.readFileSync(path.join(r, 'package.json'))) } catch { continue }
    const p = r.split(path.sep); if (p.includes('node_modules') || p.includes('links')) res.add(m.name + '@' + m.version)
    for (const [, x] of dirs(path.join(r, 'node_modules'))) q.push(x)
    const up = m.name?.includes('/') ? path.dirname(path.dirname(r)) : path.dirname(r)
    if (path.basename(up) === 'node_modules' && !tops.includes(up)) for (const [, x] of dirs(up)) q.push(x)
  }
  return res
}
const direct = roots => new Set(roots.flatMap(r => dirs(path.join(r, 'node_modules')).map(x => x[0])))
const E = { name: 'demo', version: '1.0.0', private: true }, C = []
const add = (name, files, steps, roots = ['.']) => C.push({ name, files, steps, roots })
const bump = (n, a, b, dev) => add('bump ' + n, { 'package.json': E }, [['add', ...(dev ? ['-D'] : []), `${n}@${a}`, '--ignore-scripts'], ['add', ...(dev ? ['-D'] : []), `${n}@${b}`, '--ignore-scripts'], ['remove', n]])
const vite = (n, deps, dev) => add('vite ' + n, { 'package.json': { ...E, type: 'module', dependencies: deps, devDependencies: { ...dev, vite: '8.3.0' } } }, [['install', '--ignore-scripts'], ['add', 'ms@2.1.3', '--ignore-scripts'], ['add', '-D', 'vite@8.4.2', '--ignore-scripts'], ['update', '--ignore-scripts'], ['remove', 'vite']])
vite('vanilla-ts', {}, { typescript: '~7.1.2' })
vite('react-ts', { react: '^19.3.1', 'react-dom': '^19.3.1' }, { '@types/node': '^26.6.12', '@types/react': '^19.3.4', '@types/react-dom': '^19.3.0', '@vitejs/plugin-react': '^6.3.1', oxlint: '1.96.0', typescript: '~7.1.2' })
for (const x of [['rollup', '4.70.1', '4.70.2', 1], ['esbuild', '0.28.1', '0.28.2', 1], ['@biomejs/biome', '2.6.9', '2.6.10', 1], ['turbo', '2.11.13', '2.11.14', 1], ['@swc/core', '1.16.22', '1.16.30', 1], ['sharp', '0.35.5', '0.35.6'], ['next', '16.5.0', '16.5.1'], ['tsup', '8.5.1', '9.0.0', 1], ['vitest', '5.1.1', '5.1.2', 1], ['chokidar', '3.5.3', '3.6.0'], ['express', '4.21.1', '4.21.2'], ['webpack', '5.112.2', '5.113.0', 1]]) bump(...x)
const I = '--ignore-scripts', [o, o1, o2] = OTHER, [w, w1, w2] = OWN
for (const linker of ['isolated', 'hoisted']) {
  const ws = { 'pnpm-workspace.yaml': `nodeLinker: ${linker}\n` }
  add('direct optional ' + linker, { ...ws, 'package.json': { ...E, dependencies: { ms: '2.1.2' }, optionalDependencies: { [o]: o1, [w]: w1 } } }, [['install', I], ['add', 'ms@2.1.3', I], ['update', I], ['install', '--force', I], ['add', '-O', `${o}@${o2}`, I], ['add', '-O', `${w}@${w2}`, I], ['remove', w], ['remove', 'ms'], ['remove', o]])
  add('node runtime ' + linker, { ...ws, 'package.json': { ...E, dependencies: { ms: '2.1.3' }, optionalDependencies: { [o]: o1 }, devEngines: { runtime: { name: 'node', version: '26.0.0-rc.1', onFail: 'download' } } } }, [['install', I], ['add', 'ms@2.1.2', I], ['install', '--no-runtime', I], ['add', 'ms@2.1.3', I], ['remove', 'ms']])
}
add('hoisted rollup', { 'package.json': E, 'pnpm-workspace.yaml': 'nodeLinker: hoisted\n' }, [['add', 'rollup@4.70.1'], ['add', 'rollup@4.70.2'], ['remove', 'rollup']])
add('global store rollup', { 'package.json': E, 'pnpm-workspace.yaml': 'enableGlobalVirtualStore: true\n' }, [['add', 'rollup@4.70.1'], ['add', 'rollup@4.70.2'], ['remove', 'rollup']])
add('workspace', { 'package.json': E, 'pnpm-workspace.yaml': 'packages: ["a","b"]\n', 'a/package.json': { name: 'a', version: '1.0.0', devDependencies: { vite: '8.4.1' } }, 'b/package.json': { name: 'b', version: '1.0.0', devDependencies: { esbuild: '0.28.1' } } }, [['install', I], ['--filter', 'a', 'add', '-D', 'vite@8.4.2', I], ['--filter', 'b', 'remove', 'esbuild'], ['install', I]], ['.', 'a', 'b'])
const res = {}
for (const [tag, bin] of bins) {
  const env = childEnv(path.join(os.tmpdir(), 'kit-store-' + tag)); res[tag] = []
  for (const c of C) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-'))
    for (const [f, v] of Object.entries(c.files)) { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), typeof v === 'string' ? v : JSON.stringify(v)) }
    const R = c.roots.map(r => path.join(d, r)); let b = disk(R), bl = direct(R)
    for (const s of c.steps) {
      const x = spawnSync(...cmd(bin, s), { cwd: d, encoding: 'utf8', env, timeout: 240000 })
      const text = (x.stdout + x.stderr).replace(/\r/g, '').replace(/\x1b\[[0-9;]*m/g, ''), a = disk(R), al = direct(R)
      const line = (text.match(/^(?:Packages:|\S+ +\|) +(?:\+\d+ *)?(?:-\d+)?.*$/gm) ?? []).filter(l => /[+-]\d/.test(l) && !/Progress/.test(l)).at(-1) ?? ''
      res[tag].push({ step: `${c.name}: ${s.filter(z => z !== I).join(' ')}`, printed: +(line.match(/ -(\d+)/)?.[1] ?? 0), disk: [...b].filter(k => !a.has(k)).length, ghosts: [...text.matchAll(/^- (\S+)/gm)].map(m => m[1]).filter(n => !bl.has(n) && n !== 'node' && !(s[0] === 'remove' && s.includes(n))), listed: [...text.matchAll(/^- (.+)$/gm)].map(m => m[1]), exit: x.status, tail: x.status ? text.slice(-400) : undefined })
      b = a; bl = al
    }
    try { fs.rmSync(d, { recursive: true, force: true }) } catch {}
  }
}
if (!report) { fs.writeFileSync(out, JSON.stringify(res)); process.exit(0) }
for (const f of process.argv.slice(3)) Object.assign(res, JSON.parse(fs.readFileSync(f)))
for (const t of Object.keys(res)) bins.push([t])
const bad = r => r.printed !== r.disk || r.ghosts.length > 0
const f = r => `-${r.printed}${r.ghosts.length ? ' ghost:' + r.ghosts : ''}${r.exit ? ' EXIT ' + r.exit : ''}`
let worse = 0
console.log(`host ${process.platform}-${process.arch}; other=${o} own=${w}\n${'step'.padEnd(62)}disk | ${bins.map(x => x[0]).join(' | ')}`)
res[bins[0][0]].forEach((_, i) => { const rs = bins.map(([t]) => res[t][i]); const fix = res.fix?.[i]; const flag = fix && bad(fix) ? 'fix != disk' : ''; console.log(`${rs[0].step.padEnd(62).slice(0, 62)}-${fix?.disk ?? rs[0].disk} | ${rs.map(f).join(' | ')}  ${flag}`) })
for (const [t] of bins) { console.log(`${t}: ${res[t].filter(bad).length} of ${res[t].length} steps differ from the disk, ${res[t].filter(r => r.exit).length} failed`); for (const r of res[t]) if (r.exit) console.log('  FAILED', r.step, r.tail) }
