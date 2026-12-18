<template>
  <div class="references-drawer" :style="drawerStyles">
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
    <!-- The outline walk reads the document alone, so the references record
         never decides which rows it lists. The surface switch hides this
         list instead of destroying it. The notes rows stay in the DOM while
         a reference surface is active, so the design pass can still read
         their computed styles. -->
    <div class="notes-list" v-show="!isReferenceSurface">
      <div v-if="isEmptyDocument" class="notes-empty">Nothing to outline.</div>
      <!-- The hidden list holds no tab stop. While a reference surface is
           active every notes row carries -1. The roving rule in
           rowTabindex runs only while this list is visible. -->
      <OutlineRow
        v-for="item in drawerItems"
        :key="item.entry.id"
        class="notes-entry"
        :class="{
          'is-chapter': item.entry.kind === 'chapter',
          'is-section': item.entry.kind === 'section',
          'notes-orphans': item.entry.kind === 'orphaned',
          selected: item.entry.id === selectedId,
        }"
        :level="item.entry.level"
        :strong="item.entry.strong"
        :page="item.entry.page"
        :current="isNotesCurrent(item.entry)"
        :aria-current="isNotesCurrent(item.entry) ? 'true' : undefined"
        :data-entry-id="item.entry.id"
        :tabindex="isReferenceSurface ? -1 : rowTabindex(item.entry.id, notesCurrentId, drawerItems[0]?.entry.id)"
        @keydown="onRowKeydown($event, 'select', item.entry.id)"
        @click="selectEntry(item.entry.id)"
      >{{ item.label }}</OutlineRow>
    </div>
    <!-- Reference rows come from the references record alone, so an empty
         manuscript does not hide them. The row and naming rules live in
         useReferences.js. This branch mounts only on its own surfaces. The
         add control belongs to the reference surfaces, and the outline
         never carries it, not even hidden. -->
    <div class="reference-list" v-if="isReferenceSurface">
      <div v-if="referenceRows.length === 0" class="reference-empty">No entries yet.</div>
      <button
        v-for="entry in referenceRows"
        :key="entry.id"
        type="button"
        class="reference-entry control-row"
        :class="{ selected: entry.id === selectedEntryId }"
        :aria-current="entry.id === selectedEntryId ? 'true' : undefined"
        :data-entry-id="entry.id"
        :tabindex="rowTabindex(entry.id, referenceCurrentId, referenceRows[0]?.id)"
        @keydown="onRowKeydown($event, 'select-entry', entry.id)"
        @click="emit('select-entry', entry.id)"
      >{{ entryDisplayName(entry) }}</button>
      <!-- One add control per surface, a plain button with no menu gate. A
           click reports the kind upward. The shell owns creating the entry. -->
      <div class="reference-add">
        <ActionButton
          type="button"
          class="reference-add-option"
          :data-add-kind="addKind"
          @click="emit('add-entry', addKind)"
        >New {{ addKind }}</ActionButton>
      </div>
    </div>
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

import { computed } from 'vue'
import { noteEntries } from '../composables/useNotes.js'
import { entriesForSurface, entryDisplayName } from '../composables/useReferences.js'
import ActionButton from './ActionButton.vue'
import OutlineRow from './OutlineRow.vue'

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
  // Resolves a section id to the page its title block starts on (revision 16).
  // The outlined rows print that number. The two section-less rows print none.
  pageOf: { type: Function, default: null },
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
  return noteEntries(props.store?.doc, props.pageOf).map((entry) => ({
    entry,
    label: entry.kind === 'overview' ? 'Story overview' : entry.title,
  }))
})

// The three surfaces the head offers. Each label is the surface id spelled
// out, matching the mock-up's tab names.
const surfaceTabs = [
  { id: 'outline', label: 'Outline' },
  { id: 'characters', label: 'Characters' },
  { id: 'glossary', label: 'Glossary' },
]

const isReferenceSurface = computed(() => props.surface === 'characters' || props.surface === 'glossary')

const referenceRows = computed(() => entriesForSurface(props.references, props.surface))

// Roving tab stop: each list keeps one tab stop. The row whose id matches
// selectedId or selectedEntryId carries tabindex 0, and every other row
// carries -1. An empty or unmatched selected id gives a null current row.
// The first rendered row then takes the stop, so the list stays reachable
// by Tab.
const notesCurrentId = computed(() =>
  drawerItems.value.some((item) => item.entry.id === props.selectedId) ? props.selectedId : null
)

const referenceCurrentId = computed(() =>
  referenceRows.value.some((entry) => entry.id === props.selectedEntryId)
    ? props.selectedEntryId
    : null
)

// Current marks section-backed rows only: the overview and the orphaned draft
// have no section. A selected overview must not read as the list's current row.
function isNotesCurrent(entry) {
  return entry.sectionId != null && entry.id === notesCurrentId.value
}

function rowTabindex(rowId, currentId, fallbackId) {
  return rowId === (currentId ?? fallbackId) ? 0 : -1
}

// The add kind follows the surface. The glossary lists places too, but a new
// glossary entry starts as a term and the page owns switching the kind.
const addKind = computed(() => (props.surface === 'characters' ? 'character' : 'term'))

function selectEntry(id) {
  emit('select', id)
}

// The rows of the list the pressed row lives in. The hidden notes list
// stays in the drawer while a reference surface is active, so a
// drawer-wide query would match its rows too. Reading the row's own
// wrapper keeps the walk inside the visible list. The shared
// .control-row class (S-153) selects the rows, the one class every
// list's rows carry inside this drawer.
function drawerRows(row) {
  const list = row?.closest('.notes-list, .reference-list')
  return list ? Array.from(list.querySelectorAll('.control-row')) : []
}

// Row keyboard handling for the notes and reference rows (S-156, S-157). The
// emit name rides in from the template branch, so notes rows select and
// reference rows select-entry without reading row classes.
// - Enter and Space: preventDefault blocks the browser's own activation
//   click, then the row's event goes out exactly once.
// - ArrowDown/ArrowUp: focus steps one .control-row up or down in the
//   row's list, clamped at the ends with no wrap, and no row is selected.
// - Home/End: focus jumps to the first or last row of that list and emits
//   nothing.
// Any other key reaches the browser untouched.
function onRowKeydown(e, emitName, rowId) {
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault()
    emit(emitName, rowId)
    return
  }
  if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault()
    const rows = drawerRows(e.currentTarget)
    const target = e.key === 'Home' ? rows[0] : rows[rows.length - 1]
    target?.focus({ preventScroll: true })
    return
  }
  const delta = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
  if (delta === 0) return
  e.preventDefault()
  const rows = drawerRows(e.currentTarget)
  const index = rows.indexOf(e.currentTarget)
  if (index === -1) return
  const next = rows[Math.min(rows.length - 1, Math.max(0, index + delta))]
  next?.focus({ preventScroll: true })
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

/* The panel sits on the paper surface, and its text follows the theme so the
   rows stay legible. The shared row's is-current paint comes from
   OutlineRow.vue, and this rule outranks it, so a selected section row keeps
   the theme ink e2e/notes-view.spec.js pins. */
.notes-list .notes-entry.selected,
.reference-entry.selected {
  background: var(--note-accent-bg, transparent);
  box-shadow: inset 2px 0 0 var(--note-accent, currentColor);
  color: var(--note-accent, currentColor);
}

.notes-entry.is-chapter {
  font-weight: 600;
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
