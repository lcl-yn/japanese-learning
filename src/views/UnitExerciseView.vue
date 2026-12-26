<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { loadUnitExercise } from '@/services/exerciseLoader'
import type { UnitExerciseDocument, UnitExerciseItem } from '@/types/exercise'

const props = defineProps<{
  title: string
}>()

const route = useRoute()
const loading = ref(false)
const error = ref('')
const document = ref<UnitExerciseDocument | null>(null)
const revealed = ref<string[]>([])
let loadRequest = 0

const bookId = computed(() => (typeof route.params.bookId === 'string' ? route.params.bookId : ''))
const unit = computed(() => Number(route.params.unitId))
const pageId = computed(() => (typeof route.params.pageId === 'string' ? route.params.pageId : ''))
const allIds = computed(() => document.value?.sections.flatMap((section) => section.items.map((item) => item.id)) ?? [])
const allOpen = computed(() => allIds.value.length > 0 && allIds.value.every((id) => revealed.value.includes(id)))

watch(
  [bookId, unit, pageId],
  () => {
    void load()
  },
  { immediate: true },
)

async function load() {
  const request = ++loadRequest
  loading.value = true
  error.value = ''
  revealed.value = []
  try {
    const next = await loadUnitExercise(bookId.value, unit.value, pageId.value)
    if (request !== loadRequest) return
    document.value = next
  } catch (cause) {
    if (request !== loadRequest) return
    document.value = null
    error.value = cause instanceof Error ? cause.message : '练习加载失败'
  } finally {
    if (request === loadRequest) loading.value = false
  }
}

function isOpen(item: UnitExerciseItem): boolean {
  return item.example === true || revealed.value.includes(item.id)
}

function toggle(item: UnitExerciseItem) {
  if (item.example) return
  if (revealed.value.includes(item.id)) {
    revealed.value = revealed.value.filter((id) => id !== item.id)
    return
  }
  revealed.value = [...revealed.value, item.id]
}

function toggleAll() {
  revealed.value = allOpen.value ? [] : [...allIds.value]
}
</script>

<template>
  <section class="unit-exercise" :aria-busy="loading">
    <div class="exercise-bar">
      <div>
        <h2>{{ document?.title || title }}</h2>
        <p class="page-lead">先自己做。做完一题，点「查看答案」核对该题。</p>
      </div>
      <button v-if="document" type="button" class="all-toggle" @click="toggleAll">
        {{ allOpen ? '隐藏全部答案' : '显示全部答案' }}
      </button>
    </div>

    <p v-if="loading" class="status">练习加载中…</p>
    <p v-else-if="error" class="error">{{ error }}</p>
    <p v-else-if="!document" class="status">这一页还没有练习。</p>

    <article v-for="section in document?.sections ?? []" :key="section.id" class="exercise-section">
      <h3>{{ section.title }}</h3>
      <p class="instruction">{{ section.instruction }}</p>

      <div v-for="item in section.items" :key="item.id" class="exercise-item" :class="{ example: item.example }">
        <p class="prompt">
          <span class="label">{{ item.label }}</span>
          {{ item.prompt }}
        </p>
        <p v-if="item.bank" class="bank">{{ item.bank }}</p>
        <ul v-if="item.choices" class="choices">
          <li v-for="choice in item.choices" :key="choice">{{ choice }}</li>
        </ul>
        <img v-if="item.image" class="figure" :src="item.image" :alt="`${item.label}插图`" />

        <div v-if="item.example" class="answer open">
          <span class="answer-label">答案</span>
          <span>{{ item.answer }}</span>
        </div>
        <div v-else class="answer-row">
          <button type="button" class="reveal" @click="toggle(item)">
            {{ isOpen(item) ? '隐藏答案' : '查看答案' }}
          </button>
          <p v-if="isOpen(item)" class="answer open">
            <span class="answer-label">答案</span>
            <span>{{ item.answer }}</span>
          </p>
        </div>
      </div>
    </article>
  </section>
</template>

<style scoped>
.unit-exercise {
  width: 100%;
}

.exercise-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px 20px;
  margin-bottom: 20px;
}

h2 {
  margin: 0 0 6px;
  font-size: 22px;
  line-height: 1.4;
}

.page-lead,
.status,
.instruction {
  margin: 0;
  color: #57534e;
  font-size: 14px;
  line-height: 1.6;
}

.error {
  margin: 0;
  color: #9f3d2f;
}

.all-toggle,
.reveal {
  border: 1px solid #d6d3d1;
  border-radius: 999px;
  background: #fff;
  color: #44403c;
  cursor: pointer;
  font: inherit;
}

.all-toggle {
  padding: 6px 14px;
}

.exercise-section {
  margin-bottom: 28px;
}

h3 {
  margin: 0 0 6px;
  font-size: 18px;
  line-height: 1.4;
}

.instruction {
  margin-bottom: 12px;
}

.exercise-item {
  margin-bottom: 12px;
  padding: 14px 16px;
  background: #fbf8f3;
  border: 1px solid #e4ddd2;
  border-radius: 12px;
}

.exercise-item.example {
  background: #f4f7f8;
}

.prompt {
  margin: 0;
  font-size: 16px;
  line-height: 1.7;
}

.label {
  margin-right: 6px;
  color: #1a90b9;
  font-weight: 700;
}

.bank,
.choices {
  margin: 8px 0 0;
  color: #44403c;
  font-size: 15px;
  line-height: 1.6;
}

.choices {
  padding-left: 1.2em;
}

.figure {
  display: block;
  width: min(100%, 640px);
  margin-top: 10px;
  border-radius: 8px;
}

.answer-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
  margin-top: 10px;
}

.reveal {
  padding: 4px 12px;
  font-size: 13px;
}

.answer {
  margin: 10px 0 0;
  color: #1c1917;
  font-size: 15px;
  line-height: 1.6;
}

.answer-row .answer {
  margin: 0;
}

.answer-label {
  margin-right: 8px;
  color: #c2410c;
  font-weight: 700;
}
</style>
