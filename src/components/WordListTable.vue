<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ZoomIn } from '@element-plus/icons-vue'
import { useWordsStore } from '@/stores/words'
import type { Word } from '@/types/word'
import { isColumnCellVisible } from '@/utils/columnCellVisible'
import { speakJapanese } from '@/utils/speech'
import { cnPartOfSpeech, visibleDescribe } from '@/utils/wordDisplay'
import { kanjiReadings } from '@/data/kanjiReadings'
import { alignRuby } from '@/utils/rubyAlign'
import { hasExtraWordForms, wordFormLines, type WordFormLine } from '@/utils/wordForms'

const props = withDefaults(
  defineProps<{
    showChinese: boolean
    showJpWrite: boolean
    showJapanese: boolean
    /** 为 true 时，主词书写上方显示对照假名。 */
    showFurigana?: boolean
    voiceUri?: string
    /** 传入时用这批词，不再跟练习当前课走。 */
    words?: Word[]
    scopeKey?: string
    /** 开发时在最右侧放出修改。 */
    editable?: boolean
    /** 为 false 时不显示中文、书写、假名的行内隐藏，并直接列出原文。 */
    rowHide?: boolean
  }>(),
  { voiceUri: '', scopeKey: '', editable: false, rowHide: true, showFurigana: false },
)

const emit = defineEmits<{
  edit: [word: Word]
}>()

const pageSizeOptions = [10, 20, 30, 40, 50]

const wordsStore = useWordsStore()
const currentPage = ref(1)
const pageSize = ref(10)
const hiddenKey = ref<string[]>([])
const hiddenWriteKey = ref<string[]>([])
const hiddenCnKey = ref<string[]>([])
const revealedKey = ref<string[]>([])
const revealedWriteKey = ref<string[]>([])
const revealedCnKey = ref<string[]>([])

const sourceWords = computed(() => props.words ?? wordsStore.filteredWords)

const listScope = computed(() =>
  props.words
    ? props.scopeKey
    : `${wordsStore.currentBookId}:${wordsStore.currentUnitId}:${wordsStore.currentLessonId}`,
)

const paginatedWords = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  return sourceWords.value
    .map((word, order) => ({ word, order }))
    .slice(start, start + pageSize.value)
})

watch(listScope, () => {
  currentPage.value = 1
})

watch(pageSize, () => {
  const totalPages = Math.max(1, Math.ceil(sourceWords.value.length / pageSize.value))
  if (currentPage.value > totalPages) currentPage.value = 1
})

function rowKey(order: number) {
  return `${listScope.value}:${order}`
}

function inHiddenKey(order: number) {
  return hiddenKey.value.includes(rowKey(order))
}

function inHiddenWriteKey(order: number) {
  return hiddenWriteKey.value.includes(rowKey(order))
}

function inHiddenCnKey(order: number) {
  return hiddenCnKey.value.includes(rowKey(order))
}

function inRevealedKey(order: number) {
  return revealedKey.value.includes(rowKey(order))
}

function inRevealedWriteKey(order: number) {
  return revealedWriteKey.value.includes(rowKey(order))
}

