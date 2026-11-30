<template>
  <div class="drawer left" :class="{ open }">
    <div class="drawer-content">
      <div class="general-options">
        <h3 class="drawer-heading">General Options</h3>

        <!-- Chapter Naming accordion — replaces the old 6-level Heading
             Options. Sections are flat now, so there is one auto-numbered kind
             (Chapter) whose prefix word + numbering scheme are configured here.
             The number itself is render-derived (position among Chapter-type
             sections), so it is never stored or entered. -->
        <button
          class="accordion-header"
          :class="{ active: openSectionId === 'chapter-naming' }"
          :aria-expanded="openSectionId === 'chapter-naming'"
          aria-controls="general-options-chapter-naming"
          @click="toggleSection('chapter-naming')"
        >
          <span>Chapter Naming</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="{ rotated: openSectionId === 'chapter-naming' }">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
        <!-- The live collapsed-state signal is the hidden attribute, read live by
     the unit layer. The author display: grid !important must outrank the UA
     [hidden] rule, which WebKit ships as !important. Collapse animates
     grid-template-rows and visibility, never display. -->
        <div
          id="general-options-chapter-naming"
          class="accordion-body"
          :class="{ collapsed: openSectionId !== 'chapter-naming' }"
          style="display: grid !important"
          :hidden="openSectionId !== 'chapter-naming'"
        >
          <div class="accordion-inner">
              <label class="drawer-label">Prefix</label>
              <input
                class="drawer-input"
                :value="sectionFormat.sectionFormat.prefix"
                @input="e => sectionFormat.setFormat({ prefix: e.target.value })"
              />
              <label class="drawer-label">Numbering</label>
              <select
                class="drawer-input"
                :value="sectionFormat.sectionFormat.numbering"
                @change="e => sectionFormat.setFormat({ numbering: e.target.value })"
              >
                <option value="arabic">Arabic (1, 2, 3)</option>
                <option value="roman">Roman (I, II, III)</option>
              </select>
              <div class="drawer-preview">
                <span class="drawer-label">Preview</span>
                <div class="preview-text">{{ previewTitle }}</div>
              </div>
          </div>
        </div>

        <!-- Document Info accordion -->
        <button
          class="accordion-header"
          :class="{ active: openSectionId === 'document-info' }"
          :aria-expanded="openSectionId === 'document-info'"
          aria-controls="general-options-document-info"
          @click="toggleSection('document-info')"
        >
          <span>Document Info</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="{ rotated: openSectionId === 'document-info' }">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
        <div
          id="general-options-document-info"
          class="accordion-body"
          :class="{ collapsed: openSectionId !== 'document-info' }"
          style="display: grid !important"
          :hidden="openSectionId !== 'document-info'"
        >
          <div class="accordion-inner">
              <label class="drawer-label">Title</label>
              <input class="drawer-input" :value="store.doc?.title || ''" @input="e => { store.doc.title = e.target.value; store.markModified() }" />
              <label class="drawer-label">Author</label>
              <input class="drawer-input" :value="store.doc?.author || ''" @input="e => { store.doc.author = e.target.value; store.markModified() }" />
              <label class="drawer-label">Contact Info</label>
              <textarea class="drawer-textarea" :value="store.doc?.authorContact || ''" @input="e => { store.doc.authorContact = e.target.value; store.markModified() }" rows="4" />
              <div class="drawer-check">
                <input id="toc" type="checkbox" :checked="store.doc?.hasTOC" @change="e => { store.doc.hasTOC = e.target.checked; store.markModified() }" />
                <label for="toc">Table of Contents</label>
              </div>
          </div>
        </div>

        <!-- AI Assistant accordion — BYOK provider config. Endpoint + model +
             optional API key for any OpenAI-compatible server (Ollama local,
             Ollama Cloud, etc.). Bound to the useLlmSettings singleton so the
             Assistant panel sees changes immediately. -->
        <button
          class="accordion-header"
          :class="{ active: openSectionId === 'ai-assistant' }"
          :aria-expanded="openSectionId === 'ai-assistant'"
          aria-controls="general-options-ai-assistant"
          @click="toggleSection('ai-assistant')"
        >
          <span>AI Assistant</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="{ rotated: openSectionId === 'ai-assistant' }">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
        <div
          id="general-options-ai-assistant"
          class="accordion-body"
          :class="{ collapsed: openSectionId !== 'ai-assistant' }"
          style="display: grid !important"
          :hidden="openSectionId !== 'ai-assistant'"
        >
          <div class="accordion-inner">
              <label class="drawer-label">Endpoint</label>
              <input
                class="drawer-input"
                :value="llmSettings.settings.endpoint"
                @input="e => llmSettings.setSettings({ endpoint: e.target.value })"
                placeholder="http://localhost:11434"
              />

              <label class="drawer-label">
                Model
                <button class="ai-refresh-btn" @click="fetchModelList" :disabled="modelsLoading" title="Refresh model list">
                  {{ modelsLoading ? '…' : '↻' }}
                </button>
              </label>
              <select
                class="drawer-input"
                :value="llmSettings.settings.model"
                @change="e => llmSettings.setModel(e.target.value)"
              >
                <option value="" disabled>Choose a model…</option>
                <option v-for="name in modelList" :key="name" :value="name">{{ name }}</option>
              </select>
              <p v-if="modelsError" class="ai-error">{{ modelsError }}</p>

              <!-- Embeddings (RAG retrieval, Phase 4) use their own endpoint and
                   key, separate from chat. Ollama Cloud hosts only chat models,
                   so a writer on Cloud for chat runs a local Ollama for
                   embeddings models. Defaults: local Ollama, no key. -->
              <label class="drawer-label">Embeddings endpoint</label>
              <input
                class="drawer-input"
                :value="llmSettings.settings.embeddingsEndpoint"
                @input="e => llmSettings.setSettings({ embeddingsEndpoint: e.target.value })"
                placeholder="http://localhost:11434"
              />
              <label class="drawer-label">Embeddings API key (optional — empty for local Ollama)</label>
              <input
                class="drawer-input"
                type="password"
                :value="llmSettings.settings.embeddingsApiKey"
                @input="e => llmSettings.setSettings({ embeddingsApiKey: e.target.value })"
                placeholder="Empty for local Ollama"
              />
              <label class="drawer-label">Embeddings model</label>
              <input
                class="drawer-input"
                :value="llmSettings.settings.embeddingsModel"
                @input="e => llmSettings.setSettings({ embeddingsModel: e.target.value })"
                placeholder="nomic-embed-text"
              />
              <p class="ai-context-hint">
                Turns manuscript passages into vectors so the assistant can read only
                the parts relevant to a question (Phase 4). Ollama Cloud doesn't host
                embeddings models — point the endpoint above at a local Ollama and
                pull the model there (e.g. ollama pull nomic-embed-text). Test it
                below before relying on it.
              </p>
              <button class="ai-test-btn" @click="testEmbeddings" :disabled="testingEmbeddings">
                {{ testingEmbeddings ? 'Testing…' : 'Test embeddings' }}
              </button>
              <p v-if="embeddingsTestResult" class="ai-test-result" :class="{ ok: embeddingsTestOk }">
                {{ embeddingsTestResult }}
              </p>

              <!-- Manuscript index opt-in (Phase 4.3). When on, a background job
                   re-chunks and re-embeds the manuscript ~1.5s after each edit,
                   keeping Rust's in-memory vector store current. Phase 4.4 feeds
                   the assistant only the relevant passages instead of the whole
                   manuscript. Off by default: a writer without a local Ollama
                   isn't peppered with failing embedding calls. The status line
                   below makes the index observable before retrieval is wired
                   in. Toggling on triggers an immediate full build. -->
              <div class="drawer-check">
                <input
                  id="embeddings-enabled"
                  type="checkbox"
                  :checked="llmSettings.settings.embeddingsEnabled"
                  @change="e => llmSettings.setSettings({ embeddingsEnabled: e.target.checked })"
                />
                <label for="embeddings-enabled">Enable manuscript index for document-aware chat</label>
              </div>
              <p class="ai-context-hint index-status" :class="indexStatusClass">
                {{ indexStatusText }}
              </p>

              <!-- Manuscript summaries (Phase 4.8). Generates a 2–3 sentence neutral
                   recap per section and stores them in the durable sidecar, one
                   LLM call each, user-triggered. The Summaries Feedback Target
                   injects a compact semantic grasp of the book as context.
                   Reading is free, generating costs tokens. Mirrors the
                   embeddings index-status block above. Generate covers every
                   section. Refresh stale covers only sections whose text
                   changed since their recap. Buttons disable while a generation
                   loop is in flight. -->
              <div class="drawer-check summaries-control">
                <span class="summaries-label">Manuscript summaries</span>
                <div class="summaries-buttons">
                  <button
                    class="ai-test-btn"
                    :disabled="!summaries || summaries.summariesBusy"
                    @click="summaries && summaries.generateSummaries()"
                  >
                    {{ summaries && summaries.summaryStatus === 'generating' ? 'Generating…' : 'Generate summaries' }}
                  </button>
                  <button
                    class="ai-test-btn"
                    :disabled="!summaries || summaries.summariesBusy"
                    @click="summaries && summaries.refreshStaleSummaries()"
                  >
                    Refresh stale
                  </button>
                </div>
                <p class="ai-context-hint index-status" :class="summaryStatusClass">
                  {{ summaryStatusText }}
                </p>
              </div>

              <label class="drawer-label">API Key (optional — required for Ollama Cloud)</label>
              <input
                class="drawer-input"
                type="password"
                :value="llmSettings.settings.apiKey"
                @input="e => llmSettings.setSettings({ apiKey: e.target.value })"
                placeholder="Empty for local Ollama"
              />

              <label class="drawer-label">Temperature (0–1, blank = server default)</label>
              <input
                class="drawer-input"
                type="number"
                min="0"
                max="1"
                step="0.1"
                :value="llmSettings.settings.temperature ?? ''"
                @input="e => {
                  const v = e.target.value
                  llmSettings.setSettings({ temperature: v === '' ? null : Number(v) })
                }"
              />

              <label class="drawer-label">Context length (tokens — used for the panel's usage readout)</label>
              <input
                class="drawer-input"
                type="number"
                min="512"
                step="512"
                :value="llmSettings.settings.contextLength"
                @input="e => {
                  const v = Number(e.target.value)
                  // Empty/non-numeric input falls back to the default rather than
                  // persisting NaN or 0 (which would make the readout divide-by-zero
                  // or show a nonsensical window).
                  llmSettings.setSettings({ contextLength: v >= 512 ? v : 8192 })
                }"
              />
              <p class="ai-context-hint">
                The model's context window can't be auto-detected from the server, so
                set it here. The Assistant panel shows how much of it your assembled
                request consumes. 8192 fits common local models; raise it for a
                larger-context model.
              </p>

              <button class="ai-test-btn" @click="testConnection" :disabled="testingConnection">
                {{ testingConnection ? 'Testing…' : 'Test connection' }}
              </button>
              <p v-if="testResult" class="ai-test-result" :class="{ ok: testOk }">
                {{ testResult }}
              </p>
          </div>
        </div>

        <!-- Roles accordion (Phase 4.5) — manage user-authored personas.
             Built-in roles (●) are read-only here; custom roles (◆) can be
             edited or deleted. "copy" forks a built-in into an editable user
             role (saving with the built-in's exact name creates an override).
             The Prompt body field edits only the persona — the shared
             analytical-only base rules are composed on top by Rust and are
             never shown or editable here. -->
        <button
          class="accordion-header"
          :class="{ active: openSectionId === 'roles' }"
          :aria-expanded="openSectionId === 'roles'"
          aria-controls="general-options-roles"
          @click="toggleSection('roles')"
        >
          <span>Roles</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="{ rotated: openSectionId === 'roles' }">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
        <div
          id="general-options-roles"
          class="accordion-body"
          :class="{ collapsed: openSectionId !== 'roles' }"
          style="display: grid !important"
          :hidden="openSectionId !== 'roles'"
        >
          <div class="accordion-inner">
              <ul class="role-list">
                <li v-for="role in roles.roles" :key="role.name" class="role-row">
                  <span class="role-name">
                    <span class="role-badge" :class="{ builtin: role.isBuiltIn }" :title="role.isBuiltIn ? 'Built-in' : 'Custom'">{{ role.isBuiltIn ? '●' : '◆' }}</span>
                    {{ role.name }}
                  </span>
                  <span class="role-actions">
                    <button v-if="role.isBuiltIn" class="role-mini-btn" @click="roles.copyToCustom(role)" title="Copy to a custom role">copy</button>
                    <template v-else>
                      <button class="role-mini-btn" @click="roles.startEdit(role)" title="Edit">edit</button>
                      <button class="role-mini-btn danger" @click="roles.remove(role)" title="Delete">delete</button>
                    </template>
                  </span>
                </li>
              </ul>
              <button class="ai-test-btn" @click="roles.startNew" :disabled="roles.isCreating || roles.editing">+ New role</button>

              <div v-if="roles.isCreating || roles.editing" class="role-editor">
                <label class="drawer-label">
                  {{ roles.isCreating ? 'New role' : 'Editing: ' + roles.editing.name }}
                </label>
                <input class="drawer-input" :value="roles.draftName" @input="e => roles.draftName = e.target.value" placeholder="Role name" />
                <label class="drawer-label">Description</label>
                <input class="drawer-input" :value="roles.draftDescription" @input="e => roles.draftDescription = e.target.value" placeholder="One-line description" />
                <label class="drawer-label">Prompt body</label>
                <textarea class="drawer-textarea" :value="roles.draftBody" @input="e => roles.draftBody = e.target.value" rows="8" placeholder="You are a…"></textarea>
                <p class="ai-context-hint">The shared analytical-only rules (never write prose into the doc) are always applied on top — you only edit this role's persona.</p>
                <p v-if="roles.roleError" class="ai-test-result">{{ roles.roleError }}</p>
                <div class="role-editor-actions">
                  <button class="ai-test-btn" @click="roles.save" :disabled="roles.roleSaving">{{ roles.roleSaving ? 'Saving…' : 'Save' }}</button>
                  <button class="ai-test-btn ghost" @click="roles.cancelEdit">Cancel</button>
                  <button v-if="!roles.isCreating && roles.editing" class="ai-test-btn danger" @click="roles.remove(roles.editing)">Delete</button>
                </div>
              </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { fetchModels } from '../composables/useLlmModels.js'
import { useRoles } from '../composables/useRoles.js'

// Receives the document store, the section-format composable, and the
// llm-settings composable as props and drives them directly. These are
// app-specific config panels coupled to the preference composables by nature,
// so the coupling is honest; keeping it behind emits would be plumbing for no
// reuse benefit. Accordion expansion state is local — nothing else reads it.
const props = defineProps({
  open: { type: Boolean, default: false },
  store: { type: Object, required: true },
  sectionFormat: { type: Object, required: true },
  llmSettings: { type: Object, required: true },
  // The useRetrieval composable (reactive) from App.vue — exposes
  // `reembedStatus` / `reembedReport` / `reembedError` for the index-status
  // readout. May be absent in contexts that don't wire retrieval, so it is
  // optional and the status computed guards against that.
  retrieval: { type: Object, default: null },
  // The useSummaries composable (reactive) from App.vue (Phase 4.8) — exposes
  // `summaryStatus` / `summaryProgress` / `summaryError` / `summariesBusy` for
  // the summaries-status readout, and `generateSummaries()` / `refreshStaleSummaries()`
  // for the buttons. Optional + guarded like `retrieval`.
  summaries: { type: Object, default: null },
  // The reactive useChatManager from App.vue — owns the merged role list
  // (`roles`) + `refreshRoles()`. The Roles accordion's editor (useRoles)
  // reads the list from it and calls `refreshRoles()` after a save/delete so
  // the Assistant role selector updates live.
  chatManager: { type: Object, required: true },
})

// At most one accordion section is open at a time (SPEC.md S-146). Null
// closes every section.
const openSectionId = ref('chapter-naming')
const toggleSection = (sectionId) => {
  openSectionId.value = openSectionId.value === sectionId ? null : sectionId
}

// Role editor (Phase 4.5). Wrapped in `reactive()` so its nested refs
// (`draftName` / `isCreating` / `roles` / …) auto-unwrap in the template — the
// same pattern App.vue uses for every composable. Reads the list + refresh hook
// off the reactive `chatManager` prop.
const roles = reactive(useRoles(props.chatManager))

// Live preview of how the configured prefix + numbering render for a chapter
// with a sample subtitle. formatChapter(3) yields e.g. "Chapter 3: ".
const previewTitle = computed(() => {
  const prefix = props.sectionFormat.formatChapter(3)
  return prefix + 'The Arrival'
})

// Index-status readout for the manuscript index (Phase 4.3). Maps the four
// `reembedStatus` states to a one-line, human-readable status, pulling the
// "ready" counts from the last `ReembedReport`. Reactive through
// `props.retrieval` — App.vue wraps useRetrieval in `reactive()`, so its ref
// members (`reembedStatus` / `reembedReport` / `reembedError`) auto-unwrap and
// the computed re-evaluates as they change. When indexing is off (or the
// composable isn't wired), the line just reads "Index: off".
const indexStatusText = computed(() => {
  const retrieval = props.retrieval
  if (!retrieval || !props.llmSettings.settings.embeddingsEnabled) return 'Index: off'
  switch (retrieval.reembedStatus) {
    case 'indexing':
      return 'Indexing…'
    case 'error':
      return 'Index error: ' + (retrieval.reembedError || 'unknown')
    case 'ready': {
      const report = retrieval.reembedReport
      if (!report) return 'Index: up to date'
      return `Index: ${report.chunksTotal} chunks · ${report.sectionsEmbedded} sections · up to date`
    }
    default:
      return 'Index: off'
  }
})

// Color cue for the status line: green when ready, red on error, neutral
// otherwise (off / indexing). Reuses `.ai-context-hint` as the base style and
// only overrides the color via these classes.
const indexStatusClass = computed(() => {
  const retrieval = props.retrieval
  if (!retrieval) return ''
  if (retrieval.reembedStatus === 'error') return 'is-error'
  if (retrieval.reembedStatus === 'ready') return 'is-ok'
  return ''
})

// Summaries-status readout (Phase 4.8). Mirrors the index-status readout above.
// Maps `summaryStatus` to a one-line "N/M sections summarized, K stale" using
// `summaryProgress` ({ done, total, stale }). Reactive through `props.summaries`
// — App.vue wraps useSummaries in `reactive()`, so its ref members auto-unwrap.
// When the composable isn't wired, the line reads "Summaries: off".
const summaryStatusText = computed(() => {
  const summaries = props.summaries
  if (!summaries) return 'Summaries: off'
  const { done, total, stale } = summaries.summaryProgress || { done: 0, total: 0, stale: 0 }
  switch (summaries.summaryStatus) {
    case 'generating':
      return `Generating… ${done}/${total} sections`
    case 'error':
      return 'Summary error: ' + (summaries.summaryError || 'unknown')
    case 'ready':
      return `${done}/${total} sections summarized, ${stale} stale`
    default:
      // 'idle' — show the counts anyway (summaries may exist from a prior
      // session, loaded from the sidecar) so the writer sees what they have.
      return total > 0 ? `${done}/${total} sections summarized, ${stale} stale` : 'Summaries: none yet'
  }
})

const summaryStatusClass = computed(() => {
  const summaries = props.summaries
  if (!summaries) return ''
  if (summaries.summaryStatus === 'error') return 'is-error'
  if (summaries.summaryStatus === 'ready') return 'is-ok'
  return ''
})

// --- AI Assistant model discovery + test connection ---

const modelList = ref([])
const modelsLoading = ref(false)
const modelsError = ref('')
const testingConnection = ref(false)
const testResult = ref('')
const testOk = ref(false)
const testingEmbeddings = ref(false)
const embeddingsTestResult = ref('')
const embeddingsTestOk = ref(false)

async function fetchModelList() {
  modelsLoading.value = true
  modelsError.value = ''
  try {
    modelList.value = await fetchModels({
      endpoint: props.llmSettings.settings.endpoint,
      apiKey: props.llmSettings.settings.apiKey,
    })
  } catch (e) {
    modelsError.value = typeof e === 'string' ? e : String(e)
    modelList.value = []
  } finally {
    modelsLoading.value = false
  }
}

async function testConnection() {
  testingConnection.value = true
  testResult.value = ''
  testOk.value = false
  try {
    // Test connection by fetching the model list — this validates the endpoint
    // + auth WITHOUT requiring a model to be selected first (a chat completion
    // needs a model name, but the models endpoint just lists what's available).
    // Also refreshes the <select> so a successful test immediately populates
    // the model picker.
    const models = await fetchModels({
      endpoint: props.llmSettings.settings.endpoint,
      apiKey: props.llmSettings.settings.apiKey,
    })
    modelList.value = models
    testResult.value = `✓ connected (${models.length} model${models.length === 1 ? '' : 's'})`
    testOk.value = true
  } catch (e) {
    testResult.value = '✗ ' + (typeof e === 'string' ? e : String(e))
    testOk.value = false
  } finally {
    testingConnection.value = false
  }
}

async function testEmbeddings() {
  testingEmbeddings.value = true
  embeddingsTestResult.value = ''
  embeddingsTestOk.value = false
  try {
    // Embed a one-word probe with the configured embeddings model. Unlike the
    // chat "Test connection" (which only lists models — no model needed), this
    // actually RUNS the embeddings model, so it confirms the model is pulled
    // AND the endpoint serves embeddings before Phase 4.3/4.4 rely on it. The
    // returned vector's length is the model's embedding dimension (e.g. 768 for
    // nomic-embed-text), which is useful to see.
    //
    // Uses the SEPARATE embeddings endpoint/key (not the chat endpoint/key):
    // a writer on Ollama Cloud for chat runs a local Ollama for embeddings,
    // since Cloud doesn't host embeddings models.
    const vectors = await invoke('embed_texts', {
      endpoint: props.llmSettings.settings.embeddingsEndpoint,
      apiKey: props.llmSettings.settings.embeddingsApiKey,
      model: props.llmSettings.settings.embeddingsModel,
      texts: ['probe'],
    })
    embeddingsTestResult.value = `✓ embeddings OK (${vectors[0].length}-dim)`
    embeddingsTestOk.value = true
  } catch (e) {
    embeddingsTestResult.value = '✗ ' + (typeof e === 'string' ? e : String(e))
    embeddingsTestOk.value = false
  } finally {
    testingEmbeddings.value = false
  }
}

// Fetch the model list when the AI Assistant accordion first opens, so the
// <select> is populated without an extra click.
watch(
  () => openSectionId.value === 'ai-assistant',
  (isOpen) => {
    if (isOpen && modelList.value.length === 0 && !modelsError.value) {
      fetchModelList()
    }
  },
)
</script>

<style scoped>
/* Base drawer shell — duplicated per drawer component by convention (see
   NavigationDrawer.vue); scoped styles only reach this component's template. */
.drawer {
  position: fixed;
  top: 38px;
  bottom: 36px;
  width: 260px;
  /* S-018: a closed drawer keeps its slide animation but leaves the tab
     order — visibility flips to hidden 0.25s AFTER the close starts (the
     slide stays on screen) and back to visible instantly on open. Keep the
     values identical to App.vue's .drawer base rule (its scoped rule also
     reaches this component's root element). */
  visibility: hidden;
  transition: transform 0.25s ease, visibility 0s linear 0.25s;
  z-index: 25;
}

.drawer.left {
  left: 48px;
  transform: translateX(-100%);
}

.drawer.left.open {
  transform: translateX(0);
  /* S-018: open state — visible immediately, no visibility delay. */
  visibility: visible;
  transition: transform 0.25s ease, visibility 0s;
}

.drawer-content {
  height: 100%;
  overflow-y: auto;
  padding: 16px;
  background: var(--glass-bg);
  backdrop-filter: blur(20px) saturate(160%);
  -webkit-backdrop-filter: blur(20px) saturate(160%);
  border-right: 1px solid var(--bg-glass-border);
}

.drawer-heading {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.drawer-label {
  display: block;
  font-size: 11px;
  color: var(--text-secondary);
  margin-bottom: 4px;
  margin-top: 10px;
}

.drawer-input,
.drawer-textarea {
  width: 100%;
  background: var(--input-bg);
  border: 1px solid var(--bg-glass-border);
  border-radius: 6px;
  padding: 6px 8px;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;
  resize: vertical;
}

.drawer-input:focus,
.drawer-textarea:focus {
  border-color: var(--accent);
}

.drawer-check {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  font-size: 13px;
  color: var(--text-primary);
}

.drawer-check input {
  accent-color: var(--accent);
}

.drawer-preview {
  margin-top: 12px;
}

/* The preview is sample prose, so it carries no input background and no field
   border (S-152). */
.preview-text {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  text-transform: uppercase;
  letter-spacing: 0.3px;
  padding: 8px 10px;
}

.general-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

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

/* Height animates through grid-template-rows. Including visibility in the same
   0.25s transition holds the body on screen until the collapse finishes,
   matching the drawer slide. */
.accordion-body {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows 0.25s ease, visibility 0.25s ease;
}

.accordion-body.collapsed {
  grid-template-rows: 0fr;
  visibility: hidden;
}

/* The single grid item clips its content, which is what lets the 0fr row
   collapse instead of forcing its own height. */
.accordion-inner {
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 0 12px;
}

/* AI Assistant accordion bits */
.ai-refresh-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-left: 6px;
  padding: 0;
  border: 1px solid var(--bg-glass-border);
  border-radius: 4px;
  background: var(--input-bg);
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  vertical-align: middle;
}

.ai-refresh-btn:hover:not(:disabled) {
  color: var(--accent);
  border-color: var(--accent);
}

.ai-refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ai-error {
  font-size: 11px;
  color: #e88;
  margin: 0;
}

/* Explanatory note under the Context length input. Muted like the error/test
   lines but neutral (not a warning), using the secondary text token. */
.ai-context-hint {
  font-size: 11px;
  color: var(--text-secondary);
  margin: 4px 0 0 0;
  line-height: 1.4;
}

.ai-test-btn {
  margin-top: 6px;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid var(--accent);
  background: var(--accent-bg);
  color: var(--accent);
  font-size: 12px;
  cursor: pointer;
}

.ai-test-btn:hover:not(:disabled) {
  background: var(--accent-hover);
  color: var(--text-primary);
}

.ai-test-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ai-test-result {
  font-size: 12px;
  margin: 4px 0 0;
  color: #e88;
}

.ai-test-result.ok {
  color: #6c6;
}

/* Index-status line (Phase 4.3). Built on `.ai-context-hint` (muted neutral);
   these modifiers only recolor it — green when the index is current, red when
   the last re-embed failed — so it reads at a glance like the test-result lines. */
.index-status.is-ok {
  color: #6c6;
}

.index-status.is-error {
  color: #e88;
}

/* Manuscript summaries control (Phase 4.8). A label + a two-button row (Generate
   / Refresh stale) + the status line. Reuses `.ai-test-btn` for the buttons and
   `.index-status` for the status line so it reads like the embeddings block
   above it. */
.summaries-control {
  margin-top: 0.5rem;
}
.summaries-label {
  display: block;
  font-weight: 600;
  margin-bottom: 0.4rem;
}
.summaries-buttons {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-bottom: 0.4rem;
}

/* Roles accordion (Phase 4.5) */
.role-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.role-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 6px;
  border-radius: 6px;
}

