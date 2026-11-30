# 动词形态手机展示 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 手机单词卡默认紧凑 +「形」展开；筛选可开「显示完整卡片」对齐桌面叠行，并记在本机。

**Architecture:** 复用 `wordFormLines`。`WordMobileBoard` 增加本机 `fullCard` 与会话级展开集合；筛选抽屉用草稿开关，确定后写入。卡片书写区/假名区按模式渲染一行或叠行。

**Tech Stack:** Vue 3、TypeScript、现有手机词表样式（「释」圆钮 + toon SVG）

**Spec:** `docs/superpowers/specs/2026-11-29-verb-forms-mobile-ui-design.md`

## Global Constraints

- 默认完整卡片关；有附加形态才出「形」
- 「形」贴书写旁，样式对齐「释」；展开 `is-on`
- 完整卡片开：无「形」，两区直接叠三行
- 完整卡片记 `localStorage`；展开态仅当次会话
- 筛选：草稿 + 确定生效；排在显示假名与语音之间
- scale 只跟辞书形假名；朗读/放大仍主词书写
- 错题本 / 背错题本 / 考试本次不改
- 不用 `any`；中文短注释对齐周围文件

---

## File Structure

| Path | Responsibility |
|------|----------------|
| `src/utils/wordForms.ts` | 可增 `hasExtraWordForms(word)` |
| `src/utils/wordForms.spec.ts` | 覆盖新助手（若新增） |
| `src/components/WordMobileBoard.vue` | UI 与记忆 |
| `.cursor/rules/project-map.mdc` | 手机一句 |

---

### Task 1: `hasExtraWordForms`（可选小助手）

**Files:**
- Modify: `src/utils/wordForms.ts`
- Modify: `src/utils/wordForms.spec.ts`

**Interfaces:**
- Produces: `export function hasExtraWordForms(word: Word): boolean`

- [ ] **Step 1: 单测**

```ts
  it('detects whether renyou or masu form exists', () => {
    expect(hasExtraWordForms(base())).toBe(false)
    expect(
      hasExtraWordForms(
        base({ renyou_form: { jp: 'やすみ', jp_write: '休み', part_of_speech: '连用形' } }),
      ),
    ).toBe(true)
  })
```

并从 `./wordForms` 增加导入 `hasExtraWordForms`。

- [ ] **Step 2: 实现**

```ts
/** 是否有连用形或ます形，决定要不要出「形」。 */
export function hasExtraWordForms(word: Word): boolean {
  return word.renyou_form != null || word.verb_form != null
}
```

- [ ] **Step 3:** `npm run test:unit -- src/utils/wordForms.spec.ts` → PASS

- [ ] **Step 4: Commit**

```powershell
git add src/utils/wordForms.ts src/utils/wordForms.spec.ts
git commit -m "feat: detect words with extra conjugated forms"
```

---

### Task 2: 手机卡片叠行、「形」、完整卡片开关

**Files:**
- Modify: `src/components/WordMobileBoard.vue`

**Interfaces:**
- Consumes: `wordFormLines`, `hasExtraWordForms`
- Storage key: `jl.word-board-full-card`，值为 `'1'` 表示开，其它/缺省为关

- [ ] **Step 1: 状态与读写**

在常量区（`LAYOUT_STORAGE_KEY` 旁）加：

```ts
const FULL_CARD_STORAGE_KEY = 'jl.word-board-full-card'
```

```ts
function readFullCard(): boolean {
  try {
    return localStorage.getItem(FULL_CARD_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}
```

```ts
const fullCard = ref(readFullCard())
const draftFullCard = ref(false)
const expandedFormKeys = ref<string[]>([])
```

`openDrawer('filter')` 里：`draftFullCard.value = fullCard.value`

`resetDraft` 的筛选分支：`draftFullCard.value = false`

`confirmFilter` 在 emit 之后（或之前）：

```ts
  fullCard.value = draftFullCard.value
  try {
    localStorage.setItem(FULL_CARD_STORAGE_KEY, fullCard.value ? '1' : '0')
  } catch {
    /* 这一次打开仍然按刚选的来。 */
  }
  if (fullCard.value) expandedFormKeys.value = []
```

切 `scopeKey` 的 watch 里顺带：`expandedFormKeys.value = []`

助手函数：

```ts
function showFormChip(word: Word) {
  return !fullCard.value && hasExtraWordForms(word)
}

function isFormExpanded(word: Word) {
  return expandedFormKeys.value.includes(wordKey(word))
}

function toggleFormExpand(word: Word) {
  const key = wordKey(word)
  if (isFormExpanded(word)) {
    expandedFormKeys.value = expandedFormKeys.value.filter((item) => item !== key)
    return
  }
  expandedFormKeys.value = [...expandedFormKeys.value, key]
}

/** 当前卡片书写/假名应展示的形态行。 */
function displayFormLines(word: Word) {
  const lines = wordFormLines(word)
  if (fullCard.value || isFormExpanded(word)) return lines
  return lines.slice(0, 1)
}
```

