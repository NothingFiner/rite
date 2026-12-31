import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'
import controlClasses from './scripts/eslint-rules/controlClasses.js'

// The project's own conventions, one rule each. A rule is preferred to a test
// because it names the offending element and runs on every file the agent saves,
// rather than only on files a test happened to read.
const rite = {
  meta: { name: 'eslint-plugin-rite' },
  rules: { 'control-classes': controlClasses },
}

export default [
  {
    ignores: [
      'dist/**',
      'coverage/**',
      'test-results/**',
      '.workflow-out/**',
      'src-tauri/target/**',
      'public/**',
    ],
  },
  js.configs.recommended,
  ...pluginVue.configs['flat/essential'],
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
    },
    rules: {
      // The store reaches every panel as a prop and is the one source of truth.
      // A component mutates a field of it; it never reassigns the prop itself.
      'vue/no-mutating-props': 'off',
      // "Toaster" and "Toolbar" name the component after the surface it draws,
      // which the two-word rule forbids for no gain.
      'vue/multi-word-component-names': 'off',
    },
  },
  {
    files: ['**/*.vue'],
    plugins: { rite },
    rules: {
      'rite/control-classes': 'error',
    },
  },
  {
    // Tests read `process.env` to pick a fixture and to skip in a container.
    files: ['**/*.test.js', '**/*.spec.js'],
    languageOptions: { globals: { ...globals.node } },
  },
  {
    files: ['vite.config.js', 'vitest.config.js', 'playwright.config.js', 'scripts/**'],
    languageOptions: { globals: { ...globals.node } },
  },
]
