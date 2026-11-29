import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { loadAllWords } from './wordsLoader'
import type { WordsManifest } from '@/types/word'

/** 测试里的 fetch 入参可能是字符串、URL 或 Request，统一成地址再分支。 */
function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input
  if (input instanceof URL) return input.href
  return input.url
}

describe('loadAllWords', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('reads manifest, fetches lessons in parallel, injects book, unit and lesson', async () => {
    const manifest: WordsManifest = {
      books: [
        {
          code: 'beginner-upper',
          name: '初级上册',
          level: 'beginner',
          volume: 'upper',
          units: [
            {
              unit: 1,
              name: '第1单元',
              lessons: [
                { id: 101, lesson: 1, name: '第1课', file: 'beginner-upper/lesson-01.json' },
                { id: 102, lesson: 2, name: '第2课', file: 'beginner-upper/lesson-02.json' },
              ],
            },
          ],
        },
        {
          code: 'beginner-lower',
          name: '初级下册',
          level: 'beginner',
          volume: 'lower',
          units: [],
        },
      ],
    }
    const lesson1 = [
      {
        index: 9,
        cn: '学生',
        jp: 'がくせい',
        jp_write: '学生',
        describe: null,
        part_of_speech: '名词',
        lesson: 99,
      },
    ]
    const lesson2 = [
      {
        cn: '车',
        jp: 'くるま',
        jp_write: '車',
        describe: '交通工具',
        part_of_speech: '名词',
        lesson: 2,
      },
    ]

    const fetchMock = vi.mocked(fetch)
    fetchMock.mockImplementation(async (input) => {
      const url = requestUrl(input)
      if (url.endsWith('manifest.json')) return Response.json(manifest)
      if (url.endsWith('lesson-01.json')) return Response.json(lesson1)
      if (url.endsWith('lesson-02.json')) return Response.json(lesson2)
      throw new Error(`unexpected url ${url}`)
    })

    const result = await loadAllWords('/data/words')
    expect(result.words).toEqual([
      {
        cn: '学生',
        jp: 'がくせい',
        jp_write: '学生',
        describe: '',
        part_of_speech: '名词',
        scale: '',
        lesson: 1,
        unit: 1,
        bookId: 'beginner-upper',
        fileIndex: 0,
      },
      {
        cn: '车',
        jp: 'くるま',
        jp_write: '車',
        describe: '交通工具',
        part_of_speech: '名词',
        scale: '',
        lesson: 2,
        unit: 1,
        bookId: 'beginner-upper',
        fileIndex: 0,
      },
    ])
    expect(result.manifest.books[0].code).toBe('beginner-upper')
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('skips a lesson when its file is missing or the dev server returns the page', async () => {
    const manifest: WordsManifest = {
      books: [
        {
          code: 'beginner-upper',
          name: '初级上册',
          level: 'beginner',
          volume: 'upper',
          units: [
            {
              unit: 1,
              name: '第1单元',
              lessons: [
                { id: 1, lesson: 1, name: '第1课', file: 'beginner-upper/lesson-01.json' },
                { id: 4, lesson: 4, name: '第4课', file: 'beginner-upper/lesson-04.json' },
              ],
            },
          ],
        },
      ],
    }
    const lesson1 = [{ cn: '学生', jp: 'がくせい', jp_write: '学生', describe: '', part_of_speech: '名词' }]

    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = requestUrl(input)
      if (url.endsWith('manifest.json')) return Response.json(manifest)
      if (url.endsWith('lesson-01.json')) return Response.json(lesson1)
      if (url.endsWith('lesson-04.json')) {
        return new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } })
      }
      throw new Error(`unexpected url ${url}`)
    })

    const missingPage = await loadAllWords('/data/words')
    expect(missingPage.words).toEqual([
      {
        cn: '学生',
        jp: 'がくせい',
        jp_write: '学生',
        describe: '',
        part_of_speech: '名词',
        scale: '',
        lesson: 1,
        unit: 1,
        bookId: 'beginner-upper',
        fileIndex: 0,
      },
    ])
    expect(missingPage.manifest.books[0].units[0].lessons).toHaveLength(2)

    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = requestUrl(input)
      if (url.endsWith('manifest.json')) return Response.json(manifest)
      if (url.endsWith('lesson-01.json')) return Response.json(lesson1)
      return new Response('', { status: 404 })
    })

    await expect(loadAllWords('/data/words')).resolves.toEqual(missingPage)
  })

  it('loads a unit word page with the lesson number from the manifest', async () => {
    const manifest: WordsManifest = {
      books: [
        {
          code: 'beginner-upper',
          name: '初级上册',
          level: 'beginner',
          volume: 'upper',
          units: [
            {
              unit: 1,
              name: '第1单元',
              lessons: [{ id: 1, lesson: 1, name: '第1课', file: 'beginner-upper/lesson-01.json' }],
              pages: [
                { id: 'scenes', name: '单元末-实用场景对话' },
                { id: 'spring', name: '单元末-词语之泉', lesson: 101, file: 'beginner-upper/unit-01-spring.json' },
              ],
            },
          ],
        },
      ],
    }
    const lesson1 = [{ cn: '学生', jp: 'がくせい', jp_write: '学生', describe: '', part_of_speech: '名' }]
    const spring = [{ cn: '玄关', jp: 'げんかん', jp_write: '玄関', describe: '', part_of_speech: '名' }]

    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = requestUrl(input)
      if (url.endsWith('manifest.json')) return Response.json(manifest)
      if (url.endsWith('lesson-01.json')) return Response.json(lesson1)
      if (url.endsWith('unit-01-spring.json')) return Response.json(spring)
      throw new Error(`unexpected url ${url}`)
    })

    const result = await loadAllWords('/data/words')
    expect(result.words.map((word) => word.lesson)).toEqual([1, 101])
    expect(result.words[1]).toMatchObject({ cn: '玄关', unit: 1, bookId: 'beginner-upper' })
  })

  it('passes through renyou_form and verb_form when present, omits them when absent', async () => {
    const manifest: WordsManifest = {
      books: [
        {
          code: 'beginner-upper',
          name: '初级上册',
          level: 'beginner',
          volume: 'upper',
          units: [
            {
              unit: 2,
              name: '第2单元',
              lessons: [{ id: 5, lesson: 5, name: '第5课', file: 'beginner-upper/lesson-05.json' }],
            },
          ],
        },
      ],
    }
    const lesson5 = [
      {
        cn: '休息',
        jp: 'やすむ',
        jp_write: '休む',
        describe: '一类动词,自他动词',
        part_of_speech: '辞书形',
        scale: '③',
        renyou_form: {
          jp: 'やすみ',
          jp_write: '休み',
          part_of_speech: '连用形',
        },
        verb_form: {
          jp: 'やすみます',
          jp_write: '休みます',
          part_of_speech: '动1',
        },
      },
      {
        cn: '现在',
        jp: 'いま',
        jp_write: '今',
        describe: '',
        part_of_speech: '名',
        scale: '①',
      },
    ]

    vi.mocked(fetch).mockImplementation(async (input) => {
      const url = requestUrl(input)
      if (url.endsWith('manifest.json')) return Response.json(manifest)
      if (url.endsWith('lesson-05.json')) return Response.json(lesson5)
      throw new Error(`unexpected url ${url}`)
    })

    const result = await loadAllWords('/data/words')
    expect(result.words[0]).toEqual({
      cn: '休息',
      jp: 'やすむ',
      jp_write: '休む',
      describe: '一类动词,自他动词',
      part_of_speech: '辞书形',
      scale: '③',
      renyou_form: {
        jp: 'やすみ',
        jp_write: '休み',
        part_of_speech: '连用形',
      },
      verb_form: {
        jp: 'やすみます',
        jp_write: '休みます',
        part_of_speech: '动1',
      },
      bookId: 'beginner-upper',
      unit: 2,
      lesson: 5,
      fileIndex: 0,
    })
    expect(result.words[1]).toEqual({
      cn: '现在',
      jp: 'いま',
      jp_write: '今',
      describe: '',
      part_of_speech: '名',
      scale: '①',
      bookId: 'beginner-upper',
      unit: 2,
      lesson: 5,
      fileIndex: 1,
    })
    expect(result.words[1]).not.toHaveProperty('renyou_form')
    expect(result.words[1]).not.toHaveProperty('verb_form')
  })
})
