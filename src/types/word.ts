export type BookLevel = 'beginner' | 'intermediate' | 'advanced'
export type BookVolume = 'upper' | 'lower'

/** 词条上的附加形态（连用形或ます形）。 */
export interface WordForm {
  jp: string
  jp_write: string
  part_of_speech: string
}

export interface Word {
  cn: string
  jp: string
  jp_write: string
  describe: string
  part_of_speech: string
  /** 东京音高低。⓪ 不降，① 表示第 1 拍之后下降。查不到则为空。 */
  scale: string
  /** 连用形。没有则省略。 */
  renyou_form?: WordForm
  /** ます形（动词变形）。没有则省略；词性为动1 / 动2 / 动3。 */
  verb_form?: WordForm
  bookId: string
  unit: number
  lesson: number
  /** 课次 JSON 数组里的下标。只在内存里，不写进词条文件。 */
  fileIndex?: number
}

export interface LessonMeta {
  id: number
  /** 第几课。筛选和路由用这个，不用 id。 */
  lesson: number
  name: string
  file: string
  /** 课下附带的文档页，排在语法后面。 */
  pages?: UnitPageMeta[]
}

export interface UnitPageMeta {
  /** 路由片段，如 scenes。 */
  id: string
  name: string
  /** 词表页的课号。筛选和抽题用，不进入课的子菜单。 */
  lesson?: number
  /** 词表文件，相对 public/data/words。 */
  file?: string
  /** 单元练习页。打开后按题作答，答案默认隐藏。 */
  kind?: 'exercise'
}

export interface UnitMeta {
  /** 第几单元。筛选和路由用这个。 */
  unit: number
  name: string
  lessons: LessonMeta[]
  /** 和课同级的独立页面，点开直接进入，不再展开单词、课文、语法。 */
  pages?: UnitPageMeta[]
}

export interface BookMeta {
  /** 册代号。路由、词条和课文语法路径用这个，不用数据库主键。 */
  code: string
  name: string
  level: BookLevel
  volume: BookVolume
  units: UnitMeta[]
}

export interface WordsManifest {
  books: BookMeta[]
}

/** 练习和单词本的筛选范围。单元、课为 0 表示不缩到这一层。 */
export interface ScopeOption {
  bookId: string
  unitId: number
  lessonId: number
  label: string
}
