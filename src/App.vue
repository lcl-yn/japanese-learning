<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Menu as MenuIcon } from '@element-plus/icons-vue'
import AppSidebar from '@/components/AppSidebar.vue'
import JapaneseSpeaker from '@/components/JapaneseSpeaker.vue'
import { useWordsStore } from '@/stores/words'
import { phoneLayout } from '@/utils/phoneLayout'
import { applyDocumentSeo, resolveDescription, resolvePageTitle, resolveRobots, SITE_NAME, SITE_TAGLINE } from '@/utils/seo'

const HEADER_SCROLL_GAP = 8

const wordsStore = useWordsStore()
const route = useRoute()
const menuOpen = ref(false)
const headerCollapsed = ref(false)
let lastMainScroll = 0
let headerScrollLock = false

const wordsMobile = computed(() => phoneLayout.value && route.meta.section === 'words')

/** 单词本和五十音图整页滚动，顶栏吸在窗口顶部。 */
const windowScroll = computed(
  () => wordsMobile.value || (phoneLayout.value && route.name === 'kana'),
)

watch(
  windowScroll,
  (on) => {
    if (on) document.documentElement.dataset.scroll = 'window'
    else delete document.documentElement.dataset.scroll
  },
  { immediate: true },
)

/**
 * 窄屏往下读时收起顶栏，往上滚或回到顶部再展开。
 * 顶栏高度一变，主区会跟着冒出滚动事件，这段时间先不改状态。
 */
function onMainScroll(event: Event) {
  const el = event.target
  if (!(el instanceof HTMLElement) || headerScrollLock) return
  const top = el.scrollTop
  const narrow = phoneLayout.value
  // 单词本和五十音图的顶栏不跟着滚动收起。高度一变，iOS 会把整页拖走并卡住。
  if (narrow && (route.meta.section === 'words' || route.name === 'kana')) {
    lastMainScroll = top
    if (headerCollapsed.value) headerCollapsed.value = false
    return
  }
  let collapsed = headerCollapsed.value
  if (!narrow || top <= HEADER_SCROLL_GAP) collapsed = false
  else if (top > lastMainScroll + HEADER_SCROLL_GAP) collapsed = true
  else if (top < lastMainScroll - HEADER_SCROLL_GAP) collapsed = false
  lastMainScroll = top
  if (collapsed === headerCollapsed.value) return
  headerCollapsed.value = collapsed
  headerScrollLock = true
  window.setTimeout(() => {
    lastMainScroll = el.scrollTop
    headerScrollLock = false
  }, 250)
}

watch(phoneLayout, (phone) => {
  if (!phone) headerCollapsed.value = false
})

onMounted(() => {
  void wordsStore.loadWords()
})

watch(
  () =>
    [route.params.bookId, route.params.unitId, route.params.lessonId, route.meta.section, wordsStore.loaded] as const,
  () => {
    if (!wordsStore.loaded || route.meta.section === 'words' || route.meta.section === 'unit-page') return
    const bookId = route.params.bookId
    const unitRaw = route.params.unitId
    if (typeof bookId !== 'string' || typeof unitRaw !== 'string') return
    const unitId = Number(unitRaw)
    const lessonRaw = route.params.lessonId
    const lessonId = typeof lessonRaw === 'string' ? Number(lessonRaw) : 0
    if (!Number.isInteger(unitId) || !Number.isInteger(lessonId)) return
    const section = typeof route.meta.section === 'string' ? route.meta.section : ''
    wordsStore.applyRouteScope(bookId, unitId, lessonId, section)
  },
  { immediate: true },
)

