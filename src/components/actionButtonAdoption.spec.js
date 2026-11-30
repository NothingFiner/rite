// The adoption half of revision 14 (SPEC.md S-179).
//
// Defining the component is not the change. Each of the six components that
// draw a bordered action has to draw it through the component, so the class has
// one author. A copy that stays hand-written is the failure this asserts.

import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { reactive } from 'vue'
import ActivityBar from './ActivityBar.vue'
import LlmPanel from './LlmPanel.vue'
import NavigationDrawer from './NavigationDrawer.vue'
import ReferenceEntryView from './ReferenceEntryView.vue'
import ReferencesNavDrawer from './ReferencesNavDrawer.vue'
import TextOptionsDrawer from './TextOptionsDrawer.vue'
import { doc, section } from '../composables/outlineFixtures.js'

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn(async () => null) }))

const entry = {
  id: 'r1',
  kind: 'character',
  name: 'Izildar Qualen',
  definition: '',
  aliases: [],
  tags: [],
  facts: [],
  includedSections: [],
  excludedSections: [],
}

const chat = {
  input: 'Draft the next scene',
  messages: [],
  scope: 'section',
  effectiveScope: 'section',
  selectedRoleName: '',
  retrievalError: '',
  send: vi.fn(),
  clear: vi.fn(),
  setRole: vi.fn(),
  buildContextMessages: (text) => [{ role: 'user', content: text }],
}

const manager = {
  tabs: [{ id: 't1', label: 'Assistant' }],
  activeId: 't1',
  selectSession: vi.fn(),
  closeSession: vi.fn(),
  createSession: vi.fn(),
  stopActive: vi.fn(),
}

const surfaces = () => ({
  activity: mount(ActivityBar, { props: { viewMode: 'editor', cursorActive: true } }),
  navigation: mount(NavigationDrawer, {
    props: {
      open: true,
      expanded: true,
      tocItems: [{ id: 'c1', title: 'Chapter One', kind: 'chapter', sectionType: 'chapter' }],
    },
  }),
  textOptions: mount(TextOptionsDrawer, {
    props: {
      open: true,
      theme: { editorMargin: 'compact', editorZoom: 16 },
      format: { editorFont: 'serif' },
      manuscriptFormat: { formatId: 'standard', formats: [{ id: 'standard', name: 'Standard' }] },
    },
  }),
  assistant: mount(LlmPanel, {
    props: { chat, manager, settings: { settings: { model: 'llama3' } } },
  }),
  referencesDrawer: mount(ReferencesNavDrawer, {
    props: {
      store: reactive({
        doc: reactive(doc([section('c1', 'Chapter One', 'chapter')])),
        notes: { overview: '', sections: {}, orphaned: '' },
      }),
      selectedId: 'overview',
      surface: 'characters',
      references: { entries: [] },
    },
  }),
  referenceEntry: mount(ReferenceEntryView, { props: { entry, mentions: [] } }),
})

describe('every bordered action comes from the component', () => {
  it('S-179: draws each component’s bordered buttons through the action button', () => {
    for (const [name, wrapper] of Object.entries(surfaces())) {
      const bordered = wrapper.findAll('button.control-bordered')
      expect(bordered.length, `${name} draws no bordered control at all`).toBeGreaterThan(0)

      const handWritten = bordered
        .filter((button) => !button.classes().includes('action-button'))
        .map((button) => button.attributes('class'))
      expect(handWritten, `${name} still hand-writes a bordered control`).toEqual([])
    }
  })
})
