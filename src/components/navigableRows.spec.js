import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { reactive } from 'vue'
import NavigationDrawer from './NavigationDrawer.vue'
import ReferencesNavDrawer from './ReferencesNavDrawer.vue'
import { doc, section } from '../composables/outlineFixtures.js'

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn(async () => null) }))

// SPEC.md revision 11, S-153 through S-158. The three row lists are the editor
// outline, the notes list and the reference panel. These tests drive the real
// components so the row behaviour is the one a keyboard user meets.

enableAutoUnmount(afterEach)

const navItem = (id, displayTitle = id) => ({
  id,
  title: displayTitle,
  sectionType: 'section',
  chapterIndex: null,
  displayTitle,
  page: 1,
  hidden: false,
})

const NAV_ITEMS = [
  navItem('alpha', 'Chapter One'),
  navItem('bravo', 'Chapter Two'),
  navItem('charlie', 'Chapter Three'),
]

const outlineDoc = doc([
  section('c1', 'Chapter One', 'chapter'),
  section('s1', 'The Door', 'section'),
  section('c2', 'Chapter Two', 'chapter'),
  section('s2', 'Ashes', 'section'),
])

const referenceEntry = (id, kind, name) => ({
  id,
  kind,
  name,
  definition: '',
  aliases: [],
  tags: [],
  facts: [],
  includedSections: [],
  excludedSections: [],
})

const references = {
  entries: [
    referenceEntry('r-character', 'character', 'Maren'),
    referenceEntry('r-term', 'term', 'Ashfall'),
    referenceEntry('r-place', 'place', 'Qualen Square'),
    referenceEntry('r-term-2', 'term', 'second bell'),
  ],
}

function makeStore() {
  return reactive({
    doc: reactive(outlineDoc),
    notes: { overview: '', sections: {}, orphaned: '' },
  })
}

function mountNav(activeId = 'bravo') {
  return mount(NavigationDrawer, {
    attachTo: document.body,
    props: { open: true, activeId, tocItems: NAV_ITEMS },
  })
}

function mountNotes(selectedId = 's1') {
  return mount(ReferencesNavDrawer, {
    attachTo: document.body,
    props: { store: makeStore(), selectedId, references },
  })
}

function mountReferences(selectedEntryId = 'r-term') {
  return mount(ReferencesNavDrawer, {
    attachTo: document.body,
    props: { store: makeStore(), surface: 'glossary', selectedEntryId, references },
  })
}

const LISTS = [
  {
    name: 'editor outline',
    mount: mountNav,
    row: '.nav-row-control',
    emit: 'select',
    current: 'bravo',
  },
  {
    name: 'notes list',
    mount: mountNotes,
    row: '.notes-entry',
    emit: 'select',
    current: 's1',
  },
  {
    name: 'reference panel',
    mount: mountReferences,
    row: '.reference-entry',
    emit: 'select-entry',
    current: 'r-term',
  },
]

const rows = (wrapper, selector) => wrapper.findAll(selector)

