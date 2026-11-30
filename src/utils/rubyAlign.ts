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

/** 这一小段读音是不是该汉字在表里的音读或训读。 */
function chunkFits(
  ch: string,
  chunk: string,
  readings: Readonly<Record<string, readonly string[]>>,
): boolean {
  return candidates(ch, 0, readings).some((item) => matchLengths(chunk, 0, item).includes(chunk.length))
}

type Aligned = { spans: RubySpan[]; score: number }

/**
 * 从第 index 个书写片段、读音的 cursor 处继续对齐。
 * 同一个假名锚点出现多次时，留下汉字读音更符合读音表的切法；分数相同则保留更靠前的锚点。
 *
 * @param tokens 书写切出的片段
 * @param index 当前片段下标
 * @param cursor 折成平假名后的读音位置
 * @param norm 折成平假名的读音
 * @param reading 读音原文
 * @param readings 汉字读音表
 * @return 能把读音用完时的片段和得分；对不上时为 null
 */
function alignFrom(
  tokens: Token[],
  index: number,
  cursor: number,
  norm: string,
  reading: string,
  readings: Readonly<Record<string, readonly string[]>>,
): Aligned | null {
  if (index === tokens.length) return cursor === norm.length ? { spans: [], score: 0 } : null
  const token = tokens[index]
  if (!token) return null

  if (token.kind === 'other' || token.kind === 'kana') {
    if (token.kind === 'kana' && !norm.startsWith(token.norm, cursor)) return null
    const next = token.kind === 'kana' ? cursor + token.norm.length : cursor
    const rest = alignFrom(tokens, index + 1, next, norm, reading, readings)
    if (!rest) return null
    return { spans: [{ base: token.text, reading: '' }, ...rest.spans], score: rest.score }
  }

  const nextKana = tokens.findIndex((item, itemIndex) => itemIndex > index && item.kind === 'kana')
  const ends: number[] = []
  if (nextKana < 0) ends.push(norm.length)
  else {
    const kana = tokens[nextKana]
    let from = cursor
    while (kana && from <= norm.length) {
      const found = norm.indexOf(kana.norm, from)
      if (found < 0) break
      if (found > cursor) ends.push(found)
      from = found + 1
    }
  }

  let best: Aligned | null = null
  for (const end of ends) {
    const chars = [...token.text]
    const chunk = norm.slice(cursor, end)
    const parts = chars.length === 1 ? [chunk] : splitKanjiRun(chars, chunk, readings)
    const spans: RubySpan[] = []
    if (!parts) spans.push({ base: token.text, reading: reading.slice(cursor, end) })
    else {
      let offset = cursor
      for (let n = 0; n < chars.length; n++) {
        const part = parts[n] ?? ''
        spans.push({ base: chars[n] ?? '', reading: reading.slice(offset, offset + part.length) })
        offset += part.length
      }
    }
    const gained =
      chars.length === 1
        ? chunkFits(chars[0] ?? '', chunk, readings)
          ? 1
          : 0
        : parts
          ? chars.length
          : 0
    const rest = alignFrom(tokens, index + 1, end, norm, reading, readings)
    if (!rest) continue
    if (!best || gained + rest.score > best.score) {
      best = { spans: [...spans, ...rest.spans], score: gained + rest.score }
    }
  }
  return best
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

  const aligned = alignFrom(tokenize(write), 0, 0, foldKana(reading), reading, readings)
  return aligned?.spans ?? [{ base: write, reading }]
}