const crumbs = computed(() => {
  if (route.name === 'kana') return ['50音图']
  if (route.meta.section === 'words') return ['单词本']
  const bookId = route.params.bookId
  const unitRaw = route.params.unitId
  if (typeof bookId !== 'string' || typeof unitRaw !== 'string') return []
  const book = wordsStore.manifest.books.find((item) => item.code === bookId)
  const section = typeof route.meta.title === 'string' ? route.meta.title : ''
  if (!book || !section) return []
  const unitId = Number(unitRaw)
  if (unitId === 0) return [book.name, section]
  const unit = book.units.find((item) => item.unit === unitId)
  if (!unit) return [book.name, section]
  const pageRaw = route.params.pageId
  if (typeof pageRaw === 'string') {
    const page = unit.pages?.find((item) => item.id === pageRaw)
    return page ? [book.name, unit.name, page.name] : [book.name, unit.name]
  }
  const lessonRaw = route.params.lessonId
  const lesson =
    typeof lessonRaw === 'string' && lessonRaw !== '0'
      ? unit.lessons.find((item) => String(item.lesson) === lessonRaw)
      : undefined
  const wordPage =
    !lesson && typeof lessonRaw === 'string'
      ? unit.pages?.find((item) => String(item.lesson) === lessonRaw)
      : undefined
  const names = [book.name, unit.name]
  if (lesson) names.push(lesson.name)
  else if (wordPage) names.push(wordPage.name)
  names.push(section)
  return names
})

watch(
  () => route.fullPath,
  () => {
    headerCollapsed.value = false
    lastMainScroll = 0
    headerScrollLock = false
  },
)

watch(
  () => [route.fullPath, crumbs.value.join('\0')] as const,
  () => {
    applyDocumentSeo({
      title: resolvePageTitle(crumbs.value, route.meta),
      description: resolveDescription(crumbs.value, route.meta),
      robots: resolveRobots(route.meta),
    })
  },
  { immediate: true },
)
</script>

<template>
  <div class="app-frame">
    <a class="skip" href="#main">跳到主内容</a>
    <header class="app-header" :class="{ 'is-collapsed': headerCollapsed }">
      <button
        type="button"
        class="nav-toggle"
        aria-label="打开菜单"
        :aria-expanded="menuOpen"
        @click="menuOpen = true"
      >
        <el-icon :size="20"><MenuIcon /></el-icon>
      </button>
      <h1 v-show="!wordsMobile">日语学习</h1>
      <div id="words-mobile-tools" class="words-mobile-tools" :hidden="!wordsMobile"></div>
      <div id="outline-anchor" class="outline-anchor"></div>
    </header>

    <div class="app-body">
      <aside class="app-aside" aria-label="目录">
        <p v-if="wordsStore.loading" class="aside-status">目录加载中…</p>
        <AppSidebar v-else-if="wordsStore.loaded" />
      </aside>
      <main id="main" tabindex="-1" @scroll="onMainScroll">
        <p v-if="wordsStore.loading" class="status">词库加载中…</p>
        <p v-else-if="wordsStore.error" class="error">{{ wordsStore.error }}</p>
        <template v-else>
          <nav v-if="crumbs.length" class="crumbs" aria-label="当前位置">
            <ol>
              <li v-for="(crumb, index) in crumbs" :key="`${crumb}-${index}`">
                <span v-if="index > 0" class="crumb-sep" aria-hidden="true">/</span>
                {{ crumb }}
              </li>
            </ol>
          </nav>
          <RouterView />
        </template>
      </main>
    </div>

    <footer class="app-footer">{{ SITE_NAME }} · {{ SITE_TAGLINE }}</footer>

    <el-drawer v-model="menuOpen" direction="ltr" size="280px" title="目录" class="nav-drawer">
      <AppSidebar v-if="wordsStore.loaded" @select="menuOpen = false" />
    </el-drawer>

    <JapaneseSpeaker />
  </div>
</template>

