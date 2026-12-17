<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { CircleClose, Search } from '@element-plus/icons-vue'
import PracticeSession from '@/components/PracticeSession.vue'
import WordListTable from '@/components/WordListTable.vue'
import WordMobileBoard from '@/components/WordMobileBoard.vue'
import { partOfSpeechOptions, wordPartOfSpeech } from '@/data/partOfSpeech'
import { saveNewWord, saveUpdatedWord } from '@/services/wordSave'
import { useWordsStore } from '@/stores/words'
import type { Word } from '@/types/word'
import { parseWordAppendBody, parseWordUpdateBody } from '@/utils/wordAppend'
import { matchesCnPrefix } from '@/utils/cnSearch'
import { wordPages } from '@/utils/unitPages'
import { loadVoices, preferredJapaneseVoice, type VoiceOption } from '@/utils/speech'
import { readWriteFurigana, writeWriteFurigana } from '@/utils/writeFurigana'
import { phoneLayout } from '@/utils/phoneLayout'
import { WORDS_DESCRIPTION } from '@/utils/seo'

/** 输入法组字时回车的 keyCode，只确认候选，不触发搜索。 */
const IME_PROCESS_KEY = 229

/** 单词本里「全部册」的取值，不对应清单里的某一册。 */
const ALL_BOOKS = 'all'

/** 单词本里「全部单元」的取值。 */
const ALL_UNITS = 0

/** 单词本里「全部词性」的取值。 */
const ALL_PARTS = 'all'

const wordsStore = useWordsStore()

function startingBook() {
  if (wordsStore.currentBookId !== 'all') return wordsStore.currentBookId
  const withLesson = wordsStore.manifest.books.find((book) =>
    book.units.some((unit) => unit.lessons.length > 0),
  )
  return withLesson?.code ?? wordsStore.manifest.books[0]?.code ?? ''
}

function startingUnit(nextBookId: string) {
  const book = wordsStore.manifest.books.find((item) => item.code === nextBookId)
  if (wordsStore.currentBookId === nextBookId && wordsStore.currentUnitId !== 0) {
    return wordsStore.currentUnitId
  }
  return book?.units[0]?.unit ?? 0
}

const bookId = ref(startingBook())
const unitId = ref(startingUnit(bookId.value))
const lessonId = ref(0)
const partId = ref(ALL_PARTS)

const canAddWord = import.meta.env.DEV

const addOpen = ref(false)
const editingWord = ref<Word | null>(null)
const adding = ref(false)
const showFieldError = ref(false)
const formBookId = ref('')
const formUnitId = ref(0)
const formLessonId = ref(0)
const formCn = ref('')
const formJp = ref('')
const formJpWrite = ref('')
const formDescribe = ref('')
const formPart = ref('')

const locationLocked = computed(
  () => bookId.value !== ALL_BOOKS && unitId.value !== ALL_UNITS && lessonId.value !== 0,
)

const dialogLocked = computed(() => editingWord.value !== null || locationLocked.value)

const lockedLabel = computed(() => {
  const sourceBook = editingWord.value?.bookId ?? bookId.value
  const sourceUnit = editingWord.value?.unit ?? unitId.value
  const sourceLesson = editingWord.value?.lesson ?? lessonId.value
  const book = wordsStore.manifest.books.find((item) => item.code === sourceBook)
  const unit = book?.units.find((item) => item.unit === sourceUnit)
  const lessonName =
    unit?.lessons.find((item) => item.lesson === sourceLesson)?.name ??
    wordPages(unit).find((item) => item.lesson === sourceLesson)?.name ??
    ''
  return [book?.name, unit?.name, lessonName].filter(Boolean).join(' / ')
})

const formUnits = computed(
  () => wordsStore.manifest.books.find((item) => item.code === formBookId.value)?.units ?? [],
)

const formLessons = computed(() => {
  const unit = formUnits.value.find((item) => item.unit === formUnitId.value)
  const choices = (unit?.lessons ?? []).map((lesson) => ({
    key: `lesson-${lesson.id}`,
    lesson: lesson.lesson,
    name: lesson.name,
  }))
  for (const page of wordPages(unit)) {
    choices.push({ key: `page-${page.id}`, lesson: page.lesson, name: page.name })
  }
  return choices
})

function openAddDialog() {
  editingWord.value = null
  showFieldError.value = false
  formCn.value = ''
  formJp.value = ''
  formJpWrite.value = ''
  formDescribe.value = ''
  formPart.value = ''
  formBookId.value = bookId.value === ALL_BOOKS ? '' : bookId.value
  formUnitId.value = bookId.value !== ALL_BOOKS && unitId.value !== ALL_UNITS ? unitId.value : 0
  formLessonId.value = locationLocked.value ? lessonId.value : 0
  addOpen.value = true
}

