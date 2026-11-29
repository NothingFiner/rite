import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(async () => null),
}))

import { useDocumentStore } from '../stores/document.js'
import GeneralOptionsDrawer from './GeneralOptionsDrawer.vue'

// SPEC.md revision 11, S-146, S-148 and S-149. The drawer owns four sections
// and one open state. The tests drive the real store and the real component,
// because the disclosure behaviour lives in the component.

enableAutoUnmount(afterEach)

const SECTION_COUNT = 4

function mountDrawer() {
  setActivePinia(createPinia())
  const store = useDocumentStore()
  store.doc = { title: '', author: '', authorContact: '', hasTOC: false, sections: [] }

  return mount(GeneralOptionsDrawer, {
    props: {
      open: true,
      store,
      sectionFormat: {
        sectionFormat: { prefix: 'Chapter', numbering: 'arabic' },
        setFormat: vi.fn(),
        formatChapter: (number) => `Chapter ${number}: `,
      },
      llmSettings: {
        settings: {
          endpoint: '',
          apiKey: '',
          model: '',
          temperature: 0.7,
          contextLength: 4096,
          embeddingsEnabled: false,
          embeddingsEndpoint: '',
          embeddingsApiKey: '',
          embeddingsModel: '',
        },
      },
      chatManager: { roles: [], refreshRoles: vi.fn() },
    },
  })
}

const triggers = (wrapper) => wrapper.findAll('.accordion-header')
const bodies = (wrapper) => wrapper.findAll('.accordion-body')
const openStates = (wrapper) => bodies(wrapper).map((body) => body.isVisible())

describe('General Options accordion', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('S-146: keeps at most one section open, and opens the first on mount', async () => {
    const wrapper = mountDrawer()

    expect(bodies(wrapper)).toHaveLength(SECTION_COUNT)
    expect(openStates(wrapper), 'the first section must be the only one open').toEqual([
      true,
      false,
      false,
      false,
    ])

    await triggers(wrapper)[1].trigger('click')
    expect(openStates(wrapper), 'opening the second section must close the first').toEqual([
      false,
      true,
      false,
      false,
    ])

    await triggers(wrapper)[2].trigger('click')
    expect(openStates(wrapper), 'opening the third section must close the second').toEqual([
      false,
      false,
      true,
      false,
    ])
  })

  it('S-148: closes the open section from its trigger, leaving every section closed', async () => {
    const wrapper = mountDrawer()

    await triggers(wrapper)[1].trigger('click')
    await triggers(wrapper)[1].trigger('click')

    expect(openStates(wrapper), 'the open section must close and open nothing else').toEqual([
      false,
      false,
      false,
      false,
    ])
  })

  it('S-165: draws the four sections as instances of the accordion section', () => {
    const wrapper = mountDrawer()

    const sections = wrapper.findAll('.accordion-section')
    expect(sections, 'the drawer still holds four hand-written accordion copies').toHaveLength(4)

    for (const [index, section] of sections.entries()) {
      expect(section.findAll('.accordion-header'), `section ${index} has no trigger`).toHaveLength(1)
      expect(section.findAll('.accordion-body'), `section ${index} has no body`).toHaveLength(1)
    }
  })

  it('S-149: reports the open state and the controlled body on every trigger', () => {
    const wrapper = mountDrawer()

    expect(triggers(wrapper)).toHaveLength(SECTION_COUNT)

    for (const [index, trigger] of triggers(wrapper).entries()) {
      const expanded = trigger.attributes('aria-expanded')
      expect(['true', 'false'], `trigger ${index} has no aria-expanded`).toContain(expanded)

      const controlled = trigger.attributes('aria-controls')
      expect(controlled, `trigger ${index} does not name its body`).toBeTruthy()
      expect(
        wrapper.find(`[id="${controlled}"]`).exists(),
        `trigger ${index} points at a missing id`
      ).toBe(true)
    }
  })
})
