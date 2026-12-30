<template>
  <button
    type="button"
    class="outline-row control-row"
    :class="{ 'is-level-1': level === 1, 'is-strong': strong, 'is-current': current }"
  >
    <span class="outline-row-title"><slot /></span>
    <span v-if="$slots.trailing" data-slot="trailing"><slot name="trailing" /></span>
    <!-- page 0 is a real page, so the check is against null, not truthiness. -->
    <span v-if="page != null" class="outline-row-page">{{ page }}</span>
  </button>
</template>

<script setup>
// Display row: the caller picks level, strong, current and page. The default
// slot is the title, so the caller owns the words and the trailing content.
defineProps({
  level: { type: Number, default: 0 },
  strong: { type: Boolean, default: false },
  current: { type: Boolean, default: false },
  page: { type: Number, default: null },
})
</script>

<style scoped>
/* The row states its own weight: a parent li may carry 600, and an indented
   section would inherit it. */
.outline-row {
  font-weight: 400;
}

/* The page prints alone (SPEC trap 7): the number carries no label, and both
   lists read this span's text. */
.outline-row-page {
  font-size: 11px;
  color: var(--text-secondary);
  white-space: nowrap;
  margin-left: 8px;
}

.outline-row.is-level-1 {
  /* 18px total, the indent the References row shipped with. The chapter row
     keeps the 8px box padding, so a section sits 10px further in. */
  padding-left: 18px;
}

.outline-row.is-strong {
  font-weight: 600;
}

.outline-row.is-current {
  background: var(--control-active-bg);
  color: var(--control-text-active);
  box-shadow: inset 2px 0 0 var(--control-text-active);
}
</style>
