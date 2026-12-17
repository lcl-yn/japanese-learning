import { describe, expect, it } from 'vitest'
import { cnPartOfSpeech, japanesePrompt, visibleDescribe } from './wordDisplay'

describe('cnPartOfSpeech', () => {
  it('shows 动词 in the Chinese column when the entry is marked 辞书形', () => {
    expect(cnPartOfSpeech('辞书形')).toBe('动词')
    expect(cnPartOfSpeech('  辞书形  ')).toBe('动词')
  })

  it('keeps other marks', () => {
    expect(cnPartOfSpeech('名')).toBe('名')
    expect(cnPartOfSpeech('动词')).toBe('动词')
    expect(cnPartOfSpeech('')).toBe('')
  })
})

describe('visibleDescribe', () => {
  it('returns empty for blank or null describe', () => {
    expect(visibleDescribe('')).toBe('')
    expect(visibleDescribe('   ')).toBe('')
    expect(visibleDescribe(null)).toBe('')
    expect(visibleDescribe(undefined)).toBe('')
  })

  it('returns trimmed text when describe has content', () => {
    expect(visibleDescribe('  在校学习的人  ')).toBe('在校学习的人')
  })
})

describe('japanesePrompt', () => {
  it('shows handwriting with kana when they differ', () => {
    expect(japanesePrompt('だいがくせい', '大学生')).toBe('大学生(だいがくせい)')
  })

  it('shows only kana when handwriting matches kana or is blank', () => {
    expect(japanesePrompt('はい', 'はい')).toBe('はい')
    expect(japanesePrompt('  はい  ', ' はい ')).toBe('はい')
    expect(japanesePrompt('がくせい', '')).toBe('がくせい')
    expect(japanesePrompt('がくせい', '   ')).toBe('がくせい')
    expect(japanesePrompt('がくせい', null)).toBe('がくせい')
    expect(japanesePrompt('がくせい', undefined)).toBe('がくせい')
  })
})
