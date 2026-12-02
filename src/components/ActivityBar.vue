<template>
  <div class="activity-bar" role="navigation" aria-label="App panels">
    <div class="activity-icons">
      <button
        v-for="item in items"
        :key="item.id"
        :ref="el => setIconRef(item.id, el)"
        class="activity-icon control-borderless"
        :class="{ active: activeId === item.id && drawerOpen }"
        :title="item.label"
        :aria-label="item.label"
        :aria-expanded="item.id === activeId && drawerOpen ? 'true' : 'false'"
        @click="onClick(item.id)"
      >
        <component :is="item.icon" />
      </button>
    </div>
    <Transition name="format-fade">
      <div class="activity-divider" v-if="viewMode === 'editor'"></div>
    </Transition>
    <TransitionGroup name="format-slide" tag="div" class="activity-format" v-if="viewMode === 'editor'">
      <ActionButton
        key="bold"
        class="activity-icon format-btn"
        :class="{ active: formats?.bold }"
        :disabled="!cursorActive"
        title="Bold (Cmd+B)"
        aria-label="Bold"
        :aria-pressed="formats?.bold ? 'true' : 'false'"
        tabindex="-1"
        @mousedown.prevent
        @click="$emit('toggleFormat', 'bold')"
      >
        <b>B</b>
      </ActionButton>
      <ActionButton
        key="italic"
        class="activity-icon format-btn"
        :class="{ active: formats?.italic }"
        :disabled="!cursorActive"
        title="Italic (Cmd+I)"
        aria-label="Italic"
        :aria-pressed="formats?.italic ? 'true' : 'false'"
        tabindex="-1"
        @mousedown.prevent
        @click="$emit('toggleFormat', 'italic')"
      >
        <i>I</i>
      </ActionButton>
      <ActionButton
        key="underline"
        class="activity-icon format-btn"
        :class="{ active: formats?.underline }"
        :disabled="!cursorActive"
        title="Underline (Cmd+U)"
        aria-label="Underline"
        :aria-pressed="formats?.underline ? 'true' : 'false'"
        tabindex="-1"
        @mousedown.prevent
        @click="$emit('toggleFormat', 'underline')"
      >
        <u>U</u>
      </ActionButton>
    </TransitionGroup>
  </div>
</template>

<script setup>
import { computed, h, Transition, TransitionGroup } from 'vue'
import ActionButton from './ActionButton.vue'
import { isDrawerModeAllowedIn } from '../constants/drawerVisibility.js'

const props = defineProps({
  activeId: { type: String, default: '' },
  drawerOpen: { type: Boolean, default: false },
  viewMode: { type: String, default: 'editor' },
  formats: { type: Object, default: () => ({}) },
  // Whether the caret is in the editor (SPEC.md revision 9, S-126). A format
  // command with no caret has nothing to apply to, so the three buttons are
  // disabled rather than silently inert. Defaults true so a bare mount in a
  // test is not disabled by omission.
  cursorActive: { type: Boolean, default: true },
})

const emit = defineEmits(['select', 'toggleFormat'])

const BookIcon = () => h('svg', {
  width: 24,
  height: 24,
  viewBox: '0 0 256 256',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 1.5,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
}, [
        h('path', {
          fill: 'currentColor',
          d: 'M232 48h-72a40 40 0 0 0-32 16a40 40 0 0 0-32-16H24a8 8 0 0 0-8 8v144a8 8 0 0 0 8 8h72a24 24 0 0 1 24 24a8 8 0 0 0 16 0a24 24 0 0 1 24-24h72a8 8 0 0 0 8-8V56a8 8 0 0 0-8-8M96 192H32V64h64a24 24 0 0 1 24 24v112a39.8 39.8 0 0 0-24-8m128 0h-64a39.8 39.8 0 0 0-24 8V88a24 24 0 0 1 24-24h64ZM160 88h40a8 8 0 0 1 0 16h-40a8 8 0 0 1 0-16m48 40a8 8 0 0 1-8 8h-40a8 8 0 0 1 0-16h40a8 8 0 0 1 8 8m0 32a8 8 0 0 1-8 8h-40a8 8 0 0 1 0-16h40a8 8 0 0 1 8 8'
        })
])

