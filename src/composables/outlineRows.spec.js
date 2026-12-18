import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { useNavigation } from './useNavigation.js'
import { noteEntries } from './useNotes.js'
import { flattenSections } from './useSectionBlocks.js'
import { doc, section } from './outlineFixtures.js'

// SPEC.md revision 16, S-192. Two producers build a section's row in different
// places. This test holds both of them to one mapping.

vi.mock('../stores/document.js', () => ({ useDocumentStore: () => ({}) }))

const outlineDoc = doc([
  section('c1', 'Chapter One', 'chapter'),
  section('s1', 'The Door', 'section'),
])

// One page per section, read in the shape each producer asks for. The drawer
// takes a section id, and the shared pagination takes the flat block index of
// the section's title block. Both readers answer from this one table, so the
// two lists cannot disagree about a page the way two fixtures would.
const PAGE_BY_SECTION = { c1: 1, s1: 3 }

const blocks = flattenSections(outlineDoc.sections)
const titleIndexOf = (id) =>
  blocks.findIndex((block) => block.kind === 'section-title' && block.sectionId === id)

const pageForBlock = (index) => {
  const block = blocks[index]
  return block?.kind === 'section-title' ? PAGE_BY_SECTION[block.sectionId] ?? null : null
}
const pageOf = (id) => pageForBlock(titleIndexOf(id))

const fromSectionsDrawer = () => noteEntries(outlineDoc, pageOf)

const fromReferencesOutline = () =>
  useNavigation(ref(outlineDoc), ref(null), { getPageForBlock: pageForBlock }).tocItems.value

const byId = (rows) => Object.fromEntries(rows.map((row) => [row.id, row]))

describe('outline row fields', () => {
  it('S-192: gives a chapter the flush, heavy row and a section the indented, plain one', () => {
    const rows = byId(fromSectionsDrawer())

    expect(rows.c1).toMatchObject({ level: 0, strong: true, page: 1 })
    expect(rows.s1).toMatchObject({ level: 1, strong: false, page: 3 })
  })

  it('S-192: gives a row with no section behind it no page and no indent', () => {
    const rows = byId(fromSectionsDrawer())

    expect(rows.overview).toMatchObject({ level: 0, strong: false, page: null })
    expect(rows.orphaned).toMatchObject({ level: 0, strong: false, page: null })
  })

  it('S-192: gives the same section the same level, weight and page in both lists', () => {
    const drawer = byId(fromSectionsDrawer())
    const outline = byId(fromReferencesOutline())

    // One chapter and one section are enough to catch two mappings drifting,
    // because each producer decides both branches.
    expect(Object.keys(outline).sort()).toEqual(['c1', 's1'])
    for (const id of ['c1', 's1']) {
      // Two missing fields would compare equal to each other, so each side is
      // required to have the fields before the two are compared.
      expect(drawer[id].level, `${id} has no level in the Sections drawer`).toBeTypeOf('number')
      expect(outline[id].level, `${id} has no level in the References outline`).toBeTypeOf('number')
      expect(
        { level: outline[id].level, strong: outline[id].strong, page: outline[id].page },
        `${id} reads differently in the two lists`,
      ).toEqual({ level: drawer[id].level, strong: drawer[id].strong, page: drawer[id].page })
    }
  })
})
