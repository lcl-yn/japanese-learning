import { describe, expect, it } from 'vitest'
import { WRITE_FURIGANA_KEY, readWriteFurigana, writeWriteFurigana } from './writeFurigana'

describe('readWriteFurigana', () => {
  it('没记过时关闭', () => {
    expect(readWriteFurigana()).toBe(false)
  })

  it('只认记下来的打开', () => {
    localStorage.setItem(WRITE_FURIGANA_KEY, '0')
    expect(readWriteFurigana()).toBe(false)
    writeWriteFurigana(true)
    expect(localStorage.getItem(WRITE_FURIGANA_KEY)).toBe('1')
    expect(readWriteFurigana()).toBe(true)
    writeWriteFurigana(false)
    expect(readWriteFurigana()).toBe(false)
  })
})
