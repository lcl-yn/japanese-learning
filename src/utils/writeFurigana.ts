/** 桌面书写注音是否打开。没记过就是关闭。 */
export const WRITE_FURIGANA_KEY = 'showWriteFurigana'

/**
 * 读本机记下的书写注音开关。
 *
 * @return 打开为 true；没记过、记坏了或读不到时为 false
 */
export function readWriteFurigana(): boolean {
  try {
    return localStorage.getItem(WRITE_FURIGANA_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * 记住桌面书写注音的开关。
 *
 * @param on 是否在日文书写上显示对照假名
 */
export function writeWriteFurigana(on: boolean): void {
  localStorage.setItem(WRITE_FURIGANA_KEY, on ? '1' : '0')
}
