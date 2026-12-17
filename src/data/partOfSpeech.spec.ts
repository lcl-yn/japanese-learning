import { describe, expect, it } from 'vitest'
import type { Word } from '@/types/word'
import { partOfSpeechOptions, splitPartOfSpeech, wordPartOfSpeech } from './partOfSpeech'

function makeWord(part: string, renyou?: string, verb?: string): Word {
  return {
    cn: '',
    jp: '',
    jp_write: '',
    describe: '',
    part_of_speech: part,
    scale: '',
    bookId: 'beginner-upper',
    unit: 1,
    lesson: 1,
    ...(renyou ? { renyou_form: { jp: '', jp_write: '', part_of_speech: renyou } } : {}),
    ...(verb ? { verb_form: { jp: '', jp_write: '', part_of_speech: verb } } : {}),
  }
}

describe('partOfSpeech', () => {
  it('组合词性按中英文逗号拆开', () => {
    expect(splitPartOfSpeech('感叹词,副词， 名')).toEqual(['感叹词', '副词', '名'])
    expect(splitPartOfSpeech('')).toEqual([])
  })

  it('主词和变形上的词性都收进来', () => {
    expect(wordPartOfSpeech(makeWord('名'))).toEqual(['名'])
    expect(wordPartOfSpeech(makeWord('动词'))).toEqual(['动词'])
  })

  it('辞书形在筛选里也算动词', () => {
    expect(wordPartOfSpeech(makeWord('辞书形', '连用形', '动1'))).toEqual(['辞书形', '连用形', '动1', '动词'])
  })

  it('下拉选项按词性解释排序，并补上词库里的额外标记', () => {
    const options = partOfSpeechOptions([makeWord('副词'), makeWord('问候语'), makeWord('名')])
    expect(options).toEqual(['名', '副词', '问候语'])
  })

  it('同一词性只出现一次', () => {
    expect(partOfSpeechOptions([makeWord('名'), makeWord('名,专')])).toEqual(['名', '专'])
  })
})
