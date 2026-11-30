<template>
  <div class="form-field">
    <label :for="id" class="form-field-label" :class="{ 'visually-hidden': hideLabel, [labelClass]: labelClass }">
      {{ label }}
    </label>
    <p v-if="hint" :id="`${id}-hint`" class="form-field-hint">{{ hint }}</p>
    <p v-if="error" :id="`${id}-error`" class="form-field-error">{{ error }}</p>
    <slot :id="id" :describedBy="describedBy" :invalid="invalid"></slot>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  hideLabel: { type: Boolean, default: false },
  // Extra classes for the visible label, for hosts with their own label
  // styling (the drawers keep their drawer-label grammar through it).
  labelClass: { type: String, default: '' },
  hint: { type: String, default: '' },
  error: { type: String, default: '' },
})

// Undefined, never an empty string: Vue omits the aria attribute when its
// value is undefined, so the control carries it only when a descriptor exists.
const describedBy = computed(() => {
  const descriptorIds = []
  if (props.hint) descriptorIds.push(`${props.id}-hint`)
  if (props.error) descriptorIds.push(`${props.id}-error`)
  return descriptorIds.length === 0 ? undefined : descriptorIds.join(' ')
})

const invalid = computed(() => (props.error ? true : undefined))
</script>