function openEditDialog(word: Word) {
  editingWord.value = word
  showFieldError.value = false
  formCn.value = word.cn
  formJp.value = word.jp
  formJpWrite.value = word.jp_write
  formDescribe.value = word.describe
  formPart.value = word.part_of_speech
  addOpen.value = true
}

function onFormBookChange(nextBookId: string) {
  formBookId.value = nextBookId
  formUnitId.value = 0
  formLessonId.value = 0
}

function onFormUnitChange(nextUnitId: number) {
  formUnitId.value = nextUnitId
  formLessonId.value = 0
}

function onFormLessonChange(nextLessonId: number) {
  formLessonId.value = nextLessonId
}

async function submitAddWord() {
  const cnBlank = formCn.value.trim() === ''
  const jpBlank = formJp.value.trim() === ''
  const writeBlank = formJpWrite.value.trim() === ''
  if (cnBlank || jpBlank || writeBlank) {
    showFieldError.value = true
    return
  }
  const editing = editingWord.value
  const targetBook = editing ? editing.bookId : locationLocked.value ? bookId.value : formBookId.value
  const targetUnit = editing ? editing.unit : locationLocked.value ? unitId.value : formUnitId.value
  const targetLesson = editing ? editing.lesson : locationLocked.value ? lessonId.value : formLessonId.value
  if (!editing && !locationLocked.value && (targetBook === '' || targetUnit === 0 || targetLesson === 0)) {
    ElMessage.error('请选择册、单元和课')
    return
  }
  const fields = {
    bookId: targetBook,
    unit: targetUnit,
    lesson: targetLesson,
    cn: formCn.value,
    jp: formJp.value,
    jp_write: formJpWrite.value,
    describe: formDescribe.value,
    part_of_speech: formPart.value,
  }
  if (editing && editing.fileIndex === undefined) {
    ElMessage.error('词条不存在')
    return
  }
  adding.value = true
  try {
    if (editing && editing.fileIndex !== undefined) {
      const parsed = parseWordUpdateBody({ ...fields, fileIndex: editing.fileIndex })
      if (!parsed.ok) {
        ElMessage.error(parsed.message)
        return
      }
      await saveUpdatedWord(parsed.value)
      wordsStore.replaceWord(editing, parsed.value)
      ElMessage.success('已修改')
    } else {
      const parsed = parseWordAppendBody(fields)
      if (!parsed.ok) {
        ElMessage.error(parsed.message)
        return
      }
      await saveNewWord(parsed.value)
      wordsStore.appendWord({
        cn: parsed.value.cn,
        jp: parsed.value.jp,
        jp_write: parsed.value.jp_write,
        describe: parsed.value.describe,
        part_of_speech: parsed.value.part_of_speech,
        scale: '',
        bookId: parsed.value.bookId,
        unit: parsed.value.unit,
        lesson: parsed.value.lesson,
      })
      ElMessage.success('已添加')
    }
    addOpen.value = false
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : editing ? '修改失败' : '添加失败')
  } finally {
    adding.value = false
  }
}

const units = computed(
  () => wordsStore.manifest.books.find((book) => book.code === bookId.value)?.units ?? [],
)
const lessons = computed(() => {
  const unit = units.value.find((item) => item.unit === unitId.value)
  const choices = (unit?.lessons ?? []).map((lesson) => ({
    key: `lesson-${lesson.id}`,
    lesson: lesson.lesson,
    name: lesson.name,
  }))
  for (const page of wordPages(unit)) {
    choices.push({ key: `page-${page.id}`, lesson: page.lesson, name: page.name })
  }
  return choices
})

const cnDraft = ref('')
const cnQuery = ref('')

const partOptions = computed(() => partOfSpeechOptions(wordsStore.allWords))

const listedWords = computed(() =>
  wordsStore.allWords.filter((word) => {
    if (bookId.value !== ALL_BOOKS && word.bookId !== bookId.value) return false
    if (unitId.value !== ALL_UNITS && word.unit !== unitId.value) return false
    if (lessonId.value !== 0 && word.lesson !== lessonId.value) return false
    if (partId.value !== ALL_PARTS && !wordPartOfSpeech(word).includes(partId.value)) return false
    return matchesCnPrefix(word.cn, cnQuery.value)
  }),
)

const scopeKey = computed(
  () => `${bookId.value}:${unitId.value}:${lessonId.value}:${partId.value}:${cnQuery.value}`,
)

function applyCnSearch() {
  cnQuery.value = cnDraft.value.trim()
}

