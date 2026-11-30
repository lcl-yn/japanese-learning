# 桌面单词表书写注音 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 桌面单词表的主词书写在假名可见时标出振假名：读音表只有一种切法才逐字拆开，否则整段盖住。

**Architecture:** `alignRuby` 用传入的读音表把书写和假名切成 `{ base, reading }[]`。`kanjiReadings.ts` 只收词库书写里出现的汉字，由脚本从 KANJIDIC2 生成。`WordListTable` 只在书写列第一行、且假名格可见时用 `<ruby>` 画出这些片段。

**Tech Stack:** Vue 3、TypeScript、Vitest、Element Plus 表格、Node 脚本（无新依赖）

**Spec:** `docs/superpowers/specs/2026-11-30-desktop-furigana-design.md`

## Global Constraints

- 只改桌面 `WordListTable`。手机、放大弹层、练习、考试、添加和修改单词不改
- 只给 `wordFormLines` 的第一行（主词）加注音。连用形、ます形不加
- 假名格不可见（`isJpCellVisible` 为 false）时不画注音。书写格隐藏时仍是「***隐藏***」
- 不改词条 JSON。`ぢ`/`じ`、`づ`/`ず` 不做等价
- 读音表文件头保留 EDRDG KANJIDIC2 的署名和许可
- 有业务含义的函数写简短中文注释，格式对齐 `src/utils/wordDisplay.ts`。不用 `any`
- 未经用户明确要求不要 `git commit`

---

## File Structure

| Path | Responsibility |
|------|----------------|
| `src/utils/rubyAlign.ts` | 书写与假名对齐。读音表由参数传入 |
| `src/utils/rubyAlign.spec.ts` | 拆开、促音、连浊、整段盖住、假名不标 |
| `scripts/buildKanjiReadings.mjs` | 扫描词库汉字，从 KANJIDIC2 生成读音表 |
| `src/data/kanjiReadings.ts` | 生成结果。键是汉字，值是平假名读音 |
| `src/components/WordListTable.vue` | 第一行渲染注音 |
| `.cursor/rules/project-map.mdc` | 补一句桌面书写列注音 |

---

### Task 1: `alignRuby` 与单测

**Files:**
- Create: `src/utils/rubyAlign.ts`
- Test: `src/utils/rubyAlign.spec.ts`

**Interfaces:**
- Consumes: 无
- Produces:

```ts
export interface RubySpan {
  base: string
  /** 盖在 base 上的原文假名。上面不标时为空字符串。 */
  reading: string
}

export function alignRuby(
  jpWrite: string,
  jp: string,
  readings: Readonly<Record<string, readonly string[]>>,
): RubySpan[]
```

- [ ] **Step 1: 写失败单测**

建立 `src/utils/rubyAlign.spec.ts`：

