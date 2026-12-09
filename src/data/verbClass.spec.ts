import { describe, expect, it } from 'vitest'
import { specialGodanCore, specialGodanRest } from './specialGodan'
import { looksLikeIchidan, verbClassSheets, type VerbEntry } from './verbClass'

const sheets = [verbClassSheets.verb3, verbClassSheets.verb2, verbClassSheets.verb1]

function verbsOf(id: keyof typeof verbClassSheets): VerbEntry[] {
  return verbClassSheets[id].groups.flatMap((group) => group.verbs)
}

const class3 = verbsOf('verb3')
const class2 = verbsOf('verb2')
const class1 = verbsOf('verb1')

describe('verbClass', () => {
  it('三类按カ変、サ変、～する動詞分开', () => {
    expect(verbClassSheets.verb3.groups.map((group) => group.title)).toEqual(['カ変', 'サ変', '～する動詞'])
    expect(verbClassSheets.verb3.groups[0]?.verbs.map((verb) => verb.write)).toEqual(['来る', '行く'])
    expect(verbClassSheets.verb3.groups[1]?.verbs.map((verb) => verb.write)).toEqual(['する'])
    for (const verb of class3) {
      if (verb.write === '来る') {
        expect(verb).toMatchObject({ kana: 'くる', renyou: '来', renyouKana: 'き', masu: '来ます', masuKana: 'きます' })
        continue
      }
      if (verb.write === '行く') {
        expect(verb).toMatchObject({ masuKana: 'いきます', tag: '动1', cn: '去' })
        continue
      }
      expect(verb.write.endsWith('する')).toBe(true)
      expect(verb.kana.endsWith('する')).toBe(true)
      expect(verb.renyou).toBe(`${verb.write.slice(0, -2)}し`)
      expect(verb.renyouKana).toBe(`${verb.kana.slice(0, -2)}し`)
      expect(verb.masu).toBe(`${verb.renyou}ます`)
      expect(verb.masuKana).toBe(`${verb.renyouKana}ます`)
    }
    expect(class3.map((verb) => verb.write)).toEqual(expect.arrayContaining(['する', '来る', '行く', '完了する']))
  })

  it('二类去掉る再加ます，而且看着就是二类', () => {
    for (const verb of class2) {
      expect(looksLikeIchidan(verb.kana)).toBe(true)
      expect(verb.write.endsWith('る')).toBe(true)
      expect(verb.renyou).toBe(verb.write.slice(0, -1))
      expect(verb.renyouKana).toBe(verb.kana.slice(0, -1))
      expect(verb.masu).toBe(`${verb.renyou}ます`)
      expect(verb.masuKana).toBe(`${verb.renyouKana}ます`)
    }
    expect(class2.map((verb) => verb.write)).toEqual(expect.arrayContaining(['食べる', '見る']))
  })

  it('一类把う段词尾换成い段', () => {
    const toI: Record<string, string> = {
      う: 'い',
      く: 'き',
      ぐ: 'ぎ',
      す: 'し',
      つ: 'ち',
      ぬ: 'に',
      ぶ: 'び',
      む: 'み',
      る: 'り',
    }
    for (const verb of class1) {
      const next = toI[verb.kana.slice(-1)]
      expect(next, verb.write).toBeTruthy()
      expect(verb.write.endsWith(verb.kana.slice(-1))).toBe(true)
      expect(verb.renyou).toBe(`${verb.write.slice(0, -1)}${next}`)
      expect(verb.renyouKana).toBe(`${verb.kana.slice(0, -1)}${next}`)
      expect(verb.masu).toBe(`${verb.renyou}ます`)
      expect(verb.masuKana).toBe(`${verb.renyouKana}ます`)
    }
    expect(class1.find((verb) => verb.write === '行く')?.masuKana).toBe('いきます')
    expect(class1.find((verb) => verb.write === '言う')?.masuKana).toBe('いいます')
    expect(class1.find((verb) => verb.write === '死ぬ')?.masu).toBe('死にます')
    expect(class1.find((verb) => verb.write === '泳ぐ')?.masu).toBe('泳ぎます')
  })

  it('同一个辞书形不跨类重复', () => {
    const writes = sheets.flatMap((sheet) => sheet.groups.flatMap((group) => group.verbs.map((verb) => verb.write)))
    const counts = new Map<string, number>()
    for (const write of writes) counts.set(write, (counts.get(write) ?? 0) + 1)
    expect(counts.get('行く')).toBe(2)
    for (const [write, count] of counts) {
      if (write !== '行く') expect(count, write).toBe(1)
    }
  })

  it('看着像二类、却归在一类的，都已经收在特殊一类动词里', () => {
    const special = new Set([...specialGodanCore, ...specialGodanRest].map((verb) => verb.write))
    const like = class1.filter((verb) => looksLikeIchidan(verb.kana)).map((verb) => verb.write)
    expect(like.length).toBeGreaterThan(0)
    for (const write of like) expect(special.has(write), write).toBe(true)
  })

  it('二类不和特殊一类动词重复', () => {
    const special = new Set([...specialGodanCore, ...specialGodanRest].map((verb) => verb.write))
    for (const verb of class2) expect(special.has(verb.write), verb.write).toBe(false)
  })

  it('每页都标着对应的动1、动2、动3', () => {
    expect(verbClassSheets.verb1.classTag).toBe('动1')
    expect(verbClassSheets.verb2.classTag).toBe('动2')
    expect(verbClassSheets.verb3.classTag).toBe('动3')
  })
})