function clearCnSearch() {
  cnDraft.value = ''
  cnQuery.value = ''
}

function onCnSearchEnter(event: KeyboardEvent) {
  if (event.isComposing || event.key === 'Process' || event.keyCode === IME_PROCESS_KEY) return
  applyCnSearch()
}

function onBookChange(nextBookId: string) {
  bookId.value = nextBookId
  if (nextBookId === ALL_BOOKS) {
    unitId.value = ALL_UNITS
    lessonId.value = 0
    return
  }
  const book = wordsStore.manifest.books.find((item) => item.code === nextBookId)
  unitId.value = book?.units[0]?.unit ?? ALL_UNITS
  lessonId.value = 0
}

function onUnitChange(nextUnitId: number) {
  unitId.value = nextUnitId
  lessonId.value = 0
}

function onLessonChange(nextLessonId: number) {
  lessonId.value = nextLessonId
}

function onPartChange(nextPartId: string) {
  partId.value = nextPartId
}

const examMode = ref(false)

function onMobileSearch(query: string) {
  cnDraft.value = query
  cnQuery.value = query
}

function applyMobileFilter(value: {
  bookId: string
  unitId: number
  lessonId: number
  partId: string
  showChinese: boolean
  showJpWrite: boolean
  showJapanese: boolean
  voiceUri: string
}) {
  bookId.value = value.bookId
  unitId.value = value.unitId
  lessonId.value = value.lessonId
  partId.value = value.partId
  showChinese.value = value.showChinese
  showJpWrite.value = value.showJpWrite
  showJapanese.value = value.showJapanese
  selectedVoiceUri.value = value.voiceUri
}

function toggleExam() {
  if (examMode.value) {
    examMode.value = false
    wordsStore.endExam()
    return
  }
  if (listedWords.value.length === 0) return
  examMode.value = true
  wordsStore.startExam(listedWords.value)
}

watch(scopeKey, () => {
  if (!examMode.value) return
  wordsStore.startExam(listedWords.value)
})

onUnmounted(() => {
  if (examMode.value) wordsStore.endExam()
})

const showChinese = ref(true)
const showJpWrite = ref(true)
const showJapanese = ref(true)
const showFurigana = ref(readWriteFurigana())

function toggleFurigana() {
  showFurigana.value = !showFurigana.value
  writeWriteFurigana(showFurigana.value)
}
const voiceOptions = ref<VoiceOption[]>([])
const selectedVoiceUri = ref('')
const hasJapaneseVoice = ref(false)

onMounted(async () => {
  const voices = await loadVoices()
  voiceOptions.value = voices
  const japanese = preferredJapaneseVoice(voices)
  hasJapaneseVoice.value = japanese !== null
  selectedVoiceUri.value = japanese?.voiceURI ?? ''
})
</script>