```ts
import { describe, expect, it } from 'vitest'
import { alignRuby } from './rubyAlign'

const tenran = { 展: ['てん'], 覧: ['らん'], 会: ['かい', 'え'] }
const school = { 学: ['がく'], 校: ['こう'] }
const today = { 今: ['こん', 'きん', 'いま'], 日: ['にち', 'じつ', 'ひ', 'か', 'び'] }
const adult = { 大: ['だい', 'たい', 'おお'], 人: ['じん', 'にん', 'ひと'] }
const letter = { 手: ['しゅ', 'て'], 紙: ['し', 'かみ'] }

describe('alignRuby', () => {
  it('splits a kanji compound when only one segmentation matches', () => {
    expect(alignRuby('展覧会', 'てんらんかい', tenran)).toEqual([
      { base: '展', reading: 'てん' },
      { base: '覧', reading: 'らん' },
      { base: '会', reading: 'かい' },
    ])
  })

  it('applies sokuon when く becomes っ', () => {
    expect(alignRuby('学校', 'がっこう', school)).toEqual([
      { base: '学', reading: 'がっ' },
      { base: '校', reading: 'こう' },
    ])
  })

  it('puts the kanji reading on the kanji and leaves okurigana plain', () => {
    expect(alignRuby('食べる', 'たべる', { 食: ['た', 'く'] })).toEqual([
      { base: '食', reading: 'た' },
      { base: 'べる', reading: '' },
    ])
  })

  it('anchors on kana that sits between kanji', () => {
    expect(alignRuby('入り口', 'いりぐち', {})).toEqual([
      { base: '入', reading: 'い' },
      { base: 'り', reading: '' },
      { base: '口', reading: 'ぐち' },
    ])
  })

  it('groups jukujikun that the reading table cannot segment', () => {
    expect(alignRuby('今日', 'きょう', today)).toEqual([{ base: '今日', reading: 'きょう' }])
    expect(alignRuby('大人', 'おとな', adult)).toEqual([{ base: '大人', reading: 'おとな' }])
  })

  it('groups a run when two segmentations both match', () => {
    expect(alignRuby('甲乙', 'かんき', { 甲: ['か', 'かん'], 乙: ['んき', 'き'] })).toEqual([
      { base: '甲乙', reading: 'かんき' },
    ])
  })

  it('voices the second kanji for rendaku', () => {
    expect(alignRuby('手紙', 'てがみ', letter)).toEqual([
      { base: '手', reading: 'て' },
      { base: '紙', reading: 'がみ' },
    ])
  })

  it('does not treat じ as the rendaku of ち', () => {
    expect(alignRuby('甲乙', 'たじ', { 甲: ['た'], 乙: ['ち'] })).toEqual([
      { base: '甲乙', reading: 'たじ' },
    ])
    expect(alignRuby('甲乙', 'たぢ', { 甲: ['た'], 乙: ['ち'] })).toEqual([
      { base: '甲', reading: 'た' },
      { base: '乙', reading: 'ぢ' },
    ])
  })

  it('leaves an all-kana word unmarked', () => {
    expect(alignRuby('ひらがな', 'ひらがな', {})).toEqual([{ base: 'ひらがな', reading: '' }])
  })

  it('keeps the original katakana slice when the reading is katakana', () => {
    expect(alignRuby('学生', 'ガクセイ', { 学: ['がく'], 生: ['せい'] })).toEqual([
      { base: '学', reading: 'ガク' },
      { base: '生', reading: 'セイ' },
    ])
  })

  it('falls back to one span when kana in the writing does not match', () => {
    expect(alignRuby('食べる', 'たべるう', { 食: ['た'] })).toEqual([
      { base: '食べる', reading: 'たべるう' },
    ])
  })

  it('returns the writing with no reading when either side is blank', () => {
    expect(alignRuby('  ', 'てん', {})).toEqual([{ base: '', reading: '' }])
    expect(alignRuby('展', '  ', { 展: ['てん'] })).toEqual([{ base: '展', reading: '' }])
  })
})
```

- [ ] **Step 2: 跑单测，确认失败**

Run: `npx vitest run src/utils/rubyAlign.spec.ts`

Expected: FAIL，`alignRuby` 未定义。

- [ ] **Step 3: 实现 `alignRuby`**

建立 `src/utils/rubyAlign.ts`：

