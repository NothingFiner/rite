<template>
  <div class="accordion-section">
    <button
      class="accordion-header"
      :aria-expanded="open"
      :aria-controls="bodyId"
      @click="emit('toggle')"
    >
      <span>{{ label }}</span>
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        :class="{ rotated: open }"
      >
        <polyline points="6 9 12 15 18 9" />
      </svg>
    </button>
    <!-- The body persists while closed so the slot content stays in the
         document for aria-controls. The shared idiom is explained in
         GeneralOptionsDrawer.vue. -->
    <div
      :id="bodyId"
      class="accordion-body"
      :class="{ collapsed: !open }"
      style="display: grid !important"
      :hidden="!open"
    >
      <div class="accordion-inner">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle'])

// Distinct per id so two same-labelled sections in one group never share a
// body (S-162).
const bodyId = computed(() => props.id + '-body')
</script>

<style scoped>
.accordion-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 0;
  background: transparent;
  border: none;
  border-bottom: 1px solid var(--bg-glass-border);
  color: var(--text-primary);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  user-select: none;
}

.accordion-header:hover {
  background: var(--hover-bg);
}

.accordion-header svg {
  transition: transform 0.2s ease;
  color: var(--text-secondary);
}

.accordion-header svg.rotated {
  transform: rotate(180deg);
}

.accordion-body {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows 0.25s ease, visibility 0.25s ease;
}

.accordion-body.collapsed {
  grid-template-rows: 0fr;
  visibility: hidden;
}

.accordion-inner {
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 0 12px;
}
</style>
