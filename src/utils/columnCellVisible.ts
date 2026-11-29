/**
 * 顶栏开关与行内名单共同决定这一格是否显示原文。
 *
 * @param columnShown 顶栏该列是否打开
 * @param rowHideEnabled 是否启用行内隐藏/揭开
 * @param inHiddenSet 是否在「行内隐藏」名单（仅顶栏开时生效）
 * @param inRevealedSet 是否在「行内揭开」名单（仅顶栏关时生效）
 * @return 应显示原文时为 true
 */
export function isColumnCellVisible(
  columnShown: boolean,
  rowHideEnabled: boolean,
  inHiddenSet: boolean,
  inRevealedSet: boolean,
): boolean {
  if (!rowHideEnabled) return columnShown
  return columnShown ? !inHiddenSet : inRevealedSet
}