```ts
export interface RubySpan {
  base: string
  /** 盖在 base 上的原文假名。上面不标时为空字符串。 */
  reading: string
}

const VOICE: Readonly<Record<string, readonly string[]>> = {
  か: ['が'],
  き: ['ぎ'],
  く: ['ぐ'],
  け: ['げ'],
  こ: ['ご'],
  さ: ['ざ'],
  し: ['じ'],
  す: ['ず'],
  せ: ['ぜ'],
  そ: ['ぞ'],
  た: ['だ'],
  ち: ['ぢ'],
  つ: ['づ'],
  て: ['で'],
  と: ['ど'],
  は: ['ば', 'ぱ'],
  ひ: ['び', 'ぴ'],
  ふ: ['ぶ', 'ぷ'],
  へ: ['べ', 'ぺ'],
  ほ: ['ぼ', 'ぽ'],
}

const SOKUON_END = new Set(['く', 'き', 'ち', 'つ'])
const SOKUON_NEXT = new Set([...'かきくけこさしすせそたちつてとぱぴぷぺぽ'])

/**
 * 全角片假名折成平假名，供书写和读音对齐。画面上仍用原字符。
 *
 * @param text 书写或读音原文
 * @return 与原文等长的平假名串。ヴ 折成 ゔ，ー 不动
 */
function foldKana(text: string): string {
  let out = ''
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0
    if (code >= 0x30a1 && code <= 0x30f6) out += String.fromCodePoint(code - 0x60)
    else out += ch
  }
  return out
}

function isKanji(ch: string): boolean {
  return ch === '々' || /\p{Script=Han}/u.test(ch)
}

function isKana(ch: string): boolean {
  if (ch === 'ー') return true
  return /\p{Script=Hiragana}|\p{Script=Katakana}/u.test(ch)
}

type Token = { kind: 'kanji' | 'kana' | 'other'; text: string; norm: string }

function tokenize(write: string): Token[] {
  const tokens: Token[] = []
  for (const ch of write) {
    const kind: Token['kind'] = isKanji(ch) ? 'kanji' : isKana(ch) ? 'kana' : 'other'
    const last = tokens[tokens.length - 1]
    if (last && last.kind === kind) {
      last.text += ch
      last.norm += foldKana(ch)
    } else {
      tokens.push({ kind, text: ch, norm: foldKana(ch) })
    }
  }
  return tokens
}

function candidates(
  ch: string,
  index: number,
  readings: Readonly<Record<string, readonly string[]>>,
): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const add = (value: string) => {
    if (!value || seen.has(value)) return
    seen.add(value)
    out.push(value)
  }
  for (const reading of readings[ch] ?? []) {
    add(reading)
    if (index === 0) continue
    const voiced = VOICE[reading[0] ?? '']
    if (!voiced) continue
    const rest = reading.slice(1)
    for (const item of voiced) add(item + rest)
  }
  return out
}

/** 字典读音在 chunk 的 ri 处能吃掉的长度。促音把结尾的 く、き、ち、つ 换成 っ。 */
function matchLengths(chunk: string, ri: number, reading: string): number[] {
  const lengths: number[] = []
  if (chunk.startsWith(reading, ri)) lengths.push(reading.length)
  const last = reading[reading.length - 1]
  if (last && SOKUON_END.has(last)) {
    const stem = reading.slice(0, -1)
    const markAt = ri + stem.length
    const next = chunk[markAt + 1]
    if (chunk.startsWith(stem, ri) && chunk[markAt] === 'っ' && next && SOKUON_NEXT.has(next)) {
      const len = stem.length + 1
      if (!lengths.includes(len)) lengths.push(len)
    }
  }
  return lengths
}

/**
 * 把一段连续汉字的读音拆开。
 * 只有一种拆法时返回每个字对应的读音片段；否则返回 null，调用方整段盖住。
 *
 * @param chars 这一串汉字
 * @param chunk 折成平假名后的读音
 * @param readings 汉字到平假名读音
 * @return 与 chars 等长的读音片段；不能唯一拆开时为 null
 */
function splitKanjiRun(
  chars: string[],
  chunk: string,
  readings: Readonly<Record<string, readonly string[]>>,
): string[] | null {
  const found: string[][] = []
  const acc: string[] = []

  const walk = (ci: number, ri: number) => {
    if (found.length > 1) return
    if (ci === chars.length) {
      if (ri === chunk.length) found.push([...acc])
      return
    }
    const seen = new Set<number>()
    for (const reading of candidates(chars[ci] ?? '', ci, readings)) {
      for (const len of matchLengths(chunk, ri, reading)) {
        if (seen.has(len)) continue
        seen.add(len)
        acc.push(chunk.slice(ri, ri + len))
        walk(ci + 1, ri + len)
        acc.pop()
      }
    }
  }

  walk(0, 0)
  return found.length === 1 ? (found[0] ?? null) : null
}

/**
 * 把日文书写和假名切成可画注音的片段。
 * 假名按顺序对上后不再标注。连续汉字只用读音表做唯一拆分，拆不开就整段盖住。
 *
 * @param jpWrite 日文书写
 * @param jp 假名
 * @param readings 汉字到平假名音读、训读。训读只含点号前的部分
 * @return 按书写顺序的片段。reading 为空表示上面不标
 */
export function alignRuby(
  jpWrite: string,
  jp: string,
  readings: Readonly<Record<string, readonly string[]>>,
): RubySpan[] {
  const write = jpWrite.trim()
  const reading = jp.trim()
  if (!write || !reading || ![...write].some(isKanji)) return [{ base: write, reading: '' }]

  const norm = foldKana(reading)
  const tokens = tokenize(write)
  const spans: RubySpan[] = []
  let cursor = 0

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    if (!token) continue
    if (token.kind === 'other') {
      spans.push({ base: token.text, reading: '' })
      continue
    }
    if (token.kind === 'kana') {
      if (!norm.startsWith(token.norm, cursor)) return [{ base: write, reading }]
      spans.push({ base: token.text, reading: '' })
      cursor += token.norm.length
      continue
    }

    const nextKana = tokens.slice(i + 1).find((item) => item.kind === 'kana')
    let end = norm.length
    if (nextKana) {
      const found = norm.indexOf(nextKana.norm, cursor)
      if (found < 0) return [{ base: write, reading }]
      end = found
    }
    if (end === cursor) return [{ base: write, reading }]

    const chars = [...token.text]
    const chunk = norm.slice(cursor, end)
    const parts =
      chars.length === 1 ? [chunk] : splitKanjiRun(chars, chunk, readings)
    if (!parts) spans.push({ base: token.text, reading: reading.slice(cursor, end) })
    else {
      let offset = cursor
      for (let n = 0; n < chars.length; n++) {
        const part = parts[n] ?? ''
        spans.push({ base: chars[n] ?? '', reading: reading.slice(offset, offset + part.length) })
        offset += part.length
      }
    }
    cursor = end
  }

  if (cursor !== norm.length) return [{ base: write, reading }]
  return spans
}
```

