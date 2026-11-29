<template>
  <div class="accordion-section"></div>
</template>

<script setup>
defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  open: { type: Boolean, default: false },
})

defineEmits(['toggle'])
</script>
