import type { UnitExerciseDocument, UnitExerciseItem, UnitExerciseSection } from '../types/exercise.ts'
import type { UnitPageMeta } from '../types/word.ts'

const BOOK_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const PAGE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const ITEM_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAX_BOOK_ID_LENGTH = 64
const MAX_PAGE_ID_LENGTH = 32
const MAX_SECTIONS = 20
const MAX_ITEMS = 80
const MAX_TEXT = 500
const IMAGE_PREFIX = '/data/exercise/'

/**
 * 判断这个单元页面是不是一份练习。
 *
 * @param page 单元页面
 * @return 标记为练习页时为 true
 */
export function isExercisePage(page: UnitPageMeta): boolean {
  return page.kind === 'exercise'
}

/**
 * 单元练习文件的相对路径，相对于 public。
 *
 * @param bookId 册 id
 * @param unit 单元号
 * @param pageId 页面 id
 * @return 如 data/exercise/beginner-upper/unit-02-page-unit-exercise.json
 */
export function unitExerciseRelativePath(bookId: string, unit: number, pageId: string): string {
  const unitText = String(unit).padStart(2, '0')
  return `data/exercise/${bookId}/unit-${unitText}-page-${pageId}.json`
}

/**
 * 判断练习页地址能不能对应到文件。
 *
 * @param bookId 册 id
 * @param unit 单元号
 * @param pageId 页面 id
 * @return 可以读取这一页时为 true
 */
export function isUnitExerciseLocation(bookId: unknown, unit: unknown, pageId: unknown): boolean {
  return isBookId(bookId) && isUnitNumber(unit) && isPageId(pageId)
}

/**
 * 判断读到的内容是不是一份单元练习。
 *
 * @param value 文件解析后的内容
 * @return 结构完整时为 true
 */
export function isUnitExerciseDocument(value: unknown): value is UnitExerciseDocument {
  if (!isRecord(value) || !isShortText(value.title) || !Array.isArray(value.sections)) return false
  if (value.sections.length === 0 || value.sections.length > MAX_SECTIONS) return false
  return value.sections.every(isSection)
}

function isSection(value: unknown): value is UnitExerciseSection {
  if (!isRecord(value) || !isItemId(value.id) || !isShortText(value.title) || !isShortText(value.instruction)) {
    return false
  }
  if (!Array.isArray(value.items) || value.items.length === 0 || value.items.length > MAX_ITEMS) return false
  return value.items.every(isItem)
}

function isItem(value: unknown): value is UnitExerciseItem {
  if (!isRecord(value) || !isItemId(value.id) || !isShortText(value.label) || !isShortText(value.prompt)) return false
  if (!isShortText(value.answer)) return false
  if (value.example !== undefined && typeof value.example !== 'boolean') return false
  if (value.bank !== undefined && !isShortText(value.bank)) return false
  if (value.choices !== undefined && !isChoices(value.choices)) return false
  if (value.image !== undefined && !isExerciseImage(value.image)) return false
  return true
}

function isChoices(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.length <= 8 && value.every(isShortText)
}

function isExerciseImage(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.startsWith(IMAGE_PREFIX) &&
    !value.includes('..') &&
    value.length <= 160 &&
    /\.(jpg|jpeg|png|webp)$/i.test(value)
  )
}

function isBookId(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_BOOK_ID_LENGTH && BOOK_ID.test(value)
}

function isPageId(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_PAGE_ID_LENGTH && PAGE_ID.test(value)
}

function isItemId(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_PAGE_ID_LENGTH && ITEM_ID.test(value)
}

function isUnitNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 999
}

function isShortText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_TEXT
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
