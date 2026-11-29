# 动词形态桌面展示 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 桌面单词表在书写列与假名列对有附加形态的词叠行展示，并带词性标签。

**Architecture:** `wordForms.ts` 从 `Word` 抽出有序形态行；`WordListTable` 两列按行渲染。无附加形态时仍一行，观感与改前一致。

**Tech Stack:** Vue 3、TypeScript、Vitest、Element Plus 表格

**Spec:** `docs/superpowers/specs/2026-11-29-verb-forms-desktop-ui-design.md`

## Global Constraints

- 只改桌面 `WordListTable`；不做手机
- 行序：主词 → `renyou_form`（有则）→ `verb_form`（有则）
- 中文列仍显示主词 `[词性]`
- 书写/假名两列每行都带 ` [词性]`
- 隐藏整列叠行；放大与朗读仍对主词书写
- 命名与注释风格对齐 `src/utils/wordDisplay.ts`；不用 `any`

---

## File Structure

| Path | Responsibility |
|------|----------------|
| `src/utils/wordForms.ts` | `WordFormLine` + `wordFormLines(word)` |
| `src/utils/wordForms.spec.ts` | 有/无附加形态的行序与字段 |
| `src/components/WordListTable.vue` | 两列叠行渲染 |
| `.cursor/rules/project-map.mdc` | 桌面叠行一句 |

---

### Task 1: `wordFormLines` 工具与单测

**Files:**
- Create: `src/utils/wordForms.ts`
- Create: `src/utils/wordForms.spec.ts`

**Interfaces:**
- Produces:
```ts
export interface WordFormLine {
  jp: string
  jp_write: string
  part_of_speech: string
}
export function wordFormLines(word: Word): WordFormLine[]
```

- [ ] **Step 1: 写失败单测**

```ts
import { describe, expect, it } from 'vitest'
import type { Word } from '@/types/word'
import { wordFormLines } from './wordForms'

function base(partial: Partial<Word> = {}): Word {
  return {
    cn: '休息',
    jp: 'やすむ',
    jp_write: '休む',
    describe: '一类动词,自他动词',
    part_of_speech: '辞书形',
    scale: '③',
    bookId: 'beginner-upper',
    unit: 2,
    lesson: 5,
    ...partial,
  }
}

describe('wordFormLines', () => {
  it('returns only the main line when no extra forms', () => {
    expect(wordFormLines(base({ cn: '现在', jp: 'いま', jp_write: '今', part_of_speech: '名', describe: '', scale: '①' }))).toEqual([
      { jp: 'いま', jp_write: '今', part_of_speech: '名' },
    ])
  })

  it('orders dictionary, renyou, then masu forms', () => {
    expect(
      wordFormLines(
        base({
          renyou_form: { jp: 'やすみ', jp_write: '休み', part_of_speech: '连用形' },
          verb_form: { jp: 'やすみます', jp_write: '休みます', part_of_speech: '动1' },
        }),
      ),
    ).toEqual([
      { jp: 'やすむ', jp_write: '休む', part_of_speech: '辞书形' },
      { jp: 'やすみ', jp_write: '休み', part_of_speech: '连用形' },
      { jp: 'やすみます', jp_write: '休みます', part_of_speech: '动1' },
    ])
  })
})
```

- [ ] **Step 2: 跑测确认失败**

Run: `npm run test:unit -- src/utils/wordForms.spec.ts`  
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现**

```ts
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
```

- [ ] **Step 4: 跑测确认通过**

Run: `npm run test:unit -- src/utils/wordForms.spec.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```powershell
git add src/utils/wordForms.ts src/utils/wordForms.spec.ts
git commit -m "feat: derive ordered word form lines for table display"
```

---

### Task 2: `WordListTable` 叠行渲染

**Files:**
- Modify: `src/components/WordListTable.vue`

**Interfaces:**
- Consumes: `wordFormLines(word): WordFormLine[]`

- [ ] **Step 1: 引入并在书写列、假名列按行渲染**

`script` 增加：`import { wordFormLines } from '@/utils/wordForms'`

书写列文本区由单行改为（隐藏时整列仍一块 `***隐藏***`）：

```vue
<span class="jp-write" :class="{ 'hidden-text': isWriteHidden(row.order) }">
  <template v-if="isWriteHidden(row.order)">***隐藏***</template>
  <template v-else>
    <div v-for="(line, index) in wordFormLines(row.word)" :key="`w-${index}`" class="form-line">
      <span>{{ line.jp_write }}</span>
      <span v-if="line.part_of_speech.trim()" class="cn-speech"> [{{ line.part_of_speech.trim() }}]</span>
    </div>
  </template>
</span>
```

假名列同理，用 `line.jp`，key 用 `` `j-${index}` ``，class 仍用 `jp-text` 包住叠行。

- [ ] **Step 2: 样式**

```css
.form-line {
  line-height: 1.45;
}
```

保持 `jp-write` / `jp-text` 的左对齐与加粗；多行自然换行即可。

- [ ] **Step 3: 浏览器核对**

打开 http://localhost:5173/words ，初级上册 / 第2单元 / 第5课，确认「休む」两列三行；普通名词仍一行。

- [ ] **Step 4: Commit**

```powershell
git add src/components/WordListTable.vue
git commit -m "feat: stack verb forms in desktop word table columns"
```

---

### Task 3: 项目地图与回归

**Files:**
- Modify: `.cursor/rules/project-map.mdc`

- [ ] **Step 1:** 在单词本桌面表格相关叙述中补一句：有 `renyou_form` / `verb_form` 时，书写列与假名列按辞书形→连用形→ます形叠行，每行带词性标签；中文列仍显示主词词性。

- [ ] **Step 2:**

Run: `npm run test:unit`  
Run: `npx vue-tsc -b --pretty false`  
Expected: 全绿

- [ ] **Step 3: Commit**

```powershell
git add .cursor/rules/project-map.mdc
git commit -m "docs: note desktop stacked verb forms on word map"
```

---

## Spec coverage

| Spec | Task |
|------|------|
| `wordFormLines` 行序 | Task 1 |
| 两列叠行 + 标签 | Task 2 |
| 中文列主词词性不变 | Task 2（不改中文列逻辑） |
| 隐藏/放大/朗读 | Task 2（保持现有按钮） |
| 项目地图 | Task 3 |
| 手机不做 | 无手机 task |
