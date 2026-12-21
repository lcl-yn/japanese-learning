import { describe, expect, it } from 'vitest'
import {
  particleGroups,
  particleLessonLabel,
  particleLessonPath,
  particleUsages,
  sortedParticleUsages,
  type ParticleUsage,
} from './particles'

function makeRow(particle: string, lesson: number): ParticleUsage {
  return {
    particle,
    usage: '',
    example: '',
    bookId: 'beginner-upper',
    bookName: '初级上册',
    unit: 1,
    lesson,
    section: 'reading',
  }
}

describe('particles', () => {
  it('先按助词排序，同一助词再按课次', () => {
    const rows = sortedParticleUsages([makeRow('を', 7), makeRow('か', 7), makeRow('か', 1), makeRow('に', 4)])
    expect(rows.map((item) => `${item.particle}${item.lesson}`)).toEqual(['か1', 'か7', 'に4', 'を7'])
  })

  it('当前条目按助词排好，并带上课程地址', () => {
    const rows = sortedParticleUsages()
    expect(rows).toHaveLength(particleUsages.length)
    expect(rows[0]?.particle).toBe('か')
    expect(rows.at(-1)?.particle).toBe('を')
    expect(particleLessonPath(rows[0]!)).toBe('/study/beginner-upper/1/1/reading')
    expect(particleLessonLabel(rows[0]!)).toBe('初级上册 第1课 · 课文')
  })

  it('手机卡片按助词收成一组', () => {
    const groups = particleGroups()
    expect(groups[0]?.particle).toBe('か')
    expect(groups[0]?.rows).toHaveLength(2)
    expect(groups.every((group) => group.rows.every((item) => item.particle === group.particle))).toBe(true)
  })
})
