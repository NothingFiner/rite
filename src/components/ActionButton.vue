<template>
  <span />
</template>

<script setup>
defineProps({
  primary: { type: Boolean, default: false },
  small: { type: Boolean, default: false },
  type: { type: String, default: 'button' },
})
</script>
