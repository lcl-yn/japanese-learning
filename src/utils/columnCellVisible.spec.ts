import { describe, expect, it } from 'vitest'
import { isColumnCellVisible } from './columnCellVisible'

describe('isColumnCellVisible', () => {
  it('ignores row sets when row hide is disabled', () => {
    expect(isColumnCellVisible(true, false, true, false)).toBe(true)
    expect(isColumnCellVisible(false, false, false, true)).toBe(false)
  })

  it('hides rows in the hidden set when the column is shown', () => {
    expect(isColumnCellVisible(true, true, false, false)).toBe(true)
    expect(isColumnCellVisible(true, true, true, false)).toBe(false)
  })

  it('shows only revealed rows when the column is hidden', () => {
    expect(isColumnCellVisible(false, true, false, false)).toBe(false)
    expect(isColumnCellVisible(false, true, false, true)).toBe(true)
  })
})
