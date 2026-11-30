import { describe, it, expect, afterEach } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { defineComponent } from 'vue'
import FormField from './FormField.vue'

// SPEC.md revision 13, S-166 through S-169. The wrapper owns the name and the
// description. The control stays in the component that renders it, so the
// tests use a host slot the way a real caller does.

enableAutoUnmount(afterEach)

const Host = defineComponent({
  components: { FormField },
  props: { field: { type: Object, required: true } },
  template: `
    <FormField v-bind="field">
      <template #default="{ id, describedBy, invalid }">
        <input
          :id="id"
          :aria-describedby="describedBy"
          :aria-invalid="invalid"
          placeholder="Words"
          data-control
        />
      </template>
    </FormField>
  `,
})

const mountField = (field) => mount(Host, { props: { field } })
const control = (wrapper) => wrapper.find('[data-control]')
const label = (wrapper) => wrapper.find('label')

describe('FormField', () => {
  it('S-166: renders its label bound to the id it hands the control', () => {
    const wrapper = mountField({ id: 'doc-title', label: 'Title' })

    expect(label(wrapper).exists(), 'the field rendered no label').toBe(true)
    expect(label(wrapper).attributes('for')).toBe('doc-title')
    expect(label(wrapper).text()).toBe('Title')
    expect(control(wrapper).attributes('id')).toBe('doc-title')
  })

  it('S-167: describes the control with the hint and error that exist', () => {
    const described = mountField({
      id: 'doc-title',
      label: 'Title',
      hint: 'Up to 60 characters',
      error: 'A title is required',
    })

    expect(control(described).attributes('aria-describedby')).toBe('doc-title-hint doc-title-error')
    const hint = described.find('#doc-title-hint')
    expect(hint.exists(), 'the referenced hint element is missing').toBe(true)
    expect(hint.text()).toBe('Up to 60 characters')
    const error = described.find('#doc-title-error')
    expect(error.exists(), 'the referenced error element is missing').toBe(true)
    expect(error.text()).toBe('A title is required')

    const bare = mountField({ id: 'doc-author', label: 'Author' })
    expect(
      control(bare).attributes('aria-describedby'),
      'a field with no hint and no error still describes itself'
    ).toBeUndefined()
  })

  it('S-168: marks the control invalid while an error is present', () => {
    const invalid = mountField({ id: 'doc-title', label: 'Title', error: 'Required' })
    expect(control(invalid).attributes('aria-invalid')).toBe('true')

    const valid = mountField({ id: 'doc-title', label: 'Title' })
    expect(control(valid).attributes('aria-invalid'), 'a clean field is marked invalid').not.toBe('true')
  })

  it('S-169: hides the label visually but keeps it in the tree', () => {
    const wrapper = mountField({ id: 'search-find', label: 'Find', hideLabel: true })

    expect(label(wrapper).exists(), 'the hidden label left the document').toBe(true)
    expect(label(wrapper).classes(), 'the hidden label is still visible').toContain('visually-hidden')
    expect(label(wrapper).attributes('for')).toBe('search-find')
    expect(control(wrapper).attributes('placeholder')).toBe('Words')
  })
})
