import { describe, expect, it } from 'vitest'
import { specialGodanCore, specialGodanRest, type SpecialGodan } from './specialGodan'

/** 一类る动词的连用形、ます形必须由辞书形词尾る改成り得来。 */
function expectClassOne(verb: SpecialGodan) {
  expect(verb.kana.endsWith('る')).toBe(true)
  expect(verb.write.endsWith('る')).toBe(true)
  expect(verb.renyouKana).toBe(`${verb.kana.slice(0, -1)}り`)
  expect(verb.renyou).toBe(`${verb.write.slice(0, -1)}り`)
  expect(verb.masuKana).toBe(`${verb.renyouKana}ます`)
  expect(verb.masu).toBe(`${verb.renyou}ます`)
}

describe('specialGodan', () => {
  it('常用和其余的词都按一类る动词变形', () => {
    for (const verb of [...specialGodanCore, ...specialGodanRest]) expectClassOne(verb)
  })

  it('同一个辞书形不重复', () => {
    const writes = [...specialGodanCore, ...specialGodanRest].map((verb) => verb.write)
    expect(new Set(writes).size).toBe(writes.length)
  })
})
