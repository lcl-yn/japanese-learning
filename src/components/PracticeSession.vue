<script setup lang="ts">
import { computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PracticeTable from '@/components/PracticeTable.vue'
import { useWordsStore } from '@/stores/words'

const wordsStore = useWordsStore()

/**
 * 确认后清掉全部错题次数，下次抽词不再偏向以前答错的词。
 */
async function confirmClearErrorCounts() {
  try {
    await ElMessageBox.confirm('清除后，以前答错的词不再优先出现。当前这套题保持不变。', '清除错题统计', {
      confirmButtonText: '清除',
      cancelButtonText: '取消',
      type: 'warning',
      closeOnClickModal: false,
    })
  } catch {
    return
  }
  wordsStore.clearErrorCounts()
  ElMessage.success('已清除错题统计')
}

const cardTitle = computed(() => (wordsStore.mode === 'cn2jp' ? '看中文写日语' : '看日语写中文'))

const modeModel = computed({
  get: () => wordsStore.mode,
  set: (value: 'cn2jp' | 'jp2cn') => wordsStore.setMode(value),
})

const accuracy = computed(() => {
  const total = wordsStore.answerTotal
  if (total === 0) return 0
  return Math.round((wordsStore.correctCount / total) * 100)
})
</script>

<template>
  <div class="practice-session">
    <div class="mode-switch">
      <el-radio-group v-model="modeModel">
        <el-radio-button value="cn2jp">看中文写日语</el-radio-button>
        <el-radio-button value="jp2cn">看日语写中文</el-radio-button>
      </el-radio-group>
      <slot />
      <el-button @click="confirmClearErrorCounts">清除错题统计</el-button>
    </div>

    <el-card>
      <template #header>
        <div class="card-header">
          <span>{{ cardTitle }}</span>
          <el-button type="primary" @click="wordsStore.checkAnswers()">提交所有答案</el-button>
        </div>
      </template>

      <PracticeTable />

      <div v-if="wordsStore.answersChecked" class="new-test">
        <el-button type="primary" @click="wordsStore.startTest(16)">开始新测试</el-button>
      </div>
    </el-card>

    <el-card v-if="wordsStore.answersChecked" class="result-card">
      <template #header>
        <div class="result-header">
          <span>测试结果统计</span>
          <span>正确率: {{ accuracy }}%</span>
          <span>正确: {{ wordsStore.correctCount }} / 总数: {{ wordsStore.answerTotal }}</span>
        </div>
      </template>
    </el-card>
  </div>
</template>

<style scoped>
.practice-session {
  color: #1f2937;
}

.mode-switch {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 16px;
  margin-bottom: 20px;
  padding: 12px 14px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: #ffffff;
}

.card-header,
.result-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  color: #1f2937;
  font-weight: 600;
}

.result-header {
  justify-content: flex-start;
  flex-wrap: wrap;
}

.new-test {
  margin-top: 20px;
  text-align: center;
}

.result-card {
  margin-top: 20px;
}

.result-card :deep(.el-card__header) {
  background: #e8f3f8;
  border-bottom-color: #e5e7eb;
}

.result-card :deep(.el-card__body) {
  display: none;
  padding: 0;
}

.practice-session :deep(.el-card__header) {
  border-bottom-color: #e5e7eb;
}
</style>