<template>
  <div class="words-view" :class="{ 'is-narrow': phoneLayout }">
    <template v-if="phoneLayout">
      <div v-if="examMode" class="mobile-exam">
        <button type="button" class="mobile-back" @click="toggleExam">返回词表</button>
        <PracticeSession v-if="listedWords.length > 0" />
        <p v-else class="voice-hint">这一范围没有单词。</p>
      </div>
      <WordMobileBoard
        v-else
        :words="listedWords"
        :lexicon="wordsStore.allWords"
        :scope-key="scopeKey"
        :books="wordsStore.manifest.books"
        :book-id="bookId"
        :unit-id="unitId"
        :lesson-id="lessonId"
        :part-id="partId"
        :part-options="partOptions"
        :show-chinese="showChinese"
        :show-jp-write="showJpWrite"
        :show-japanese="showJapanese"
        :voice-uri="selectedVoiceUri"
        :voice-options="voiceOptions"
        :has-japanese-voice="hasJapaneseVoice"
        :query="cnQuery"
        @apply-filter="applyMobileFilter"
        @search="onMobileSearch"
      />
    </template>
    <template v-else>
    <div class="page-heading">
      <h2>单词本</h2>
      <span class="companion" aria-hidden="true" title="学伴">
        <svg viewBox="0 0 48 48" width="40" height="40">
          <circle cx="24" cy="24" r="22" fill="#e8f3f8" />
          <circle cx="24" cy="22" r="12" fill="#fff" stroke="#165e83" stroke-width="1.5" />
          <circle cx="19.5" cy="20.5" r="1.6" fill="#165e83" />
          <circle cx="28.5" cy="20.5" r="1.6" fill="#165e83" />
          <path d="M19 27c1.6 2.2 8.4 2.2 10 0" fill="none" stroke="#165e83" stroke-width="1.5" stroke-linecap="round" />
          <circle cx="36" cy="14" r="3" fill="#f9a8d4" opacity="0.85" />
        </svg>
      </span>
    </div>
    <p class="page-lead">{{ WORDS_DESCRIPTION }}</p>
    <div class="toolbar">
      <div class="toolbar-primary">
        <div class="filters">
          <el-select
            class="scope-select"
            :model-value="bookId"
            placeholder="册"
            @change="onBookChange"
          >
            <el-option label="全部" :value="ALL_BOOKS" />
            <el-option
              v-for="book in wordsStore.manifest.books"
              :key="book.code"
              :label="book.name"
              :value="book.code"
            />
          </el-select>
          <el-select
            class="scope-select"
            :model-value="unitId"
            placeholder="单元"
            @change="onUnitChange"
          >
            <el-option label="全部" :value="ALL_UNITS" />
            <el-option v-for="unit in units" :key="unit.unit" :label="unit.name" :value="unit.unit" />
          </el-select>
          <el-select
            class="scope-select lesson-select"
            :model-value="lessonId"
            placeholder="课"
            @change="onLessonChange"
          >
            <el-option label="全部" :value="0" />
            <el-option v-for="lesson in lessons" :key="lesson.key" :label="lesson.name" :value="lesson.lesson" />
          </el-select>
          <el-select
            class="scope-select part-select"
            :model-value="partId"
            placeholder="词性"
            @change="onPartChange"
          >
            <el-option label="全部词性" :value="ALL_PARTS" />
            <el-option v-for="part in partOptions" :key="part" :label="part" :value="part" />
          </el-select>
          <el-input
            v-model="cnDraft"
            class="cn-search"
            placeholder="搜索中文释义"
            aria-label="按中文释义搜索"
            @keydown.enter="onCnSearchEnter"
          >
            <template #suffix>
              <button
                v-if="cnDraft"
                type="button"
                class="cn-search-icon"
                aria-label="清空"
                @mousedown.prevent
                @click="clearCnSearch"
              >
                <el-icon :size="14"><CircleClose /></el-icon>
              </button>
              <button type="button" class="cn-search-icon" aria-label="搜索" @click="applyCnSearch">
                <el-icon :size="16"><Search /></el-icon>
              </button>
            </template>
          </el-input>
        </div>
        <div class="primary-actions">
          <el-button v-if="canAddWord" type="primary" @click="openAddDialog">添加单词</el-button>
          <el-button
            type="primary"
            :disabled="!examMode && listedWords.length === 0"
            @click="toggleExam"
          >
            {{ examMode ? '返回词表' : '考试模式' }}
          </el-button>
        </div>
      </div>
      <div v-if="!examMode" class="toolbar-secondary">
        <button
          type="button"
          class="chip-toggle"
          :class="{ 'is-on': showChinese }"
          :aria-pressed="showChinese"
          @click="showChinese = !showChinese"
        >
          中
        </button>
        <button
          type="button"
          class="chip-toggle"
          :class="{ 'is-on': showJpWrite }"
          :aria-pressed="showJpWrite"
          @click="showJpWrite = !showJpWrite"
        >
          日
        </button>
        <button
          type="button"
          class="chip-toggle"
          :class="{ 'is-on': showJapanese }"
          :aria-pressed="showJapanese"
          @click="showJapanese = !showJapanese"
        >
          假名
        </button>
        <button
          type="button"
          class="chip-toggle"
          :class="{ 'is-on': showFurigana }"
          :aria-pressed="showFurigana"
          @click="toggleFurigana"
        >
          {{ showFurigana ? '注音开' : '注音' }}
        </button>
        <div class="voice">
          <span>语音</span>
          <el-select
            v-model="selectedVoiceUri"
            class="voice-select"
            :placeholder="hasJapaneseVoice ? '选择语音' : '自动（日语）'"
            clearable
          >
            <el-option
              v-for="voice in voiceOptions"
              :key="voice.voiceURI"
              :label="`${voice.name} (${voice.lang})`"
              :value="voice.voiceURI"
            />
          </el-select>
        </div>
      </div>
    </div>
    <p v-if="!examMode && !hasJapaneseVoice" class="voice-hint">
      未检测到本机日语语音包，将使用浏览器日语朗读；也可手动选中文语音（发音可能不准确）。
    </p>

    <PracticeSession v-if="examMode && listedWords.length > 0" />
    <p v-else-if="examMode" class="voice-hint">这一范围没有单词。</p>
    <WordListTable
      v-else
      :words="listedWords"
      :scope-key="scopeKey"
      :show-chinese="showChinese"
      :show-jp-write="showJpWrite"
      :show-japanese="showJapanese"
      :show-furigana="showFurigana"
      :voice-uri="selectedVoiceUri"
      :editable="canAddWord"
      @edit="openEditDialog"
    />
    </template>
    <el-dialog
      v-model="addOpen"
      :title="editingWord ? '修改单词' : '添加单词'"
      width="min(480px, 92vw)"
      append-to-body
    >
      <p v-if="dialogLocked">{{ lockedLabel }}</p>
      <div v-else class="add-word-location">
        <el-select :model-value="formBookId" placeholder="册" @change="onFormBookChange">
          <el-option
            v-for="book in wordsStore.manifest.books"
            :key="book.code"
            :label="book.name"
            :value="book.code"
          />
        </el-select>
        <el-select
          :model-value="formUnitId || undefined"
          placeholder="单元"
          :disabled="formBookId === ''"
          @change="onFormUnitChange"
        >
          <el-option v-for="unit in formUnits" :key="unit.unit" :label="unit.name" :value="unit.unit" />
        </el-select>
        <el-select
          :model-value="formLessonId || undefined"
          placeholder="课"
          :disabled="formUnitId === 0"
          @change="onFormLessonChange"
        >
          <el-option
            v-for="lesson in formLessons"
            :key="lesson.key"
            :label="lesson.name"
            :value="lesson.lesson"
          />
        </el-select>
      </div>
      <el-form-item label="中文" :error="showFieldError && formCn.trim() === '' ? '请填写中文' : ''">
        <el-input v-model="formCn" />
      </el-form-item>
      <el-form-item label="假名" :error="showFieldError && formJp.trim() === '' ? '请填写假名' : ''">
        <el-input v-model="formJp" />
      </el-form-item>
      <el-form-item label="手写" :error="showFieldError && formJpWrite.trim() === '' ? '请填写手写' : ''">
        <el-input v-model="formJpWrite" />
      </el-form-item>
      <el-form-item label="说明">
        <el-input v-model="formDescribe" type="textarea" :rows="2" />
      </el-form-item>
      <el-form-item label="词性">
        <el-input v-model="formPart" type="textarea" :rows="2" />
      </el-form-item>
      <template #footer>
        <el-button @click="addOpen = false">取消</el-button>
        <el-button type="primary" :loading="adding" @click="submitAddWord">
          {{ editingWord ? '保存' : '提交' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.page-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 4px;
}

.page-heading h2 {
  margin: 0;
  color: #1f2937;
  font-size: 22px;
  font-weight: 700;
}

.companion {
  display: inline-flex;
  flex: none;
  line-height: 0;
}

.page-lead {
  margin: 0 0 16px;
  color: #4b5563;
  font-size: 14px;
  line-height: 1.6;
}

.toolbar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
  padding: 14px 16px;
  border: 1px solid #e5e7eb;
  border-radius: 14px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgb(31 41 55 / 4%);
}

