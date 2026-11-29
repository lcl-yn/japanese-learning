import type { Word } from '@/types/word'

export interface WordFormLine {
  jp: string
  jp_write: string
  part_of_speech: string
}

/**
 * 单词表要展示的形态行：主词，然后连用形、ます形（有则追加）。
 *
 * @param word 词条
 * @return 至少一行；无附加形态时只有主词
 */
export function wordFormLines(word: Word): WordFormLine[] {
  const lines: WordFormLine[] = [
    { jp: word.jp, jp_write: word.jp_write, part_of_speech: word.part_of_speech },
  ]
  if (word.renyou_form) lines.push({ ...word.renyou_form })
  if (word.verb_form) lines.push({ ...word.verb_form })
  return lines
}

/** 是否有连用形或ます形，决定要不要出「形」。 */
export function hasExtraWordForms(word: Word): boolean {
  return word.renyou_form != null || word.verb_form != null
}