.role-row:hover {
  background: var(--input-bg);
}

.role-name {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.role-badge {
  font-size: 10px;
  color: var(--text-secondary);
  flex: 0 0 auto;
}

.role-badge.builtin {
  color: var(--accent);
}

.role-actions {
  display: flex;
  gap: 4px;
  flex: 0 0 auto;
}

.role-mini-btn {
  padding: 2px 6px;
  border: 1px solid var(--bg-glass-border);
  border-radius: 4px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;
}

.role-mini-btn:hover {
  color: var(--accent);
  border-color: var(--accent);
}

.role-mini-btn.danger:hover {
  color: #e88;
  border-color: #e88;
}

.role-editor {
  margin-top: 8px;
  padding: 10px;
  border: 1px solid var(--bg-glass-border);
  border-radius: 8px;
  background: var(--input-bg);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

/* A label inside the editor's tinted box needs a touch of top margin so the
   first one isn't flush against the box's padding. */
.role-editor .drawer-label {
  margin-top: 2px;
}

.role-editor-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 4px;
}

/* Button variants for the editor action row: ghost (cancel) is neutral, danger
   (delete) is red. Built on `.ai-test-btn` (accent by default). */
.ai-test-btn.ghost {
  border-color: var(--bg-glass-border);
  background: transparent;
  color: var(--text-secondary);
}

.ai-test-btn.ghost:hover:not(:disabled) {
  background: var(--input-bg);
  color: var(--text-primary);
}

.ai-test-btn.danger {
  border-color: #e88;
  background: transparent;
  color: #e88;
  margin-left: auto;
}

.ai-test-btn.danger:hover:not(:disabled) {
  background: #e88;
  color: var(--text-primary);
}
</style>