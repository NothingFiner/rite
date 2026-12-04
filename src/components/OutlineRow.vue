<template>
  <span />
</template>

<script setup>
// Stub for SPEC.md revision 16. The implementer fills the template in.
// The props and the slot names are the contract the tests read.
defineOptions({ inheritAttrs: false })

defineProps({
  level: { type: Number, default: 0 },
  strong: { type: Boolean, default: false },
  current: { type: Boolean, default: false },
  page: { type: Number, default: null },
})
</script>