describe('navigable rows', () => {
  it('S-153: shares one row class across the three lists, keeping their existing hooks', () => {
    const outline = mountNav()
    for (const control of rows(outline, '.nav-row-control')) {
      expect(control.classes(), 'an outline row is not a shared row').toContain('control-row')
    }
    expect(rows(outline, '.nav-row-control').every((row) => row.attributes('data-nav-id'))).toBe(true)

    const notes = mountNotes()
    expect(rows(notes, '.notes-entry')).not.toHaveLength(0)
    for (const row of rows(notes, '.notes-entry')) {
      expect(row.classes(), 'a notes row is not a shared row').toContain('control-row')
    }
    expect(notes.find('.notes-entry.is-chapter').exists()).toBe(true)
    expect(notes.find('.notes-entry.is-section').exists()).toBe(true)

    const panel = mountReferences()
    expect(rows(panel, '.reference-entry')).not.toHaveLength(0)
    for (const row of rows(panel, '.reference-entry')) {
      expect(row.classes(), 'a reference row is not a shared row').toContain('control-row')
      expect(row.attributes('data-entry-id')).toBeTruthy()
    }
  })

  it('S-154: makes each list one tab stop, anchored on the current row', () => {
    for (const list of LISTS) {
      const wrapper = list.mount(list.current)
      const all = rows(wrapper, list.row)
      expect(all, `${list.name} rendered no rows`).not.toHaveLength(0)

      const inTabOrder = all.filter((row) => row.attributes('tabindex') === '0')
      expect(inTabOrder, `${list.name} must have exactly one tab stop`).toHaveLength(1)

      const current = all.find((row) =>
        ['data-nav-id', 'data-entry-id']
          .map((name) => row.attributes(name))
          .includes(list.current)
      )
      expect(current, `${list.name} did not render its current row`).toBeTruthy()
      expect(current.attributes('tabindex'), `${list.name} tab stop is on the wrong row`).toBe('0')

      for (const row of all.filter((candidate) => candidate !== current)) {
        expect(row.attributes('tabindex'), `${list.name} leaves a second tab stop`).toBe('-1')
      }
    }
  })

  it('S-155: falls back to the first row when no row is current', () => {
    const cases = [
      { list: LISTS[0], wrapper: mountNav(null) },
      { list: { ...LISTS[1], mount: mountNotes }, wrapper: mountNotes('') },
      { list: { ...LISTS[2], mount: mountReferences }, wrapper: mountReferences('') },
    ]

    for (const { list, wrapper } of cases) {
      const all = rows(wrapper, list.row)
      expect(all, `${list.name} rendered no rows`).not.toHaveLength(0)
      expect(all[0].attributes('tabindex'), `${list.name} does not start on its first row`).toBe('0')
      expect(all.slice(1).every((row) => row.attributes('tabindex') === '-1')).toBe(true)
    }
  })

  it('S-156: moves focus by row without changing the selection', async () => {
    for (const list of LISTS) {
      const wrapper = list.mount(list.current)
      const all = rows(wrapper, list.row)
      expect(all.length, `${list.name} needs at least three rows`).toBeGreaterThanOrEqual(3)

      const focus = async (row) => {
        row.element.focus()
        await wrapper.vm.$nextTick()
        expect(document.activeElement, `${list.name} could not focus a row`).toBe(row.element)
      }

      await focus(all[0])
      await all[0].trigger('keydown', { key: 'ArrowDown' })
      expect(document.activeElement, `${list.name} ArrowDown did not move one row`).toBe(all[1].element)

      await all[1].trigger('keydown', { key: 'ArrowUp' })
      expect(document.activeElement, `${list.name} ArrowUp did not move back`).toBe(all[0].element)

      await all[0].trigger('keydown', { key: 'End' })
      expect(document.activeElement, `${list.name} End did not reach the last row`).toBe(
        all[all.length - 1].element
      )

      await all[all.length - 1].trigger('keydown', { key: 'Home' })
      expect(document.activeElement, `${list.name} Home did not reach the first row`).toBe(
        all[0].element
      )

      expect(wrapper.emitted(list.emit), `${list.name} selected on an arrow key`).toBeFalsy()
    }
  })

  it('S-157: selects the focused row on Enter and Space, once each', () => {
    for (const list of LISTS) {
      const wrapper = list.mount(list.current)
      const all = rows(wrapper, list.row)
      expect(all, `${list.name} rendered no rows`).not.toHaveLength(0)

      const press = (key) => {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
        all[0].element.dispatchEvent(event)
        return event
      }

      expect(press('Enter').defaultPrevented, `${list.name} Enter has a default action`).toBe(true)
      expect(wrapper.emitted(list.emit), `${list.name} did not select on Enter`).toHaveLength(1)

      expect(press(' ').defaultPrevented, `${list.name} Space keeps its scroll`).toBe(true)
      expect(wrapper.emitted(list.emit), `${list.name} did not select once on Space`).toHaveLength(2)
    }
  })

  it('S-158: marks only the selected row as current', () => {
    for (const list of LISTS) {
      const wrapper = list.mount(list.current)
      const all = rows(wrapper, list.row)
      expect(all, `${list.name} rendered no rows`).not.toHaveLength(0)

      const marked = all.filter((row) => row.attributes('aria-current') === 'true')
      expect(marked, `${list.name} must mark exactly one row current`).toHaveLength(1)
      expect(
        ['data-nav-id', 'data-entry-id']
          .map((name) => marked[0].attributes(name))
          .includes(list.current),
        `${list.name} marked the wrong row current`
      ).toBe(true)
    }
  })
})