- [ ] **Step 4: 跑单测，确认通过**

Run: `npx vitest run src/utils/rubyAlign.spec.ts`

Expected: PASS，12 个测试。

---

### Task 2: 生成词库用字读音表

**Files:**
- Create: `scripts/buildKanjiReadings.mjs`
- Create: `src/data/kanjiReadings.ts`（脚本写出，不要手填）

**Interfaces:**
- Consumes: `public/data/words/**/*.json` 里的 `jp_write`；EDRDG `kanjidic2.xml.gz`
- Produces:

```ts
export const kanjiReadings: Record<string, readonly string[]>
```

键只含词库书写里的汉字。值是去重后的平假名。音读取 `ja_on`，训读取 `ja_kun` 里第一个 `.` 之前的部分。不收名读取。

- [ ] **Step 1: 写生成脚本**

建立 `scripts/buildKanjiReadings.mjs`：

```js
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
    if (reading[1] === 'ja_kun') value = value.split('.')[0].replace(/^-/, '')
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
```

- [ ] **Step 2: 生成读音表**

Run: `node scripts/buildKanjiReadings.mjs`

Expected: 写出 `src/data/kanjiReadings.ts`。终端打印写入字数。`missing` 可以为空；若有缺字，文件里不要给这些字编读音，多字词会按规格整段盖住。

- [ ] **Step 3: 确认几个已知读音在表里**

打开生成文件，确认存在：

- `'学'` 的数组含 `'がく'`
- `'校'` 的数组含 `'こう'`
- `'食'` 的数组含 `'た'`
- `'手'` 的数组含 `'て'`
- `'紙'` 的数组含 `'かみ'`

没有这些读音就停，不要手改表，先查脚本把点号和片假名折页处理错了。

---

### Task 3: 桌面书写列画出注音

**Files:**
- Modify: `src/components/WordListTable.vue`

**Interfaces:**
- Consumes: `alignRuby(jpWrite, jp, readings)` 与 `kanjiReadings`
- Produces: 书写列第一行在假名可见时的 `<ruby>`。放大弹层仍绑定 `zoomedWrite` 纯文本

- [ ] **Step 1: 接入对齐结果**

在 `WordListTable.vue` 的 script 增加：