导入：`import { hasExtraWordForms, wordFormLines } from '@/utils/wordForms'`

- [ ] **Step 2: 筛选抽屉 UI**

在「显示假名」开关与「语音」之间插入：

```vue
      <div class="switch-row">
        <span class="full-card-label">
          <svg class="toon" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="5" y="3.2" width="14" height="17.6" rx="3" fill="#fffdf8" stroke="#14b8a6" stroke-width="1.5" />
            <path fill="none" stroke="#14b8a6" stroke-width="1.35" stroke-linecap="round" d="M8.2 8h7.6M8.2 12h7.6M8.2 16h5.2" />
            <circle cx="16.6" cy="6.2" r="1.55" fill="#f6b429" stroke="#f8882c" stroke-width="0.6" />
          </svg>
          显示完整卡片
        </span>
        <el-switch v-model="draftFullCard" aria-label="显示完整卡片" />
      </div>
```

`.full-card-label`：`display: inline-flex; align-items: center; gap: 8px;`；`.toon` 宽高约 22px（与更多菜单一致即可）。

- [ ] **Step 3: 卡片书写区叠行 +「形」**

把主词表卡片里所有展示 `word.jp_write` 的书写主展示（含对调后 `in-answer` 书写），改为按 `displayFormLines(word)` 渲染多行；每行：

```vue
<div v-for="(line, index) in displayFormLines(word)" :key="`w-${index}`" class="form-line">
  <span>{{ line.jp_write }}</span>
  <span v-if="line.part_of_speech.trim()" class="speech"> [{{ line.part_of_speech.trim() }}]</span>
</div>
```

注意：

- 可点击放大的外层 `button.write`：仅当 `displayFormLines` 的第一行（辞书形）仍用原放大逻辑 `zoomedWrite = word.jp_write`；叠行放在 button 内或改为外层 div + 第一行可点放大。推荐：外层保持结构，button 包住叠行文本，整块点击仍放大主词书写（与桌面一致）。
- 在书写文本旁、「释」之前或之后插入「形」（仅 `showFormChip(word)`）：

```vue
<button
  v-if="showFormChip(word)"
  type="button"
  class="explain form-chip"
  :class="{ 'is-on': isFormExpanded(word) }"
  :aria-pressed="isFormExpanded(word)"
  aria-label="展开或收起动词形态"
  @click.stop="toggleFormExpand(word)"
>
  形
</button>
```

「形」出现在**书写**旁：非对调时在 `card-top` 书写后；对调时在答案区书写后。中文旁的「释」逻辑不变。

- [ ] **Step 4: 假名区叠行**

主词表卡片假名由单行改为：

```vue
<p v-if="showJapanese" class="kana">
  <template v-if="displayFormLines(word).length">
    <span v-for="(line, index) in displayFormLines(word)" :key="`j-${index}`" class="form-line kana-form">
      <span>{{ line.jp }}</span>
      <span v-if="line.part_of_speech.trim()" class="speech"> [{{ line.part_of_speech.trim() }}]</span>
      <span v-if="index === 0 && word.scale" class="scale">{{ word.scale }}</span>
    </span>
  </template>
</p>
```

`.kana-form` / `.form-line`：`display: block; width: 100%; line-height: 1.45;`，避免和 flex 假名行抢布局。

- [ ] **Step 5: 「形」选中样式**

```css
.form-chip.is-on {
  background: #fff7e6;
  box-shadow: inset 0 0 0 1.25px #f8882c;
  color: #d97706;
}
```

- [ ] **Step 6: 浏览器核对**

手机布局或窄触摸模拟下打开第 5 课「休む」：默认一行+「形」；点开三行；筛选开完整卡片后无「形」且直接三行；刷新仍保持完整卡片。

- [ ] **Step 7: Commit**

```powershell
git add src/components/WordMobileBoard.vue
git commit -m "feat: show expandable verb forms on mobile word cards"
```

---

### Task 3: 项目地图与回归

**Files:**
- Modify: `.cursor/rules/project-map.mdc`

- [ ] **Step 1:** 在手机单词本叙述处补：默认书写/假名一行辞书形，有附加形态时书写旁「形」可展开叠行；筛选「显示完整卡片」开则直接叠行并记本机。

- [ ] **Step 2:** `npm run test:unit`；`npx vue-tsc -b --pretty false`

- [ ] **Step 3: Commit**

```powershell
git add .cursor/rules/project-map.mdc
git commit -m "docs: note mobile verb form card modes on word map"
```

---

## Spec coverage

| Spec | Task |
|------|------|
| hasExtra / 行序复用 | Task 1 |
| 「形」、展开、完整卡片、筛选、localStorage | Task 2 |
| 地图 | Task 3 |
| 考试/错题本不做 | 无对应改动 |
