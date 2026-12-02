// The action button is the element itself, so a case here clicks it and reads
// its attributes. The component renders one button with the revision 9 kind
// classes, plus two booleans that choose the primary ink and the dense size.
// SPEC.md revision 14, S-174 through S-178.

import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import ActionButton from './ActionButton.vue'

/// The failure a stub should produce is a missing button, not a test-utils
/// exception, so every case reads the count before it reads the element.
const buttonOf = (wrapper) => {
  const buttons = wrapper.findAll('button')
  expect(buttons).toHaveLength(1)
  return buttons[0]
}

describe('the action button', () => {
  it('S-174: renders one native button with the bordered class and the caller’s classes', () => {
    const wrapper = mount(ActionButton, {
      attrs: { class: 'llm-send-btn' },
      slots: { default: 'Send' },
    })

    const button = buttonOf(wrapper)
    const classes = button.classes()
    expect(classes).toContain('action-button')
    expect(classes).toContain('control-bordered')
    expect(classes, 'the caller’s own class was dropped').toContain('llm-send-btn')
    expect(button.text()).toBe('Send')
  })

  it('S-175: defaults its type to button and takes the type the caller names', () => {
    expect(buttonOf(mount(ActionButton)).attributes('type')).toBe('button')

    const submit = mount(ActionButton, { props: { type: 'submit' } })
    expect(buttonOf(submit).attributes('type')).toBe('submit')
  })

  it('S-176: marks only the primary variant with the primary class', () => {
    const primary = buttonOf(mount(ActionButton, { props: { primary: true } }))
    expect(primary.classes()).toContain('is-primary')
    expect(primary.classes()).toContain('control-bordered')

    const plain = buttonOf(mount(ActionButton))
    expect(plain.classes()).not.toContain('is-primary')
  })

  it('S-177: marks only the small size with the small control class', () => {
    const small = buttonOf(mount(ActionButton, { props: { small: true } }))
    expect(small.classes()).toContain('control-sm')
    expect(small.classes()).toContain('control-bordered')

    const regular = buttonOf(mount(ActionButton))
    expect(regular.classes()).not.toContain('control-sm')
  })

  it('S-178: hands disabled, pressed, title, tab index and the click handler to the button', () => {
    const disabled = mount(ActionButton, {
      attrs: { disabled: true, 'aria-pressed': 'true', title: 'Bold (Cmd+B)', tabindex: '-1' },
      slots: { default: 'B' },
    })

    const button = buttonOf(disabled)
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(button.attributes('title')).toBe('Bold (Cmd+B)')
    expect(button.attributes('tabindex')).toBe('-1')

    // The listener is read on a live button. test-utils will not dispatch a
    // click at a disabled element, so both assertions on one mount would ask
    // for two opposite things.
    const onClick = vi.fn()
    const live = mount(ActionButton, { attrs: { onClick }, slots: { default: 'B' } })
    buttonOf(live).trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