```ts
import { kanjiReadings } from '@/data/kanjiReadings'
import { alignRuby } from '@/utils/rubyAlign'
import { hasExtraWordForms, wordFormLines, type WordFormLine } from '@/utils/wordForms'

function rubyOf(line: WordFormLine) {
  return alignRuby(line.jp_write, line.jp, kanjiReadings)
}
```

原来的 `wordFormLines` 导入改成上面这一行，不要留两处导入。

- [ ] **Step 2: 只渲染第一行**

书写列 `v-else` 里的循环改成：

```vue
<div v-for="(line, index) in wordFormLines(row.word)" :key="`w-${index}`" class="form-line">
  <template v-if="index === 0 && isJpCellVisible(row.order)">
    <template v-for="(span, spanIndex) in rubyOf(line)" :key="`r-${spanIndex}`">
      <ruby v-if="span.reading">{{ span.base }}<rt>{{ span.reading }}</rt></ruby>
      <span v-else>{{ span.base }}</span>
    </template>
  </template>
  <span v-else>{{ line.jp_write }}</span>
  <span
    v-if="hasExtraWordForms(row.word) && line.part_of_speech.trim()"
    class="cn-speech"
  >
    [{{ line.part_of_speech.trim() }}]
  </span>
</div>
```

假名列循环不要改。放大弹层不要改。

- [ ] **Step 3: 给注音留行高**

在 `.form-line` 旁增加：

```css
.form-line ruby {
  ruby-position: over;
  font-weight: 700;
}

.form-line rt {
  font-size: 0.62em;
  font-weight: 500;
  line-height: 1;
  color: #909399;
}

.form-line:has(ruby) {
  line-height: 2;
}
```

词性标签仍用现有 `.cn-speech`，不要放进 `<ruby>`。

---

### Task 4: 项目地图、类型检查和浏览器核对

**Files:**
- Modify: `.cursor/rules/project-map.mdc`

- [ ] **Step 1: 更新项目地图**

在单词本那段「书写列与假名列按辞书形→连用形→ます形叠行」之后补上这一句：

桌面书写列的主词行在假名可见时标振假名。读音表只有一种切法才逐字拆开，否则整段盖住。关掉「显示假名」或这一行隐藏假名时，注音不显示。连用形和ます形不标。放大不带注音。手机词表不标。

- [ ] **Step 2: 全量单测和类型检查**

Run: `npm run test:unit`

Expected: 全绿。

Run: `npx vue-tsc -b --pretty false`

Expected: 退出码 0。

- [ ] **Step 3: 浏览器核对桌面单词本**

若 5173 没有开发服务，先执行 `npm run dev`。打开 `http://localhost:5173/words`，选初级上册 / 第 2 单元 / 第 5 课。视口用桌面宽度。

- 「学校」书写上方是「がっ」「こう」，假名列仍是「がっこう」
- 「今日」上方是整段「きょう」，不拆成两个字
- 「休む」只在「休」上有「やす」，「む」「休み」「休みます」上面没有注音
- 「いつ」没有注音
- 关掉「显示假名」后，上面这些注音消失，书写还在。再打开，注音回来
- 对「学校」这一行点假名的「隐藏」，这一行注音消失；点「显示」后回来
- 点「学校」的放大，弹层里只有「学校」，没有假名

再打开 `http://localhost:5173/study/beginner-upper/1/page/spring`。「玄関」书写上方能看到拆开的注音。

---

## Spec coverage

| Spec | Task |
|------|------|
| 唯一拆分才逐字，否则整段盖住 | Task 1 |
| 促音、连浊、`ぢ` 不与 `じ` 等价 | Task 1 |
| 假名锚点不重复标注，纯假名不标 | Task 1 |
| 单汉字不查表，原文切片保留片假名 | Task 1 |
| 读音表只收词库汉字，并注明 KANJIDIC2 许可 | Task 2 |
| 桌面第一行 `<ruby>`，假名不可见时不画 | Task 3 |
| 连用形、ます形、放大不标 | Task 3 |
| 单元词表页共用表格 | Task 4 浏览器 |
| 项目地图 | Task 4 |
| 手机、练习、考试不改 | 无对应改动 |