const CogIcon = () => h('svg', {
  width: 24,
  height: 24,
  viewBox: '0 0 256 256',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 1.5,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
}, [
    h('path', {
      fill: 'currentColor',
      d: 'M200 156c0 6.5-7.33 12-16 12s-16-5.5-16-12s7.33-12 16-12s16 5.5 16 12m32-100v144a16 16 0 0 1-16 16H40a16 16 0 0 1-16-16V56a16 16 0 0 1 16-16h176a16 16 0 0 1 16 16m-88.63 116.88l-44-104a8 8 0 0 0-14.74 0l-44 104a8 8 0 0 0 14.74 6.24L66.84 152h50.32l11.47 27.12a8 8 0 0 0 14.74-6.24M216 124c0-15.44-14.36-28-32-28a34.86 34.86 0 0 0-20.78 6.68a8 8 0 0 0 9.56 12.83A18.84 18.84 0 0 1 184 112c8.56 0 15.8 5.36 16 11.76v8a35.24 35.24 0 0 0-16-3.76c-17.64 0-32 12.56-32 28s14.36 28 32 28a35.1 35.1 0 0 0 16.93-4.26A8 8 0 0 0 216 176ZM73.61 136h36.78L92 92.53Z'
    })
])

const ListIcon = () => h('svg', {
  width: 24,
  height: 24,
  viewBox: '0 0 256 256',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 1.5,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
}, [

        h('path', {
          fill: 'currentColor',
          d: 'M128 80a48 48 0 1 0 48 48a48.05 48.05 0 0 0-48-48m0 80a32 32 0 1 1 32-32a32 32 0 0 1-32 32m109.94-52.79a8 8 0 0 0-3.89-5.4l-29.83-17l-.12-33.62a8 8 0 0 0-2.83-6.08a111.9 111.9 0 0 0-36.72-20.67a8 8 0 0 0-6.46.59L128 41.85L97.88 25a8 8 0 0 0-6.47-.6a112.1 112.1 0 0 0-36.68 20.75a8 8 0 0 0-2.83 6.07l-.15 33.65l-29.83 17a8 8 0 0 0-3.89 5.4a106.5 106.5 0 0 0 0 41.56a8 8 0 0 0 3.89 5.4l29.83 17l.12 33.62a8 8 0 0 0 2.83 6.08a111.9 111.9 0 0 0 36.72 20.67a8 8 0 0 0 6.46-.59L128 214.15L158.12 231a7.9 7.9 0 0 0 3.9 1a8.1 8.1 0 0 0 2.57-.42a112.1 112.1 0 0 0 36.68-20.73a8 8 0 0 0 2.83-6.07l.15-33.65l29.83-17a8 8 0 0 0 3.89-5.4a106.5 106.5 0 0 0-.03-41.52m-15 34.91l-28.57 16.25a8 8 0 0 0-3 3c-.58 1-1.19 2.06-1.81 3.06a7.94 7.94 0 0 0-1.22 4.21l-.15 32.25a95.9 95.9 0 0 1-25.37 14.3L134 199.13a8 8 0 0 0-3.91-1h-3.83a8.1 8.1 0 0 0-4.1 1l-28.84 16.1A96 96 0 0 1 67.88 201l-.11-32.2a8 8 0 0 0-1.22-4.22c-.62-1-1.23-2-1.8-3.06a8.1 8.1 0 0 0-3-3.06l-28.6-16.29a90.5 90.5 0 0 1 0-28.26l28.52-16.28a8 8 0 0 0 3-3c.58-1 1.19-2.06 1.81-3.06a7.94 7.94 0 0 0 1.22-4.21l.15-32.25a95.9 95.9 0 0 1 25.37-14.3L122 56.87a8 8 0 0 0 4.1 1h3.64a8.1 8.1 0 0 0 4.1-1l28.84-16.1A96 96 0 0 1 188.12 55l.11 32.2a8 8 0 0 0 1.22 4.22c.62 1 1.23 2 1.8 3.06a8.1 8.1 0 0 0 3 3.06l28.6 16.29a90.5 90.5 0 0 1 .05 28.29Z'
        })
])