<style scoped>
.app-frame {
  --skin-primary: #165e83;
  --skin-primary-soft: #e8f3f8;
  --skin-primary-text: #ffffff;
  --skin-secondary-text: #123f57;
  --skin-page-bg: #f7f8fa;
  --skin-page-bg-alt: #fbfcff;
  --skin-body: #1f2937;
  --skin-muted: #4b5563;
  --skin-card: #ffffff;
  --skin-border: #e5e7eb;
  --skin-pink: #f9a8d4;
  --skin-radius: 12px;
  --skin-radius-sm: 10px;
  --skin-radius-xs: 8px;
  --el-color-primary: #165e83;
  --el-color-primary-light-3: #4a87a4;
  --el-color-primary-light-5: #7aabc2;
  --el-color-primary-light-7: #a9cddc;
  --el-color-primary-light-8: #c8deea;
  --el-color-primary-light-9: #e8f3f8;
  --el-color-primary-dark-2: #124a68;
  --el-border-radius-base: 12px;
  --el-border-radius-small: 10px;
  --el-border-color: #e5e7eb;
  --el-text-color-primary: #1f2937;
  --el-text-color-regular: #2a2a35;
  --el-bg-color: #ffffff;
  --el-fill-color-blank: #ffffff;
  --el-font-family: 'Noto Sans JP', 'Segoe UI', 'PingFang SC', 'Hiragino Sans', 'Microsoft YaHei',
    ui-sans-serif, sans-serif;
  height: 100%;
  display: flex;
  flex-direction: column;
  color: var(--skin-body);
  background-color: var(--skin-page-bg);
  background-image:
    linear-gradient(rgba(22, 94, 131, 0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(22, 94, 131, 0.035) 1px, transparent 1px);
  background-size: 28px 28px;
  font-family: var(--el-font-family);
}

.skip {
  position: absolute;
  left: 12px;
  top: -48px;
  z-index: 50;
  padding: 8px 12px;
  background: var(--skin-card);
  color: var(--skin-body);
  border: 1px solid var(--skin-primary);
  border-radius: var(--skin-radius-xs);
}

.skip:focus {
  top: 8px;
}

.app-header,
.app-footer {
  flex: none;
  display: flex;
  align-items: center;
  height: 56px;
  padding: 0 20px;
  background: rgba(251, 252, 255, 0.92);
  border-bottom: 1px solid var(--skin-border);
  backdrop-filter: blur(6px);
}

.app-header {
  overflow: hidden;
  transition: height 0.2s ease;
}

.app-footer {
  height: auto;
  min-height: 44px;
  border-bottom: none;
  border-top: 1px solid var(--skin-border);
  color: var(--skin-muted);
  font-size: 13px;
  line-height: 1.5;
}

.app-header h1 {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--skin-body);
}

.words-mobile-tools {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
}

.words-mobile-tools[hidden] {
  display: none;
}

.outline-anchor {
  flex: none;
  display: flex;
  align-items: center;
  margin-left: 8px;
}

.nav-toggle {
  display: none;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin-right: 4px;
  padding: 0;
  border: none;
  border-radius: var(--skin-radius-xs);
  background: transparent;
  color: var(--skin-body);
  cursor: pointer;
}

.nav-toggle:hover {
  background: var(--skin-primary-soft);
}

.nav-toggle:focus-visible {
  outline: 2px solid var(--skin-primary);
  outline-offset: 2px;
}

.app-body {
  flex: 1;
  display: flex;
  min-height: 0;
}

.app-aside {
  flex: none;
  width: 248px;
  overflow: auto;
  background: rgba(255, 255, 255, 0.92);
  border-right: 1px solid var(--skin-border);
}

.aside-status {
  margin: 16px;
  color: var(--skin-muted);
  font-size: 14px;
}

main {
  position: relative;
  flex: 1;
  overflow: auto;
  padding: 20px 28px 120px;
  outline: none;
}

main::before {
  content: 'あ';
  position: absolute;
  right: 4%;
  top: 12%;
  z-index: 0;
  pointer-events: none;
  font-size: clamp(120px, 22vw, 220px);
  font-weight: 700;
  line-height: 1;
  color: var(--skin-primary);
  opacity: 0.06;
}

main > * {
  position: relative;
  z-index: 1;
}

.crumbs ol {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 0 0 12px;
  padding: 0;
  list-style: none;
  color: var(--skin-muted);
  font-size: 13px;
  line-height: 1.5;
}

.crumbs li {
  display: flex;
  gap: 8px;
}

.status {
  margin: 0;
  color: var(--skin-muted);
}

.error {
  margin: 0;
  color: var(--skin-primary);
}

html:not([data-layout='phone']) .app-frame :deep(.el-button) {
  --el-border-radius-base: 12px;
  min-height: 44px;
}

html:not([data-layout='phone']) .app-frame :deep(.el-button--default) {
  --el-button-text-color: #123f57;
  --el-button-border-color: #e5e7eb;
  --el-button-bg-color: #ffffff;
  --el-button-hover-text-color: #165e83;
  --el-button-hover-bg-color: #e8f3f8;
  --el-button-hover-border-color: #c8deea;
}

