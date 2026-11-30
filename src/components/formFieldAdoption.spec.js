import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { nextTick } from 'vue'

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(async () => null),
}))

import { useDocumentStore } from '../stores/document.js'
import GeneralOptionsDrawer from './GeneralOptionsDrawer.vue'
import TextOptionsDrawer from './TextOptionsDrawer.vue'
import SearchPanel from './SearchPanel.vue'
import LlmPanel from './LlmPanel.vue'
import PromptModal from './PromptModal.vue'
import NavigationDrawer from './NavigationDrawer.vue'

// SPEC.md revision 13, S-170 through S-172. These mount the real surfaces and
// check the association a screen reader follows: a label that points at the
// control's id.

enableAutoUnmount(afterEach)

function expectNamed(wrapper, selector, { hidden = false } = {}) {
  const controls = wrapper.findAll(selector)
  expect(controls, `no control matched ${selector}`).not.toHaveLength(0)

  for (const control of controls) {
    const id = control.attributes('id')
    expect(id, `${selector} has no id`).toBeTruthy()
    const field = control.element.closest('.form-field')
    expect(field, `${selector}#${id} is not drawn through the form field`).toBeTruthy()
    const label = wrapper.find(`label.form-field-label[for="${id}"]`)
    expect(label.exists(), `${selector}#${id} has no associated label`).toBe(true)
    expect(field.contains(label.element), `${selector}#${id} label sits outside its field`).toBe(true)
    if (hidden) {
      expect(label.classes(), `${selector}#${id} shows a label that should be hidden`).toContain(
        'visually-hidden'
      )
    }
  }
}

function mountGeneralOptions() {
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

function mountTextOptions() {
  return mount(TextOptionsDrawer, {
    props: {
      open: true,
      theme: { editorMargin: 'compact', editorZoom: 16, setMargin: vi.fn(), setZoom: vi.fn() },
      format: {
        editorFont: "'Inter', sans-serif",
        fontOptions: [{ label: 'Inter', family: "'Inter', sans-serif" }],
        setFont: vi.fn(),
      },
      manuscriptFormat: {
        formatId: 'standard',
        formats: [{ id: 'standard', name: 'Standard' }],
        selectFormat: vi.fn(),
      },
    },
  })
}

function mountChat() {
  return mount(LlmPanel, {
    props: {
      chat: {
        input: '',
        messages: [],
        scope: 'section',
        effectiveScope: 'section',
        selectedRoleName: '',
        retrievalError: '',
        send: vi.fn(),
        clear: vi.fn(),
        setRole: vi.fn(),
        buildContextMessages: (input) => [{ role: 'user', content: input || '' }],
      },
      settings: { settings: { model: 'llama3', contextLength: 8192 } },
      manager: {
        tabs: [{ id: 't1', label: 'Assistant' }],
        activeId: 't1',
        selectSession: vi.fn(),
        closeSession: vi.fn(),
        createSession: vi.fn(),
        stopActive: vi.fn(),
      },
      roles: [],
      busy: false,
    },
  })
}

const navItems = [
  { id: 'alpha', title: 'Chapter One', sectionType: 'section', chapterIndex: null, displayTitle: 'Chapter One', page: 1, hidden: false },
  { id: 'bravo', title: 'Chapter Two', sectionType: 'section', chapterIndex: null, displayTitle: 'Chapter Two', page: 1, hidden: false },
]

describe('form field adoption', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('S-170: names every General Options field with its visible label', () => {
    const wrapper = mountGeneralOptions()

    expectNamed(wrapper, 'input:not([type="checkbox"]), select, textarea')

    const visible = wrapper.findAll('label.form-field-label:not(.visually-hidden)')
    expect(visible, 'the drawer lost its visible labels').not.toHaveLength(0)
  })

  it('S-171: names both Text Options selects with their labels', () => {
    const wrapper = mountTextOptions()

    expectNamed(wrapper, 'select')
    expect(wrapper.findAll('label.form-field-label')).toHaveLength(2)
  })

  it('S-172: names the placeholder-only fields with hidden labels', async () => {
    const search = mount(SearchPanel, { props: { visible: true, showReplace: true } })
    expectNamed(search, '.search-input', { hidden: true })
    expect(search.findAll('.search-input').map((input) => input.attributes('placeholder'))).toEqual([
      'Find...',
      'Replace...',
    ])

    const chat = mountChat()
    expectNamed(chat, 'textarea.llm-input', { hidden: true })
    expect(chat.find('textarea.llm-input').attributes('placeholder')).toBeTruthy()

    const prompt = mount(PromptModal, {
      props: { visible: true, title: 'Name', placeholder: 'Enter a name' },
    })
    expectNamed(prompt, '.prompt-input', { hidden: true })
    expect(prompt.find('.prompt-input').attributes('placeholder')).toBe('Enter a name')

    const nav = mount(NavigationDrawer, {
      props: { open: true, activeId: 'bravo', tocItems: navItems },
    })
    await nav.find('[data-nav-id="bravo"] .nav-edit').trigger('click')
    await nextTick()
    expectNamed(nav, '.nav-input', { hidden: true })
  })
})
