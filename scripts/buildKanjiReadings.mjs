import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = 'https://www.edrdg.org/kanjidic/kanjidic2.xml.gz'

function foldKana(text) {
  let out = ''
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0
    if (code >= 0x30a1 && code <= 0x30f6) out += String.fromCodePoint(code - 0x60)
    else out += ch
  }
  return out
}

function collectKanji(dir, found) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      collectKanji(path, found)
      continue
    }
    if (!entry.name.endsWith('.json')) continue
    const words = JSON.parse(readFileSync(path, 'utf8'))
    if (!Array.isArray(words)) continue
    for (const word of words) {
      const write = typeof word.jp_write === 'string' ? word.jp_write : ''
      for (const ch of write) {
        if (/\p{Script=Han}/u.test(ch)) found.add(ch)
      }
    }
  }
}

const needed = new Set()
collectKanji(join(root, 'public/data/words'), needed)

const response = await fetch(source)
if (!response.ok) throw new Error(`KANJIDIC2 下载失败: ${response.status}`)
const xml = gunzipSync(Buffer.from(await response.arrayBuffer())).toString('utf8')

const table = new Map()
for (const block of xml.matchAll(/<character>([\s\S]*?)<\/character>/g)) {
  const literal = block[1].match(/<literal>([^<]+)<\/literal>/)?.[1]
  if (!literal || !needed.has(literal)) continue
  const list = []
  for (const reading of block[1].matchAll(/<reading r_type="(ja_on|ja_kun)">([^<]+)<\/reading>/g)) {
    let value = reading[2]
    if (reading[1] === 'ja_kun') value = value.split('.')[0].replace(/-/g, '')
    value = foldKana(value)
    if (value) list.push(value)
  }
  table.set(literal, [...new Set(list)])
}

const missing = [...needed].filter((ch) => !table.has(ch)).sort()
const lines = [...table.keys()].sort().map((ch) => {
  const values = table.get(ch).map((item) => `'${item}'`).join(', ')
  return `  '${ch}': [${values}],`
})

const file = `/**
 * 词库书写用字的音读与训读。
 * 摘自 EDRDG KANJIDIC2，只保留本词库出现的汉字，训读只留点号前的部分。
 * 许可：https://www.edrdg.org/edrdg/licence.html （Creative Commons Attribution-ShareAlike 4.0）
 */
export const kanjiReadings: Record<string, readonly string[]> = {
${lines.join('\n')}
}
`

writeFileSync(join(root, 'src/data/kanjiReadings.ts'), file, 'utf8')
console.log(`wrote ${table.size} kanji, missing ${missing.length}: ${missing.join('')}`)
