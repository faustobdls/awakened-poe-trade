// Lists the English text pieces of the route that a helper translation does not cover.
// Usage: node routes/scripts/check-i18n.mjs pt-BR
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const lang = process.argv[2]
if (!lang) {
  console.error('usage: node routes/scripts/check-i18n.mjs <lang>')
  process.exit(2)
}
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const dict = JSON.parse(fs.readFileSync(path.join(root, 'i18n', `${lang}.json`), 'utf8'))

// same splitting as the app: pieces of text between {fragments}, comments removed
const pieces = new Set()
for (let act = 1; act <= 10; act++) {
  const text = fs.readFileSync(path.join(root, 'upstream', `act-${act}.txt`), 'utf8')
  for (let line of text.split(/\r?\n/)) {
    line = line.trim()
    if (!line || line.startsWith('//')) continue
    if (line.startsWith('#sub ')) line = line.slice(5)
    else if (line.startsWith('#')) continue
    else line = line.replace(/\s#.*$/, '')
    for (const piece of line.split(/\{[^}]*\}/).map(s => s.trim()).filter(Boolean)) pieces.add(piece)
  }
}

const ignored = new Set(['➞', '&', '+'])
const missing = [...pieces].filter(p => !ignored.has(p) && dict.terms[p] === undefined)
console.log(`${pieces.size - ignored.size}-ish pieces, ${missing.length} without translation`)
for (const m of missing) console.log('  ' + m)
process.exitCode = missing.length ? 1 : 0
