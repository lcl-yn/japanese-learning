# 词条动词形态 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 词条支持可选连用形与ます形；类型与加载透传这两个字段；初级上册第 5 课动词按辞书形主词改写并合并「休み」。

**Architecture:** 在 `Word` 上增加可选 `renyou_form` / `verb_form`（嵌套 `WordForm`）。`wordsLoader.toWord` 有则原样带入内存，没有则省略。第 5 课 JSON 按设计表改写；界面与添加/修改对话框本次不改。修改词条时 `replaceStoredWord` 已 `...previous`，会保留新字段。

**Tech Stack:** Vue 3、TypeScript、Vitest、现有 `public/data/words` JSON

**Spec:** `docs/superpowers/specs/2026-11-29-verb-forms-design.md`

## Global Constraints

- 主词 = 辞书形，`part_of_speech` 为「辞书形」
- `renyou_form.part_of_speech` 为「连用形」
- `verb_form.part_of_speech` 为「动1」/「动2」/「动3」
- 无动词形态的词不写这两个字段
- `describe` 不改写（休息合并后保留原动词条说明）
- `cn` 去掉「(动词)」后缀
- 休息合并时 `scale` 用原名词「休み」的 `③`
- 本次只改类型、加载透传、第 5 课数据与项目地图；不做界面
- 沿用 `<script setup lang="ts">` / Pinia；不用 `any`；`vue-tsc` 保持通过

---

## File Structure

| Path | Responsibility |
|------|----------------|
| `src/types/word.ts` | `WordForm` + `Word` 上可选 `renyou_form` / `verb_form` |
| `src/services/wordsLoader.ts` | `LessonWord` 与 `toWord` 透传两字段 |
| `src/services/wordsLoader.spec.ts` | 有形态时透传、无形态时不出现 |
| `public/data/words/beginner-upper/lesson-05.json` | 第 5 课动词改写与合并 |
| `.cursor/rules/project-map.mdc` | 词条字段说明补上两形态 |

---

### Task 1: 类型与加载透传

**Files:**
- Modify: `src/types/word.ts`
- Modify: `src/services/wordsLoader.ts`
- Modify: `src/services/wordsLoader.spec.ts`

**Interfaces:**
- Produces:
  - `export interface WordForm { jp: string; jp_write: string; part_of_speech: string }`
  - `Word.renyou_form?: WordForm`
  - `Word.verb_form?: WordForm`
  - 加载后内存词条在 JSON 有字段时带上同结构对象；没有则属性不存在（`undefined`）

- [ ] **Step 1: 写失败单测（透传与省略）**

在 `src/services/wordsLoader.spec.ts` 末尾追加：

```ts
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
```

- [ ] **Step 2: 跑单测，确认失败**

Run: `npm run test:unit -- src/services/wordsLoader.spec.ts`

Expected: 新用例 FAIL（实际词条没有 `renyou_form` / `verb_form`）

- [ ] **Step 3: 扩展类型**

在 `src/types/word.ts` 的 `Word` 接口之前加入：

```ts
/** 词条上的附加形态（连用形或ます形）。 */
export interface WordForm {
  jp: string
  jp_write: string
  part_of_speech: string
}
```

在 `Word` 的 `scale` 字段后加入：

```ts
  /** 连用形。没有则省略。 */
  renyou_form?: WordForm
  /** ます形（动词变形）。没有则省略；词性为动1 / 动2 / 动3。 */
  verb_form?: WordForm
```

- [ ] **Step 4: 加载透传**

在 `src/services/wordsLoader.ts`：

1. `LessonWord` 增加：

```ts
  renyou_form?: WordForm
  verb_form?: WordForm
```

并在文件顶部增加：`import type { Word, WordForm, WordsManifest } from '@/types/word'`（把原 `Word, WordsManifest` 导入改成含 `WordForm`）。

2. 在 `toWord` 内，`scale` 赋值之后、返回对象字面量里按需展开（仅当是对象且含字符串字段时带上；最小实现：有值则原样放入）：

