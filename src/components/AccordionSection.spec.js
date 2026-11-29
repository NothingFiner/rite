import { describe, it, expect, afterEach } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import AccordionSection from './AccordionSection.vue'

// SPEC.md revision 12, S-161 through S-164. The parent owns which section is
// open. The body stays mounted so revision 11's height transition keeps an
// element to act on.

enableAutoUnmount(afterEach)

const mountSection = (props = {}, slots = {}) =>
  mount(AccordionSection, {
    props: { id: 'general-options-document-info', label: 'Document Info', open: false, ...props },
    slots,
  })

const triggerOf = (wrapper) => {
  const trigger = wrapper.find('.accordion-header')
  expect(trigger.exists(), 'the section rendered no trigger').toBe(true)
  return trigger
}

const bodyOf = (wrapper) => {
  const controlled = triggerOf(wrapper).attributes('aria-controls')
  expect(controlled, 'the trigger names no body').toBeTruthy()
  const body = wrapper.find(`[id="${controlled}"]`)
  expect(body.exists(), 'the controlled body is missing').toBe(true)
  return body
}

describe('AccordionSection', () => {
  it('S-161: renders the label as a trigger whose aria-expanded follows the open prop', () => {
    const open = mountSection({ open: true })
    const openTrigger = triggerOf(open)
    expect(openTrigger.element.tagName).toBe('BUTTON')
    expect(openTrigger.attributes('aria-expanded')).toBe('true')
    expect(openTrigger.text()).toContain('Document Info')

    const closed = mountSection({ open: false })
    expect(triggerOf(closed).attributes('aria-expanded')).toBe('false')
  })

  it('S-162: derives a distinct body id from each section id', () => {
    const Host = defineComponent({
      components: { AccordionSection },
      template: `
        <div>
          <AccordionSection id="group-a-one" label="One" :open="false" />
          <AccordionSection id="group-b-one" label="One" :open="false" />
        </div>
      `,
    })
    const wrapper = mount(Host)

    const controls = wrapper.findAll('.accordion-header').map((trigger) => trigger.attributes('aria-controls'))
    expect(controls, 'the two sections must name two bodies').toHaveLength(2)
    expect(controls[0]).toBeTruthy()
    expect(controls[1]).toBeTruthy()
    expect(controls[0], 'two sections share one body id').not.toBe(controls[1])
    expect(controls[0]).toContain('group-a-one')
    expect(controls[1]).toContain('group-b-one')
  })

  it('S-163: emits toggle on a click and keeps its own open state', async () => {
    const wrapper = mountSection({ open: true })
    const trigger = triggerOf(wrapper)

    await trigger.trigger('click')

    expect(wrapper.emitted('toggle'), 'a click must ask the group to toggle').toHaveLength(1)
    expect(
      triggerOf(wrapper).attributes('aria-expanded'),
      'the section changed its own open state'
    ).toBe('true')
  })

  it('S-164: keeps the slot in the document and marks the body collapsed while closed', () => {
    const closed = mountSection({ open: false }, { default: '<p>Body words</p>' })
    expect(closed.text(), 'the closed body lost its content').toContain('Body words')

    const closedBody = bodyOf(closed)
    expect(closedBody.classes()).toContain('accordion-body')
    expect(closedBody.classes(), 'the closed body is not marked collapsed').toContain('collapsed')
    expect(closedBody.attributes('hidden'), 'the closed body is not hidden').toBeDefined()

    const open = mountSection({ open: true }, { default: '<p>Body words</p>' })
    const openBody = bodyOf(open)
    expect(openBody.text()).toContain('Body words')
    expect(openBody.classes()).not.toContain('collapsed')
    expect(openBody.attributes('hidden')).toBeUndefined()
  })
})