.toolbar-primary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.filters,
.primary-actions,
.toolbar-secondary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.toolbar-secondary {
  padding-top: 4px;
  border-top: 1px dashed #e5e7eb;
}

.chip-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 36px;
  min-width: 44px;
  padding: 6px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 999px;
  background: #ffffff;
  color: #123f57;
  font: inherit;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease;
}

.chip-toggle:hover {
  background: #e8f3f8;
  border-color: #c8deea;
}

.chip-toggle.is-on {
  background: #e8f3f8;
  border-color: #165e83;
  color: #165e83;
  font-weight: 600;
}

.chip-toggle:focus-visible {
  outline: 2px solid #165e83;
  outline-offset: 2px;
}

.voice {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #123f57;
  font-size: 13px;
}

.scope-select {
  width: 140px;
}

.lesson-select {
  width: 200px;
}

.part-select {
  width: 120px;
}

.cn-search {
  width: 200px;
}

.cn-search :deep(.el-input__suffix-inner) {
  gap: 6px;
}

.add-word-location {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.cn-search-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: #909399;
  cursor: pointer;
}

.cn-search-icon:hover {
  color: #1f2937;
}

.voice-select {
  width: 240px;
}

.voice-hint {
  margin: 0 0 16px;
  color: #6b7280;
  font-size: 13px;
}

.mobile-exam {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mobile-back {
  align-self: flex-start;
  padding: 8px 14px;
  border: 1px solid #f8882c;
  border-radius: 999px;
  background: #fff;
  color: #f8882c;
  font: inherit;
  font-size: 14px;
}

@media (prefers-reduced-motion: reduce) {
  .chip-toggle {
    transition: none;
  }
}
</style>