html:not([data-layout='phone']) .app-frame :deep(.el-card) {
  --el-card-border-color: #e5e7eb;
  --el-card-bg-color: #ffffff;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgb(31 41 55 / 4%);
}

html:not([data-layout='phone']) .app-frame :deep(.el-table) {
  --el-table-header-bg-color: #e8f3f8;
  --el-table-header-text-color: #1f2937;
  --el-table-border-color: #e5e7eb;
  --el-table-row-hover-bg-color: #f7fafc;
  --el-table-text-color: #1f2937;
  border-radius: 12px;
  overflow: hidden;
}

html:not([data-layout='phone']) .app-frame :deep(.el-input__wrapper),
html:not([data-layout='phone']) .app-frame :deep(.el-select__wrapper) {
  border-radius: 12px;
  min-height: 44px;
}

html:not([data-layout='phone']) .app-frame :deep(.el-radio-button__inner) {
  color: #123f57;
}

html:not([data-layout='phone']) .app-frame :deep(.el-radio-button:first-child .el-radio-button__inner) {
  border-radius: 12px 0 0 12px;
}

html:not([data-layout='phone']) .app-frame :deep(.el-radio-button:last-child .el-radio-button__inner) {
  border-radius: 0 12px 12px 0;
}

html[data-layout='phone'] .nav-toggle {
  display: inline-flex;
}

html[data-layout='phone'] .app-aside {
  display: none;
}

html[data-layout='phone'] .app-header.is-collapsed {
  height: 0;
  border-bottom-width: 0;
}

html[data-layout='phone'] .app-footer {
  display: none;
}

html[data-layout='phone'] main {
  --main-pad-top: 16px;
  min-height: 0;
  padding: var(--main-pad-top) 16px 72px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

html[data-layout='phone'] main::before {
  display: none;
}

html[data-layout='phone'] main:has(.kana-view.is-narrow) {
  padding-top: 0;
  padding-left: 0;
  padding-right: 0;
}

html[data-layout='phone'] main:has(.words-view.is-narrow) .crumbs,
html[data-layout='phone'] main:has(.kana-view.is-narrow) .crumbs {
  display: none;
}

html[data-layout='phone'] .app-frame:has(.words-view.is-narrow),
html[data-layout='phone'] .app-frame:has(.kana-view.is-narrow) {
  background-color: #f7f8fa;
  background-image:
    linear-gradient(rgba(22, 94, 131, 0.03) 1px, transparent 1px),
    linear-gradient(90deg, rgba(22, 94, 131, 0.03) 1px, transparent 1px);
  background-size: 24px 24px;
}

@media (prefers-reduced-motion: reduce) {
  .app-header {
    transition: none;
  }
}

</style>

<style>
html,
body,
#app {
  height: 100%;
  margin: 0;
}

html[data-layout='phone'],
html[data-layout='phone'] body,
html[data-layout='phone'] #app {
  height: 100dvh;
  overflow: hidden;
  overscroll-behavior: none;
}

html[data-layout='phone'][data-speaker='open'] main {
  padding-bottom: 124px;
}

html[data-layout='phone'][data-scroll='window'],
html[data-layout='phone'][data-scroll='window'] body,
html[data-layout='phone'][data-scroll='window'] #app {
  height: auto;
  min-height: 100%;
  overflow: visible;
}

html[data-layout='phone'][data-scroll='window'] .app-frame {
  height: auto;
  min-height: 100dvh;
  --app-header-height: 56px;
}

html[data-layout='phone'][data-scroll='window'] .app-header {
  position: sticky;
  top: 0;
  z-index: 40;
}

html[data-layout='phone'][data-scroll='window'] main {
  overflow: visible;
}

.nav-drawer.el-drawer {
  background: #ffffff;
}

.nav-drawer .el-drawer__header {
  margin-bottom: 0;
  color: #1f2937;
}

.nav-drawer .el-drawer__close-btn {
  color: #1f2937;
}

.nav-drawer .el-drawer__body {
  padding: 0;
}
</style>