const StatsIcon = () => h('svg', {
  width: 24,
  height: 24,
  viewBox: '0 0 256 256',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 1.5,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
}, [
  h('path', {
    fill: 'currentColor',
    d: 'M56 142a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v66H56Zm52-56a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v122h-40Zm52 32a6 6 0 0 1 6-6h28a6 6 0 0 1 6 6v90h-40Z'
  })
])

// Every drawer button, in rail order. Visibility per view is governed by
// `isDrawerModeAllowedIn` (constants/drawerVisibility.js) — the single source
// of truth shared with App.vue's close-on-switch — so a button that doesn't
// apply to the current view is hidden rather than left to act nonsensically
// (e.g. Text Options over the History view). The 'chapters' id stays a valid
// leftDrawerMode value in every view it appears in (useKeyboardShortcuts' Cmd+Enter
// handler writes the literal 'chapters' directly, and App.vue's drawer-open
// conditions compare against it); only the user-facing label reflects the
// flat-sections model.
//
// References has no rail item by design (SPEC.md revision 3, S-071): the view
// tab is the only way into References.
const ALL_ITEMS = [
  { id: 'chapters', label: 'Sections', icon: BookIcon },
  { id: 'general-options', label: 'General Options', icon: ListIcon },
  { id: 'text-options', label: 'Text Options', icon: CogIcon },
  { id: 'stats', label: 'Stats', icon: StatsIcon },
]
const items = computed(() =>
  ALL_ITEMS.filter((item) => isDrawerModeAllowedIn(item.id, props.viewMode)),
)

function onClick(id) {
  emit('select', id)
}

// S-017: focus-return targets keyed by drawer id, in a plain map (not a
// per-name template ref) so the ref lookup is by id — never by label or a
// DOM query. The function ref form fires with null on unmount; deleting the
// entry keeps the map free of stale elements.
const iconRefs = {}

function setIconRef(id, el) {
  if (el) iconRefs[id] = el
  else delete iconRefs[id]
}

// S-017: focus a drawer's opener button by id — the target App.vue hands to
// the Escape handler's focusDrawerOpener. A no-op for an id that has no
// button here ('history' is a viewMode toggle, not an item) or one filtered
// out of the current view (isDrawerModeAllowedIn).
function focusItem(id) {
  iconRefs[id]?.focus?.({ preventScroll: true })
}

defineExpose({ focusItem })
</script>

<style scoped>
.activity-bar {
  position: fixed;
  top: 38px;
  left: 0;
  bottom: 36px;
  width: 48px;
  z-index: 30;
  background: var(--glass-bg);
  backdrop-filter: blur(24px) saturate(180%);
  -webkit-backdrop-filter: blur(24px) saturate(180%);
  border-right: 1px solid var(--bg-glass-border);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8px 0;
}

.activity-icons {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* Geometry only. The wash, the pressed state and the disabled state are
   .control-borderless (style.css), which every rail and format button carries. */
.activity-icon {
  width: 36px;
  height: 36px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

/* The pressed rail item takes the accent in the icon itself. The 2px bar it
   used to draw to the left read as a selection edge on a 48px rail. */
.activity-icon.active {
  color: var(--accent);
}

.activity-divider {
  width: 28px;
  height: 1px;
  background: var(--bg-glass-border);
  margin: 8px 0;
}

.activity-format {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* The toggles are square, with no side padding, so B / I / U sit in a column. */
.format-btn {
  width: 36px;
  min-height: 28px;
  padding: 0;
}

/* Format button animations */
.format-fade-enter-active,
.format-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.format-fade-enter-from,
.format-fade-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

.format-slide-enter-active,
.format-slide-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.format-slide-enter-from,
.format-slide-leave-to {
  opacity: 0;
  transform: translateY(20px);
}

.format-slide-move {
  transition: transform 0.2s ease;
}
</style>
