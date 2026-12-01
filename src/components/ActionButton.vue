<template>
  <button
    class="action-button control-bordered"
    :class="{ 'is-primary': primary, 'control-sm': small }"
    :type="type"
    v-bind="$attrs"
  >
    <slot />
  </button>
</template>

<script setup>
defineOptions({ inheritAttrs: false })

defineProps({
  primary: { type: Boolean, default: false },
  small: { type: Boolean, default: false },
  type: { type: String, default: 'button' },
})
</script>
