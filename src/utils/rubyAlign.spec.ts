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

  it('does not let a kana anchor inside a jukugo steal the next kanji', () => {
    expect(
      alignRuby('昨日の朝', 'きのうのあさ', {
        昨: ['さく'],
        日: ['にち', 'ひ', 'か'],
        朝: ['ちょう', 'あさ'],
      }),
    ).toEqual([
      { base: '昨日', reading: 'きのう' },
      { base: 'の', reading: '' },
      { base: '朝', reading: 'あさ' },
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
