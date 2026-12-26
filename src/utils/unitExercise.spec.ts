import { describe, expect, it } from 'vitest'
import {
  isExercisePage,
  isUnitExerciseDocument,
  isUnitExerciseLocation,
  unitExerciseRelativePath,
} from './unitExercise'

const sample = {
  title: '第二单元总复习',
  sections: [
    {
      id: 's1',
      title: '一、助词填空',
      instruction: '仿照例句，在（ ）中填入最适当的助词。',
      items: [
        {
          id: 's1-1',
          label: '（1）',
          prompt: '張さんは9時（　）6時（　）働きます。',
          answer: 'から　／　まで',
        },
      ],
    },
  ],
}

describe('isExercisePage', () => {
  it('accepts a page marked as exercise', () => {
    expect(isExercisePage({ id: 'unit-exercise', name: '单元练习', kind: 'exercise' })).toBe(true)
  })

  it('rejects a reading page', () => {
    expect(isExercisePage({ id: 'daily-life', name: '某人一天的生活' })).toBe(false)
  })
})

describe('unitExerciseRelativePath', () => {
  it('builds the exercise file path', () => {
    expect(unitExerciseRelativePath('beginner-upper', 2, 'unit-exercise')).toBe(
      'data/exercise/beginner-upper/unit-02-page-unit-exercise.json',
    )
  })
})

describe('isUnitExerciseLocation', () => {
  it('accepts a normal exercise address', () => {
    expect(isUnitExerciseLocation('beginner-upper', 2, 'unit-exercise')).toBe(true)
  })

  it('rejects a path that leaves the folder', () => {
    expect(isUnitExerciseLocation('../secret', 2, 'unit-exercise')).toBe(false)
  })
})

describe('isUnitExerciseDocument', () => {
  it('accepts a complete exercise document', () => {
    expect(isUnitExerciseDocument(sample)).toBe(true)
  })

  it('rejects an image outside the exercise folder', () => {
    expect(
      isUnitExerciseDocument({
        title: '第二单元总复习',
        sections: [
          {
            id: 's1',
            title: '一、助词填空',
            instruction: '仿照例句，在（ ）中填入最适当的助词。',
            items: [
              {
                id: 's1-1',
                label: '（1）',
                prompt: '張さんは9時（　）6時（　）働きます。',
                answer: 'から　／　まで',
                image: '/data/words/secret.jpg',
              },
            ],
          },
        ],
      }),
    ).toBe(false)
  })
})
