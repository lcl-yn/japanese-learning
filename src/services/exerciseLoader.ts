import type { UnitExerciseDocument } from '@/types/exercise'
import {
  isUnitExerciseDocument,
  isUnitExerciseLocation,
  unitExerciseRelativePath,
} from '@/utils/unitExercise'

/**
 * 读取单元练习。
 * 文件不存在或被开发服务器回退成页面 HTML 时，按还没有内容处理。
 *
 * @param bookId 册 id
 * @param unit 单元号
 * @param pageId 页面 id
 * @param baseUrl 站点公共前缀，测试时传入
 * @return 这一页的练习；没有文件时为空
 */
export async function loadUnitExercise(
  bookId: string,
  unit: number,
  pageId: string,
  baseUrl = import.meta.env.BASE_URL,
): Promise<UnitExerciseDocument | null> {
  if (!isUnitExerciseLocation(bookId, unit, pageId)) {
    throw new Error('找不到这一页')
  }
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const res = await fetch(`${prefix}${unitExerciseRelativePath(bookId, unit, pageId)}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error('练习加载失败')
  const contentType = res.headers.get('content-type') ?? ''
  if (!contentType.includes('application/json')) return null
  let raw: unknown
  try {
    raw = (await res.json()) as unknown
  } catch {
    throw new Error('练习文件格式不对')
  }
  if (!isUnitExerciseDocument(raw)) throw new Error('练习文件格式不对')
  return raw
}