function inRevealedCnKey(order: number) {
  return revealedCnKey.value.includes(rowKey(order))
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

function isCnCellVisible(order: number) {
  return isColumnCellVisible(
    props.showChinese,
    props.rowHide,
    inHiddenCnKey(order),
    inRevealedCnKey(order),
  )
}

function toggleHide(order: number) {
  const key = rowKey(order)
  if (props.showJapanese) {
    if (inHiddenKey(order)) {
      hiddenKey.value = hiddenKey.value.filter((item) => item !== key)
      return
    }
    hiddenKey.value = [...hiddenKey.value, key]
    return
  }
  if (inRevealedKey(order)) {
    revealedKey.value = revealedKey.value.filter((item) => item !== key)
    return
  }
  revealedKey.value = [...revealedKey.value, key]
}

function toggleWriteHide(order: number) {
  const key = rowKey(order)
  if (props.showJpWrite) {
    if (inHiddenWriteKey(order)) {
      hiddenWriteKey.value = hiddenWriteKey.value.filter((item) => item !== key)
      return
    }
    hiddenWriteKey.value = [...hiddenWriteKey.value, key]
    return
  }
  if (inRevealedWriteKey(order)) {
    revealedWriteKey.value = revealedWriteKey.value.filter((item) => item !== key)
    return
  }
  revealedWriteKey.value = [...revealedWriteKey.value, key]
}

function toggleCnHide(order: number) {
  const key = rowKey(order)
  if (props.showChinese) {
    if (inHiddenCnKey(order)) {
      hiddenCnKey.value = hiddenCnKey.value.filter((item) => item !== key)
      return
    }
    hiddenCnKey.value = [...hiddenCnKey.value, key]
    return
  }
  if (inRevealedCnKey(order)) {
    revealedCnKey.value = revealedCnKey.value.filter((item) => item !== key)
    return
  }
  revealedCnKey.value = [...revealedCnKey.value, key]
}

/** 朗读这一条的日文书写。 */
function onSpeak(word: Word) {
  speakJapanese(word.jp_write.trim(), props.voiceUri)
}

function canZoomWrite(word: Word, order: number) {
  return word.jp_write.trim() !== '' && isWriteCellVisible(order)
}

const zoomedWrite = ref('')

const zoomOpen = computed({
  get: () => zoomedWrite.value !== '',
  set: (open: boolean) => {
    if (!open) zoomedWrite.value = ''
  },
})

/** 放大这一条日文书写，方便看清写法。 */
function openWriteZoom(text: string) {
  zoomedWrite.value = text
}

function describeOf(word: Word) {
  return visibleDescribe(word.describe)
}

function speechOf(word: Word) {
  return cnPartOfSpeech(word.part_of_speech)
}

/** 主词书写上的注音。假名不可见时不调用。 */
function rubyOf(line: WordFormLine) {
  return alignRuby(line.jp_write, line.jp, kanjiReadings)
}
</script>

<template>
  <div class="word-list">
    <el-table :data="paginatedWords" border style="width: 100%">
      <el-table-column label="中文释义" min-width="180" align="center">
        <template #default="{ row }">
          <div v-if="rowHide || showChinese" class="cn-row-cell">
            <div class="cn-cell" :class="{ 'hidden-text': !isCnCellVisible(row.order) }">
              <template v-if="!isCnCellVisible(row.order)">***隐藏***</template>
              <template v-else>
                <div>
                  <span>{{ row.word.cn }}</span>
                  <span v-if="speechOf(row.word)" class="cn-speech"> [{{ speechOf(row.word) }}]</span>
                </div>
                <div v-if="describeOf(row.word)" class="cn-describe">{{ describeOf(row.word) }}</div>
              </template>
            </div>
            <div v-if="rowHide" class="jp-actions">
              <el-button size="small" @click="toggleCnHide(row.order)">
                {{ isCnCellVisible(row.order) ? '隐藏' : '显示' }}
              </el-button>
            </div>
          </div>
          <span v-else class="hidden-text">***隐藏***</span>
        </template>
      </el-table-column>

      <el-table-column label="日文书写" min-width="180" align="center">
        <template #default="{ row }">
          <div v-if="rowHide || showJpWrite" class="jp-write-cell">
            <span class="jp-write" :class="{ 'hidden-text': !isWriteCellVisible(row.order) }">
              <template v-if="!isWriteCellVisible(row.order)">***隐藏***</template>
              <template v-else>
                <div v-for="(line, index) in wordFormLines(row.word)" :key="`w-${index}`" class="form-line">
                  <template v-if="index === 0 && showFurigana && isJpCellVisible(row.order)">
                    <template v-for="(span, spanIndex) in rubyOf(line)" :key="`r-${spanIndex}`">
                      <ruby v-if="span.reading">{{ span.base }}<rt>{{ span.reading }}</rt></ruby>
                      <span v-else>{{ span.base }}</span>
                    </template>
                  </template>
                  <span v-else>{{ line.jp_write }}</span>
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

      <el-table-column label="读音（假名）" min-width="240" align="center">
        <template #default="{ row }">
          <div v-if="rowHide || showJapanese" class="jp-cell">
            <span class="jp-text" :class="{ 'hidden-text': !isJpCellVisible(row.order) }">
              <template v-if="!isJpCellVisible(row.order)">***隐藏***</template>
              <template v-else>
                <div
                  v-for="(line, index) in wordFormLines(row.word)"
                  :key="`j-${index}`"
                  class="form-line is-kana"
                >
                  <span>{{ line.jp }}</span>
                  <span
                    v-if="hasExtraWordForms(row.word) && line.part_of_speech.trim()"
                    class="cn-speech"
                  >
                    [{{ line.part_of_speech.trim() }}]
                  </span>
                  <span v-if="index === 0 && row.word.scale" class="scale">{{ row.word.scale }}</span>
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

      <el-table-column v-if="editable" label="操作" width="90" align="center" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="emit('edit', row.word)">修改</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pager">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="pageSizeOptions"
        :total="sourceWords.length"
        layout="total, sizes, prev, pager, next, jumper"
        prev-text="上一页"
        next-text="下一页"
      />
    </div>

    <el-dialog
      v-model="zoomOpen"
      title="日文书写"
      width="min(640px, 92vw)"
      append-to-body
      class="jp-write-zoom-dialog"
    >
      <p class="jp-write-zoom">{{ zoomedWrite }}</p>
      <template #footer>
        <el-button @click="zoomOpen = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.hidden-text {
  color: #ccc;
}

.cn-row-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.cn-cell {
  flex: 1;
  line-height: 1.4;
  text-align: left;
  font-weight: bold;
}

.cn-speech {
  color: #909399;
  font-size: 12px;
}

.cn-describe {
  margin-top: 4px;
  color: #909399;
  font-size: 13px;
  text-align: left;
  white-space: pre-line;
}

.jp-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.jp-write-cell {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.jp-write {
  flex: 1;
  text-align: left;
  font-weight: bold;
}

.jp-write-zoom {
  margin: 8px 0 0;
  color: #222;
  text-align: center;
  font-weight: 500;
  line-height: 1.35;
  font-size: clamp(72px, 24vw, 128px);
  overflow-wrap: anywhere;
}

.jp-text {
  flex: 1;
  padding-right: 10px;
  text-align: left;
  font-weight: bold;
}

.form-line {
  line-height: 1.45;
}

.form-line.is-kana {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  column-gap: 12px;
}

.scale {
  color: #f8882c;
  letter-spacing: 0.08em;
  font-weight: 500;
}

.form-line ruby {
  ruby-position: over;
  font-weight: 700;
}

.form-line rt {
  font-size: 0.62em;
  font-weight: 500;
  line-height: 1;
  color: #909399;
}

.form-line:has(ruby) {
  line-height: 2;
}

.jp-actions {
  display: flex;
  gap: 10px;
}

.pager {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}

.pager :deep(.btn-prev),
.pager :deep(.btn-next) {
  width: auto;
  padding: 0 12px;
}
</style>