```ts
function toWord(raw: LessonWord, location: WordLocation): Word {
  const word: Word = {
    cn: raw.cn,
    jp: raw.jp,
    jp_write: raw.jp_write ?? '',
    describe: typeof raw.describe === 'string' ? raw.describe : '',
    part_of_speech: raw.part_of_speech ?? '',
    scale: typeof raw.scale === 'string' ? raw.scale : '',
    bookId: location.bookId,
    unit: location.unit,
    lesson: location.lesson,
  }
  if (raw.renyou_form) word.renyou_form = raw.renyou_form
  if (raw.verb_form) word.verb_form = raw.verb_form
  return word
}
```

把 `toWord` 注释补一句：有 `renyou_form` / `verb_form` 时原样带入，没有则省略。

- [ ] **Step 5: 再跑单测**

Run: `npm run test:unit -- src/services/wordsLoader.spec.ts`

Expected: 全部 PASS

- [ ] **Step 6: Commit**

```powershell
git add src/types/word.ts src/services/wordsLoader.ts src/services/wordsLoader.spec.ts
git commit -m "feat: load optional renyou_form and verb_form on words"
```

---

### Task 2: 改写第 5 课词表

**Files:**
- Modify: `public/data/words/beginner-upper/lesson-05.json`

**Interfaces:**
- Consumes: Task 1 的 JSON 字段约定
- Produces: 第 5 课中 7 个动词语义各一条辞书形主词；原「休み」「休みます」两条删除并合并

- [ ] **Step 1: 删除并替换动词相关条目**

打开 `public/data/words/beginner-upper/lesson-05.json`：

1. 删除整条名词「休息」`休み` / `やすみ`（`part_of_speech`: `名`）。
2. 将下列 7 条 `part_of_speech` 为 `动词` 的条目，整段替换为下表对应 JSON（保持文件其余词顺序与缩进：4 空格；原「休み」所在位置不再保留空位，动词区按原动词顺序写出这 7 条）。

**休息**（合并后；`describe` 与原动词条相同；`scale` 用原名词 `③`）：

```json
{
    "cn": "休息",
    "jp": "やすむ",
    "jp_write": "休む",
    "describe": "一类动词,自他动词",
    "part_of_speech": "辞书形",
    "scale": "③",
    "renyou_form": {
        "jp": "やすみ",
        "jp_write": "休み",
        "part_of_speech": "连用形"
    },
    "verb_form": {
        "jp": "やすみます",
        "jp_write": "休みます",
        "part_of_speech": "动1"
    }
}
```

**干活,工作**：

```json
{
    "cn": "干活,工作",
    "jp": "はたらく",
    "jp_write": "働く",
    "describe": "一类动词,自动词",
    "part_of_speech": "辞书形",
    "scale": "",
    "renyou_form": {
        "jp": "はたらき",
        "jp_write": "働き",
        "part_of_speech": "连用形"
    },
    "verb_form": {
        "jp": "はたらきます",
        "jp_write": "働きます",
        "part_of_speech": "动1"
    }
}
```

**开始**：

```json
{
    "cn": "开始",
    "jp": "はじまる",
    "jp_write": "始まる",
    "describe": "一类动词,自动词",
    "part_of_speech": "辞书形",
    "scale": "",
    "renyou_form": {
        "jp": "はじまり",
        "jp_write": "始まり",
        "part_of_speech": "连用形"
    },
    "verb_form": {
        "jp": "はじまります",
        "jp_write": "始まります",
        "part_of_speech": "动1"
    }
}
```

**结束**：

```json
{
    "cn": "结束",
    "jp": "おわる",
    "jp_write": "終わる",
    "describe": "一类动词,自他动词",
    "part_of_speech": "辞书形",
    "scale": "",
    "renyou_form": {
        "jp": "おわり",
        "jp_write": "終わり",
        "part_of_speech": "连用形"
    },
    "verb_form": {
        "jp": "おわります",
        "jp_write": "終わります",
        "part_of_speech": "动1"
    }
}
```

**起床**：

