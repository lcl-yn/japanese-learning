import { describe, expect, it } from 'vitest'
import type { Word } from '@/types/word'
import { hasExtraWordForms, wordFormLines } from './wordForms'

function base(partial: Partial<Word> = {}): Word {
  return {
    cn: '休息',
    jp: 'やすむ',
    jp_write: '休む',
    describe: '一类动词,自他动词',
    part_of_speech: '辞书形',
    scale: '③',
    bookId: 'beginner-upper',
    unit: 2,
    lesson: 5,
    ...partial,
  }
}

describe('wordFormLines', () => {
  it('returns only the main line when no extra forms', () => {
    expect(
      wordFormLines(
        base({ cn: '现在', jp: 'いま', jp_write: '今', part_of_speech: '名', describe: '', scale: '①' }),
      ),
    ).toEqual([{ jp: 'いま', jp_write: '今', part_of_speech: '名' }])
  })

  it('orders dictionary, renyou, then masu forms', () => {
    expect(
      wordFormLines(
        base({
          renyou_form: { jp: 'やすみ', jp_write: '休み', part_of_speech: '连用形' },
          verb_form: { jp: 'やすみます', jp_write: '休みます', part_of_speech: '动1' },
        }),
      ),
    ).toEqual([
      { jp: 'やすむ', jp_write: '休む', part_of_speech: '辞书形' },
      { jp: 'やすみ', jp_write: '休み', part_of_speech: '连用形' },
      { jp: 'やすみます', jp_write: '休みます', part_of_speech: '动1' },
    ])
  })
})

describe('hasExtraWordForms', () => {
  it('detects whether renyou or masu form exists', () => {
    expect(hasExtraWordForms(base())).toBe(false)
    expect(
      hasExtraWordForms(
        base({ renyou_form: { jp: 'やすみ', jp_write: '休み', part_of_speech: '连用形' } }),
      ),
    ).toBe(true)
  })
})
