<template>
  <div class="references-drawer" :style="drawerStyles" ref="drawerRef">
    <!-- The surface head renders on every surface, so an empty references
         record still reaches the Characters and Glossary tabs. No tab
         carries a disabled state. A click reports the surface id upward.
         The shell owns the switch, the same split as the row clicks. The
         head speaks the tab roles. aria-selected spells false on unselected
         tabs too, so exactly one tab is explicitly selected. -->
    <div class="surface-tabs control-segmented" role="tablist">
      <button
        v-for="tab in surfaceTabs"
        :key="tab.id"
        type="button"
        class="surface-tab control-segment"
        :class="{ selected: tab.id === surface }"
        :data-surface="tab.id"
        role="tab"
        :aria-selected="tab.id === surface ? 'true' : 'false'"
        @click="emit('update:surface', tab.id)"
      >{{ tab.label }}</button>
    </div>
    <!-- Reference surfaces list rows from the references record alone. The
         row and naming rules live in useReferences.js. An empty manuscript
         must not hide those rows, so the outline walk keeps its own branch. -->
    <template v-if="isReferenceSurface">
      <div v-if="referenceRows.length === 0" class="reference-empty">No entries yet.</div>
      <button
        v-for="entry in referenceRows"
        :key="entry.id"
        type="button"
        class="reference-entry control-row"
        :class="{ selected: entry.id === selectedEntryId }"
        :tabindex="referenceRowTabindex(entry)"
        :aria-current="entry.id === selectedEntryId ? 'true' : undefined"
        :data-entry-id="entry.id"
        @keydown="onReferenceRowKeydown($event, entry.id)"
        @click="emit('select-entry', entry.id)"
      >{{ entryDisplayName(entry) }}</button>
      <!-- One add control per surface, a plain button with no menu gate. A
           click reports the kind upward. The shell owns creating the entry. -->
      <div class="reference-add">
        <button
          type="button"
          class="reference-add-option control-bordered"
          :data-add-kind="addKind"
          @click="emit('add-entry', addKind)"
        >New {{ addKind }}</button>
      </div>
    </template>
    <template v-else>
      <div v-if="isEmptyDocument" class="notes-empty">Nothing to outline.</div>
      <button
        v-for="item in drawerItems"
        :key="item.entry.id"
        type="button"
        class="notes-entry control-row"
        :class="{
          'is-chapter': item.entry.kind === 'chapter',
          'is-section': item.entry.kind === 'section',
          'notes-orphans': item.entry.kind === 'orphaned',
          selected: item.entry.id === selectedId,
        }"
        :tabindex="notesRowTabindex(item)"
        :aria-current="item.entry.id === selectedId ? 'true' : undefined"
        :data-entry-id="item.entry.id"
        @keydown="onNotesRowKeydown($event, item.entry.id)"
        @click="selectEntry(item.entry.id)"
      >{{ item.label }}</button>
    </template>
  </div>
</template>

<script setup>
// The References drawer (SPEC.md 5.20a): the story overview, the manuscript in
// document order, then the orphaned draft. A chapter's own row stands as its
// heading — a group label above it repeated the chapter name and was not
// selectable. A row click reports the choice upward: the shell owns navigation,
// useNotes.js owns the row order and the naming rule.
//
// 5.19a adds the Characters and Glossary surfaces. Their rows come from the
// references record, and useReferences.js owns the row and naming rules.

import { ref, computed } from 'vue'
import { noteEntries } from '../composables/useNotes.js'
import { entriesForSurface, entryDisplayName } from '../composables/useReferences.js'
import { rovingTabindex, isRowActivationKey, rowFocusIndex } from '../composables/useNavigableRows.js'

// The rows paint with the chrome palette, except the selected one: the theme
// accent stays its colour (S-022's e2e pins it), and a saturated accent reads on
// the dark glass whatever the paper theme is. The paper theme's *text* colour
// does not come here: bound to this drawer it was dark ink on dark glass.
const props = defineProps({
  store: { type: Object, required: true },
  selectedId: { type: String, default: 'overview' },
  theme: { type: Object, default: null },
  settings: { type: Object, default: null },
  // Which reference surface the drawer lists (5.19a): outline, characters
  // or glossary. Defaults to outline so the shipped 5.20a tests are unchanged.
  surface: { type: String, default: 'outline' },
  // The references record (5.19a). Entries are source stored beside the notes.
  references: { type: Object, default: () => ({ entries: [] }) },
  // The selected reference entry on the non-outline surfaces.
  selectedEntryId: { type: String, default: '' },
})

const emit = defineEmits([
  'select',
  'update:surface',
  'add-entry',
  'select-entry',
])

const drawerStyles = computed(() => {
  const theme = props.theme
  if (!theme || typeof theme !== 'object' || !theme.accent) return {}
  return { '--note-accent': theme.accent }
})

// The overview and orphaned rows exist for any document, so emptiness reads
// the document's sections, never the entry list.
const isEmptyDocument = computed(() => {
  const sections = props.store?.doc?.sections
  return !Array.isArray(sections) || sections.length === 0
})