```json
{
    "cn": "起床",
    "jp": "おきる",
    "jp_write": "起きる",
    "describe": "二类动词,自动词",
    "part_of_speech": "辞书形",
    "scale": "",
    "renyou_form": {
        "jp": "おき",
        "jp_write": "起き",
        "part_of_speech": "连用形"
    },
    "verb_form": {
        "jp": "おきます",
        "jp_write": "起きます",
        "part_of_speech": "动2"
    }
}
```

**睡觉**：

```json
{
    "cn": "睡觉",
    "jp": "ねる",
    "jp_write": "寝る",
    "describe": "二类动词,自动词",
    "part_of_speech": "辞书形",
    "scale": "",
    "renyou_form": {
        "jp": "ね",
        "jp_write": "寝",
        "part_of_speech": "连用形"
    },
    "verb_form": {
        "jp": "ねます",
        "jp_write": "寝ます",
        "part_of_speech": "动2"
    }
}
```

**学习**：

```json
{
    "cn": "学习",
    "jp": "べんきょうする",
    "jp_write": "勉強する",
    "describe": "三类动词",
    "part_of_speech": "辞书形",
    "scale": "",
    "renyou_form": {
        "jp": "べんきょうし",
        "jp_write": "勉強し",
        "part_of_speech": "连用形"
    },
    "verb_form": {
        "jp": "べんきょうします",
        "jp_write": "勉強します",
        "part_of_speech": "动3"
    }
}
```

- [ ] **Step 2: 核对 JSON**

Run:

```powershell
node -e "const w=require('./public/data/words/beginner-upper/lesson-05.json'); const v=w.filter(x=>x.part_of_speech==='辞书形'); console.log(v.length, v.map(x=>x.jp_write).join(',')); console.log('yasumi noun', w.some(x=>x.jp_write==='休み'&&x.part_of_speech==='名')); console.log('masu only', w.some(x=>x.part_of_speech==='动词'));"
```

Expected 输出类似：

```
7 休む,働く,始まる,終わる,起きる,寝る,勉強する
yasumi noun false
masu only false
```

- [ ] **Step 3: Commit**

```powershell
git add public/data/words/beginner-upper/lesson-05.json
git commit -m "data: rewrite lesson 5 verbs as dictionary form with renyou and masu"
```

---

### Task 3: 更新项目地图

**Files:**
- Modify: `.cursor/rules/project-map.mdc`

**Interfaces:**
- Consumes: Task 1 字段名
- Produces: 地图里词条字段列表含 `renyou_form`、`verb_form` 及简短含义

- [ ] **Step 1: 改词条字段说明**

在 `.cursor/rules/project-map.mdc` 中「字段：`cn`、`jp`…」那一段，在 `scale` 说明之后补上（保持同一段叙述风格）：

- `renyou_form`（可选：连用形的 `jp` / `jp_write` / `part_of_speech`，词性为「连用形」）
- `verb_form`（可选：ます形的 `jp` / `jp_write` / `part_of_speech`，词性为「动1」/「动2」/「动3」）
- 主词为辞书形时 `part_of_speech` 为「辞书形」；没有动词形态的词不写这两字段

不要整篇重写地图，只改词条字段相关句子。

- [ ] **Step 2: Commit**

```powershell
git add .cursor/rules/project-map.mdc
git commit -m "docs: note renyou_form and verb_form on word map"
```

---

### Task 4: 类型检查与回归

**Files:**
- 无新文件（验证）

- [ ] **Step 1: 跑单元测试**

Run: `npm run test:unit`

Expected: 全部 PASS

- [ ] **Step 2: 跑类型检查**

Run: `npx vue-tsc -b --pretty false`

Expected: 无错误退出

- [ ] **Step 3: 若有失败则修好后再提交；若已全部绿且无未提交改动则跳过 commit**

---

## Spec coverage (self-review)

| Spec 要求 | Task |
|-----------|------|
| `WordForm` + 可选两字段 | Task 1 |
| 加载透传 / 无则省略 | Task 1 |
| 第 5 课 7 动词改写与休息合并 | Task 2 |
| `describe` 不改写、休息 `scale`③、cn 去后缀 | Task 2 JSON |
| 界面不做 | 无 UI task |
| 项目地图词条字段 | Task 3 |
| `vue-tsc` / 测试 | Task 4 |
