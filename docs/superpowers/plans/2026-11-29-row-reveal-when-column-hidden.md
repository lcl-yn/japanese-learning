# 顶栏隐藏后行内单独显示 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 桌面词表在顶栏关掉「显示日文 / 显示假名」后，仍可用行内按钮单独显示或再隐藏这一格。

**Architecture:** 抽出纯函数 `isColumnCellVisible` 统一顶栏开关与行内隐藏/揭开名单；`WordListTable` 增加揭开名单，顶栏关时仍渲染单元格与「显示 / 隐藏」按钮。

**Tech Stack:** Vue 3、TypeScript、Vitest、Element Plus

**Spec:** `docs/superpowers/specs/2026-11-29-row-reveal-when-column-hidden-design.md`

## Global Constraints

- 只改桌面 `WordListTable`；不做手机、考试、中文列
- 假名与日文书写都支持；可来回切
- `rowHide === false` 时无行内按钮
- 朗读在假名操作区始终可点；放大仅书写当前可见时出现
- 不写 localStorage；不改项目地图
- 命名与注释对齐 `src/utils/wordDisplay.ts`；不用 `any`
- 未获用户明确要求时不要 `git commit`

---

## File Structure

| Path | Responsibility |
|------|----------------|
| `src/utils/columnCellVisible.ts` | 顶栏 + 行内名单 → 是否显示原文 |
| `src/utils/columnCellVisible.spec.ts` | 四种开关/名单组合 |
| `src/components/WordListTable.vue` | 揭开名单、可见性、模板在顶栏关时仍给行内按钮 |

---

### Task 1: `isColumnCellVisible` 工具与单测

**Files:**
- Create: `src/utils/columnCellVisible.ts`
- Create: `src/utils/columnCellVisible.spec.ts`

**Interfaces:**
- Produces:
```ts
/** 顶栏开关与行内名单共同决定这一格是否显示原文。 */
export function isColumnCellVisible(
  columnShown: boolean,
  rowHideEnabled: boolean,
  inHiddenSet: boolean,
  inRevealedSet: boolean,
): boolean
```

- [x] **Step 1: 写失败单测**

```ts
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
```

- [x] **Step 2: 跑测确认失败**

Run: `npm run test:unit -- src/utils/columnCellVisible.spec.ts`  
Expected: FAIL（模块不存在或函数未导出）

- [x] **Step 3: 最小实现**

```ts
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
```

- [x] **Step 4: 跑测确认通过**

Run: `npm run test:unit -- src/utils/columnCellVisible.spec.ts`  
Expected: PASS

---

### Task 2: `WordListTable` 接入揭开名单与可见性

**Files:**
- Modify: `src/components/WordListTable.vue`

**Interfaces:**
- Consumes: `isColumnCellVisible` from `@/utils/columnCellVisible`
- Produces: 假名/书写列在顶栏关且 `rowHide` 时仍有「显示 / 隐藏」；揭开名单 `revealedKey` / `revealedWriteKey`

- [x] **Step 1: script 增加揭开名单与可见性封装**

在 `hiddenWriteKey` 旁增加：

```ts
import { isColumnCellVisible } from '@/utils/columnCellVisible'

const revealedKey = ref<string[]>([])
const revealedWriteKey = ref<string[]>([])
```

把「是否在名单里」与「是否显示原文」分开。将现有 `isRowHidden` / `isWriteHidden` 改为只查名单（或保留名但语义改为「当前格不可见」——推荐下面这组清晰命名）：

```ts
function inHiddenKey(order: number) {
  return hiddenKey.value.includes(rowKey(order))
}

function inHiddenWriteKey(order: number) {
  return hiddenWriteKey.value.includes(rowKey(order))
}

function inRevealedKey(order: number) {
  return revealedKey.value.includes(rowKey(order))
}

function inRevealedWriteKey(order: number) {
  return revealedWriteKey.value.includes(rowKey(order))
}

function isJpCellVisible(order: number) {
  return isColumnCellVisible(
    props.showJapanese,
    props.rowHide,
    inHiddenKey(order),
    inRevealedKey(order),
  )
}

function isWriteCellVisible(order: number) {
  return isColumnCellVisible(
    props.showJpWrite,
    props.rowHide,
    inHiddenWriteKey(order),
    inRevealedWriteKey(order),
  )
}
```

`toggleHide`：顶栏开时改 `hiddenKey`（逻辑同现有）；顶栏关时改 `revealedKey`（在则移除，不在则加入）。

