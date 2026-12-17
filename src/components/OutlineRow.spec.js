import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import OutlineRow from './OutlineRow.vue'

// SPEC.md revision 16. This row is a display component, so every test here
// hands it display props and reads the classes it carries. The painted result
// belongs to e2e/outline-row.spec.js, because jsdom applies no component
// styles and getComputedStyle would report the browser defaults.

const rowOf = (wrapper) => {
  const rows = wrapper.findAll('button')
  expect(rows).toHaveLength(1)
  return rows[0]
}

describe('OutlineRow', () => {
  it('S-187: indents by its level alone, one step for level 1 and none for level 0', () => {
    const indented = rowOf(mount(OutlineRow, { props: { level: 1 }, slots: { default: 'The Door' } }))
    expect(indented.classes()).toContain('is-level-1')

    const flush = rowOf(mount(OutlineRow, { props: { level: 0 }, slots: { default: 'Chapter One' } }))
    expect(flush.classes()).not.toContain('is-level-1')
  })

  it('S-188: weights a strong row heavier and changes nothing else', () => {
    const strong = rowOf(mount(OutlineRow, { props: { strong: true }, slots: { default: 'Chapter One' } }))
    const plain = rowOf(mount(OutlineRow, { props: { strong: false }, slots: { default: 'The Door' } }))

    expect(strong.classes()).toContain('is-strong')
    expect(plain.classes()).not.toContain('is-strong')

    // Weight is the whole difference: a strong row gains no indent and no
    // current treatment.
    const extra = strong.classes().filter((name) => !plain.classes().includes(name))
    expect(extra).toEqual(['is-strong'])
  })

  it('S-189: marks a current row, and leaves an ordinary row unmarked', () => {
    const current = rowOf(mount(OutlineRow, { props: { current: true }, slots: { default: 'The Door' } }))
    expect(current.classes()).toContain('is-current')

    const ordinary = rowOf(mount(OutlineRow, { props: { current: false }, slots: { default: 'Ashes' } }))
    expect(ordinary.classes()).not.toContain('is-current')
  })

  it('S-190: renders the caller\'s trailing content after the title, and none of its own', () => {
    const withTrailing = mount(OutlineRow, {
      slots: { default: 'Chapter One', trailing: '<span class="badge">Ch</span>' },
    })
    expect(rowOf(withTrailing).text()).toContain('Chapter One')
    expect(withTrailing.find('.badge').exists()).toBe(true)

    // The title comes before the badge in document order. The badge's class is
    // the marker, because "Ch" is also the first two letters of the title.
    const html = withTrailing.html()
    expect(html.indexOf('Chapter One')).toBeLessThan(html.indexOf('class="badge"'))

    const bare = mount(OutlineRow, { slots: { default: 'The Door' } })
    expect(rowOf(bare).text()).toBe('The Door')
  })

  it('S-191: shows the page it is given, and no page when it is given none', () => {
    const paged = mount(OutlineRow, { props: { page: 12 }, slots: { default: 'Chapter One' } })
    expect(rowOf(paged).text()).toContain('12')

    const sectionless = mount(OutlineRow, { props: { page: null }, slots: { default: 'Orphaned notes' } })
    expect(rowOf(sectionless).text()).toBe('Orphaned notes')
  })
})
