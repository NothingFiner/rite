import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { reactive } from 'vue'
import NavigationDrawer from './NavigationDrawer.vue'
import ReferencesNavDrawer from './ReferencesNavDrawer.vue'
import { doc, section } from '../composables/outlineFixtures.js'

// SPEC.md revision 16, S-186. Two lists draw the manuscript's sections, so
// each list's rows are checked for the shared row rather than for their own
// markup.

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn(async () => null) }))

const outlineDoc = doc([
  section('c1', 'Chapter One', 'chapter'),
  section('s1', 'The Door', 'section'),
])

const tocItem = (id, displayTitle, sectionType) => ({
  id,
  title: displayTitle,
  sectionType,
  chapterIndex: sectionType === 'chapter' ? 1 : null,
  displayTitle,
  page: 1,
})

const makeStore = () =>
  reactive({ doc: reactive(outlineDoc), notes: { overview: '', sections: {}, orphaned: '' } })

const drawSectionsDrawer = () =>
  mount(NavigationDrawer, {
    props: {
      open: true,
      tocItems: [tocItem('c1', 'Chapter 1: Chapter One', 'chapter'), tocItem('s1', 'The Door', 'section')],
    },
  })

const drawReferencesOutline = () => mount(ReferencesNavDrawer, { props: { store: makeStore() } })

// Rows are found by the class they have carried since revision 9. A row that
// is not an outline row fails the checks below.
const handDrawn = (rows) =>
  rows.filter((row) => !row.classes().includes('outline-row')).map((row) => row.attributes('class'))

describe('outline row adoption', () => {
  it('S-186: draws every row of both section lists through the shared row', () => {
    const sections = drawSectionsDrawer()
    expect(sections.findAll('button.control-row').length, 'the Sections drawer draws no row').toBeGreaterThan(0)
    expect(handDrawn(sections.findAll('button.control-row')), 'the Sections drawer still draws a row by hand').toEqual([])

    const outline = drawReferencesOutline()
    const outlineRows = outline.findAll('.notes-list button.control-row')
    expect(outlineRows.length, 'the References outline draws no row').toBeGreaterThan(0)
    expect(handDrawn(outlineRows), 'the References outline still draws a row by hand').toEqual([])

    // One component does not mean one selection. Each list keeps its own
    // current row and its own single tab stop.
    expect(sections.findAll('.is-current')).toHaveLength(0)
    expect(outline.findAll('.is-current')).toHaveLength(0)
    const tabStops = outlineRows.filter((row) => row.attributes('tabindex') === '0')
    expect(tabStops, 'the References outline keeps one roving tab stop').toHaveLength(1)
  })
})
