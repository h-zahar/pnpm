// main vs fix must differ only by removals of packages that were never installed; then lists fix vs pnpm 11.
import fs from 'node:fs'
const [m, f, v] = process.argv.slice(2).map(x => JSON.parse(fs.readFileSync(x))); let n = 0, ch = 0, odd = 0, dv = 0
const ev = x => x.events ?? [], c = x => x.stats?.removed ?? 0
for (const k in f) f[k].forEach((y, i) => {
  const x = m[k]?.[i]; if (!y.cmd) { if (JSON.stringify(x) !== JSON.stringify(y)) { odd++; console.log('ODD', k, JSON.stringify(x), JSON.stringify(y)) } return }
  n++
  const prev = new Set(); for (const p of f[k].slice(0, i)) for (const z of p.nm ?? []) prev.add(z)
  const gone = ev(x).filter(e => !ev(y).includes(e)), fresh = ev(y).filter(e => !ev(x).includes(e))
  const nm = JSON.stringify(x.nm) === JSON.stringify(y.nm) && x.code === y.code, falseOnly = gone.every(e => e[0] === '-')
  if (gone.length || c(x) !== c(y)) ch++
  if (!nm || fresh.length || !falseOnly || c(y) > c(x) || JSON.stringify(x.stats?.added) !== JSON.stringify(y.stats?.added)) { odd++; console.log('ODD', k, '::', y.cmd, '\n  main', x.code, x.nm, ev(x), x.stats, x.other, '\n  fix ', y.code, y.nm, ev(y), y.stats, y.other) }
})
console.log(`matrix main vs fix: ${n} steps, ${ch} changed, ${odd} odd`)
const g = x => ev(x).filter(s => s[0] === '-').map(s => s.replace(' undefined', ' (no version)')).join(', ') || '-'
for (const k in f) f[k].forEach((y, i) => { const x = v[k]?.[i]; if (!y.cmd || !x) return; if (g(x) !== g(y) || c(x) !== c(y)) { dv++; console.log(`V11 ${k} :: ${y.cmd}\n    v11: ${g(x)} count ${c(x)}\n    fix: ${g(y)} count ${c(y)}`) } })
console.log(`fix vs pnpm 11: ${dv} of ${n} differ`)