`toggleWriteHide`：对 `hiddenWriteKey` / `revealedWriteKey` 同样处理。

`canZoomWrite` 改为依赖 `isWriteCellVisible(order)`：

```ts
function canZoomWrite(word: Word, order: number) {
  return word.jp_write.trim() !== '' && isWriteCellVisible(order)
}
```

模板与其它引用里，凡表示「这一格当前是否露原文」处，改用 `isJpCellVisible` / `isWriteCellVisible`；按钮文案：

```ts
isJpCellVisible(row.order) ? '隐藏' : '显示'
isWriteCellVisible(row.order) ? '隐藏' : '显示'
```

- [x] **Step 2: 改书写列表格模板**

用「`rowHide || showJpWrite` 时渲染单元格，否则整列 `***隐藏***`」替换现有 `v-if="showJpWrite"` / `v-else`：

```vue
<el-table-column label="日文书写" min-width="180" align="center">
  <template #default="{ row }">
    <div v-if="rowHide || showJpWrite" class="jp-write-cell">
      <span class="jp-write" :class="{ 'hidden-text': !isWriteCellVisible(row.order) }">
        <template v-if="!isWriteCellVisible(row.order)">***隐藏***</template>
        <template v-else>
          <div v-for="(line, index) in wordFormLines(row.word)" :key="`w-${index}`" class="form-line">
            <span>{{ line.jp_write }}</span>
            <span
              v-if="hasExtraWordForms(row.word) && line.part_of_speech.trim()"
              class="cn-speech"
            >
              [{{ line.part_of_speech.trim() }}]
            </span>
          </div>
        </template>
      </span>
      <div class="jp-actions">
        <el-button
          v-if="canZoomWrite(row.word, row.order)"
          size="small"
          aria-label="放大日文书写"
          @click="openWriteZoom(row.word.jp_write)"
        >
          <el-icon :size="14"><ZoomIn /></el-icon>
        </el-button>
        <el-button v-if="rowHide" size="small" @click="toggleWriteHide(row.order)">
          {{ isWriteCellVisible(row.order) ? '隐藏' : '显示' }}
        </el-button>
      </div>
    </div>
    <span v-else class="hidden-text">***隐藏***</span>
  </template>
</el-table-column>
```

- [x] **Step 3: 改假名列表格模板**

同样用 `rowHide || showJapanese`：

```vue
<el-table-column label="读音（假名）" min-width="240" align="center">
  <template #default="{ row }">
    <div v-if="rowHide || showJapanese" class="jp-cell">
      <span class="jp-text" :class="{ 'hidden-text': !isJpCellVisible(row.order) }">
        <template v-if="!isJpCellVisible(row.order)">***隐藏***</template>
        <template v-else>
          <div v-for="(line, index) in wordFormLines(row.word)" :key="`j-${index}`" class="form-line">
            <span>{{ line.jp }}</span>
            <span
              v-if="hasExtraWordForms(row.word) && line.part_of_speech.trim()"
              class="cn-speech"
            >
              [{{ line.part_of_speech.trim() }}]
            </span>
          </div>
        </template>
      </span>
      <div class="jp-actions">
        <el-button size="small" @click="onSpeak(row.word)">朗读</el-button>
        <el-button v-if="rowHide" size="small" @click="toggleHide(row.order)">
          {{ isJpCellVisible(row.order) ? '隐藏' : '显示' }}
        </el-button>
      </div>
    </div>
    <span v-else class="hidden-text">***隐藏***</span>
  </template>
</el-table-column>
```

- [x] **Step 4: 跑单测 + 类型检查**

Run: `npm run test:unit -- src/utils/columnCellVisible.spec.ts`  
Expected: PASS

Run: `npx vue-tsc -b --pretty false`  
Expected: 无错误

- [x] **Step 5: 浏览器验收（桌面单词本）**

1. 关「显示假名」：每行有「显示」；点一条只露假名；再点「隐藏」盖回；「朗读」仍在。
2. 关「显示日文」：同上；揭开后有放大。
3. 顶栏开：原有行内隐藏仍可用。
4. 中文列关顶栏后仍无行内按钮。

---

## Self-Review

1. **Spec coverage:** 两列揭开、来回切、朗读/放大、`rowHide`、不持久化、不做手机/中文/考试 — 均在 Task 1–2。
2. **Placeholders:** 无。
3. **Type consistency:** `isColumnCellVisible` 四布尔参数与组件封装一致。
