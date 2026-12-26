import { describe, expect, it } from 'vitest'
import { findUnitPage, isWordPage, wordPages } from './unitPages'
import type { UnitMeta } from '@/types/word'

describe('isWordPage', () => {
  it('accepts a word list on a unit page', () => {
    expect(isWordPage({ id: 'spring', name: '单元末-词语之泉', lesson: 101, file: 'beginner-upper/unit-01-spring.json' })).toBe(
      true,
    )
  })

  it('rejects a reading page and a path that leaves the folder', () => {
    expect(isWordPage({ id: 'scenes', name: '单元末-实用场景对话' })).toBe(false)
    expect(isWordPage({ id: 'spring', name: '单元末-词语之泉', lesson: 101, file: '../secret.json' })).toBe(false)
  })
})

describe('wordPages', () => {
  it('keeps only pages that carry a word list', () => {
    const unit: UnitMeta = {
      unit: 1,
      name: '第1单元',
      lessons: [],
      pages: [
        { id: 'scenes', name: '单元末-实用场景对话' },
        { id: 'spring', name: '单元末-词语之泉', lesson: 101, file: 'beginner-upper/unit-01-spring.json' },
      ],
    }
    expect(wordPages(unit).map((page) => page.id)).toEqual(['spring'])
    expect(wordPages(undefined)).toEqual([])
  })
})

describe('findUnitPage', () => {
  it('finds a unit page and a page hung under a lesson', () => {
    const unit: UnitMeta = {
      unit: 2,
      name: '第2单元',
      lessons: [
        {
          id: 7,
          lesson: 7,
          name: '第7课',
          file: 'beginner-upper/lesson-07.json',
          pages: [{ id: 'lesson-07-exercise', name: '第七课练习题' }],
        },
      ],
      pages: [{ id: 'daily-life', name: '某人一天的生活' }],
    }
    expect(findUnitPage(unit, 'daily-life')?.name).toBe('某人一天的生活')
    expect(findUnitPage(unit, 'lesson-07-exercise')?.name).toBe('第七课练习题')
    expect(findUnitPage(unit, 'missing')).toBe(null)
  })
})
