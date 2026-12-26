<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useWordsStore } from '@/stores/words'
import { findUnitPage, isWordPage } from '@/utils/unitPages'
import { isExercisePage } from '@/utils/unitExercise'
import LessonDocumentView from '@/views/LessonDocumentView.vue'
import UnitExerciseView from '@/views/UnitExerciseView.vue'
import UnitWordsView from '@/views/UnitWordsView.vue'

const route = useRoute()
const wordsStore = useWordsStore()

const currentPage = computed(() => {
  const bookId = route.params.bookId
  const unitRaw = route.params.unitId
  const pageId = route.params.pageId
  if (typeof bookId !== 'string' || typeof unitRaw !== 'string' || typeof pageId !== 'string') return null
  const unit = wordsStore.manifest.books
    .find((book) => book.code === bookId)
    ?.units.find((item) => item.unit === Number(unitRaw))
  return findUnitPage(unit, pageId)
})

const wordPage = computed(() => {
  const page = currentPage.value
  return page && isWordPage(page) ? page : null
})

const exercisePage = computed(() => {
  const page = currentPage.value
  return page && isExercisePage(page) ? page : null
})
</script>

<template>
  <p v-if="!wordsStore.loaded" class="status">加载中…</p>
  <UnitWordsView v-else-if="wordPage" :lesson="wordPage.lesson" :title="wordPage.name" />
  <UnitExerciseView v-else-if="exercisePage" :title="exercisePage.name" />
  <LessonDocumentView v-else section="reading" />
</template>

<style scoped>
.status {
  margin: 0;
  color: #57534e;
  font-size: 14px;
  line-height: 1.6;
}
</style>
