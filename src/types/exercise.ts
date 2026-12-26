/** 单元练习里的一道题。例句直接给出答案，其余题目默认隐藏。 */
export interface UnitExerciseItem {
  id: string
  label: string
  prompt: string
  answer: string
  example?: boolean
  bank?: string
  choices?: string[]
  image?: string
}

/** 同一类练习题。 */
export interface UnitExerciseSection {
  id: string
  title: string
  instruction: string
  items: UnitExerciseItem[]
}

/** 一份单元练习。 */
export interface UnitExerciseDocument {
  title: string
  sections: UnitExerciseSection[]
}