// The mock-up spells the overview row "Story overview"; noteEntries emits title
// case, so the drawer overrides that one label and forwards the rest.
const drawerItems = computed(() => {
  if (isEmptyDocument.value) return []
  return noteEntries(props.store?.doc).map((entry) => ({
    entry,
    label: entry.kind === 'overview' ? 'Story overview' : entry.title,
  }))
})
const drawerEntryIds = computed(() => drawerItems.value.map((item) => item.entry.id))

// The three surfaces the head offers. Each label is the surface id spelled
// out, matching the mock-up's tab names.
const surfaceTabs = [
  { id: 'outline', label: 'Outline' },
  { id: 'characters', label: 'Characters' },
  { id: 'glossary', label: 'Glossary' },
]

const isReferenceSurface = computed(() => props.surface === 'characters' || props.surface === 'glossary')

const referenceRows = computed(() => entriesForSurface(props.references, props.surface))
const referenceEntryIds = computed(() => referenceRows.value.map((entry) => entry.id))

// The add kind follows the surface. The glossary lists places too, but a new
// glossary entry starts as a term and the page owns switching the kind.
const addKind = computed(() => (props.surface === 'characters' ? 'character' : 'term'))

// Each row list stays a single tab stop. The notes list anchors the shared
// rovingTabindex rule (useNavigableRows.js) on the selected note, the
// reference panel on the selected entry.
function notesRowTabindex(drawerItem) {
  return rovingTabindex(props.selectedId, drawerEntryIds.value, drawerItem.entry.id)
}

function referenceRowTabindex(entry) {
  return rovingTabindex(props.selectedEntryId, referenceEntryIds.value, entry.id)
}

function selectEntry(id) {
  emit('select', id)
}

// DOM root behind surfaceRows() below.
const drawerRef = ref(null)

// Row keyboard handling (S-156/S-157): the shared rule in useNavigableRows.js
// names the activation and movement keys. Rows sit directly under the drawer
// root, so each surface queries exactly its own list. Selection is emitted
// once per press, from the keydown, and movement stays focus-only.
function surfaceRows() {
  const root = drawerRef.value
  if (!root) return []
  const rowSelector = isReferenceSurface.value ? '.reference-entry' : '.notes-entry'
  return Array.from(root.querySelectorAll(rowSelector))
}

function onNotesRowKeydown(e, id) {
  if (isRowActivationKey(e.key)) {
    e.preventDefault()
    emit('select', id)
    return
  }
  const rows = surfaceRows()
  const targetIndex = rowFocusIndex(e.key, rows.indexOf(e.currentTarget), rows.length)
  if (targetIndex === null) return
  e.preventDefault()
  rows[targetIndex]?.focus({ preventScroll: true })
}

function onReferenceRowKeydown(e, id) {
  if (isRowActivationKey(e.key)) {
    e.preventDefault()
    emit('select-entry', id)
    return
  }
  const rows = surfaceRows()
  const targetIndex = rowFocusIndex(e.key, rows.indexOf(e.currentTarget), rows.length)
  if (targetIndex === null) return
  e.preventDefault()
  rows[targetIndex]?.focus({ preventScroll: true })
}
</script>

<style scoped>
.reference-add {
  display: flex;
  gap: 4px;
  margin-top: 8px;
}

/* One add control fills the panel width beneath the rows. */
.reference-add-option {
  flex: 1;
  min-width: 0;
  font-size: 11px;
  white-space: nowrap;
}

/* The three surfaces are one segmented control: one track, joined segments,
   the selected surface on the accent. Chrome comes from .control-segmented,
   and this page republishes those tokens from its own paper (S-120). */
.surface-tabs {
  display: flex;
  width: 100%;
  margin-bottom: 8px;
}

.surface-tab {
  flex: 1;
  min-width: 0;
  padding: 0 6px;
  font-size: 11px;
  white-space: nowrap;
}

/* The reference rows keep the outline rows' chrome, selected highlight included. */
.notes-entry,
.reference-entry {
  display: block;
  width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font: inherit;
  font-size: 13px;
  text-align: left;
  color: var(--note-text);
  background: none;
  border: none;
  border-radius: var(--radius-sm);
  padding: 6px 8px;
  margin-bottom: 2px;
  cursor: pointer;
  user-select: none;
  position: relative;
  transition: background 0.15s;
}

.notes-entry:hover,
.notes-entry.selected,
.reference-entry:hover,
.reference-entry.selected {
  background: var(--note-hover-bg, transparent);
}

/* The panel sits on the paper surface. Its text follows the theme so the
   rows stay legible. */
.notes-entry.selected,
.reference-entry.selected {
  background: var(--note-accent-bg, transparent);
  box-shadow: inset 2px 0 0 var(--note-accent, currentColor);
  color: var(--note-accent, currentColor);
}

.notes-entry.is-chapter {
  font-weight: 600;
}

/* A section row indents 18px under its chapter. That matches the mock-up's
   row indent, past the 8px base gutter. */
.notes-entry.is-section {
  padding-left: 18px;
}


.notes-empty,
.reference-empty {
  font-size: 13px;
  color: var(--note-text-muted, var(--note-text));
  opacity: 0.6;
  text-align: center;
  padding: 20px 0;
}
</style>
