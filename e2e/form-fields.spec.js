import { test, expect } from '@playwright/test'
import { installTauriIpc } from './helpers/tauri-ipc.js'
import { paragraph, section } from './helpers/fixtures.js'

// SPEC.md revision 13, S-173. jsdom proves the component wires an id and a
// label. This asks the real document whether every field resolves to a name.

const seededDoc = {
  title: 'Form Fields',
  author: 'Author Name',
  authorContact: '',
  hasTOC: false,
  sections: [
    section('c1', 'Chapter One', 'chapter', [
      paragraph('p-c1', 'The record of the Ashfall began here.'),
    ]),
  ],
}

async function openApp(page) {
  await installTauriIpc(page, { doc: seededDoc })
  await page.goto('/')
  await page.waitForSelector('.editor-sheet .paragraph', { timeout: 5000 })
}

/// A control is named when a label points at its id, or when it carries an
/// aria-label. The returned object separates "no controls" from "all named".
function auditFields(page, rootSelector) {
  return page.evaluate((selector) => {
    const root = document.querySelector(selector)
    if (!root) return { found: false, controls: 0, unnamed: [] }
    const controls = [...root.querySelectorAll('input:not([type="checkbox"]), select, textarea')]
    const unnamed = controls
      .filter((control) => {
        const label = control.id
          ? document.querySelector(`label[for="${control.id}"]`)
          : null
        const named = label || control.getAttribute('aria-label')
        return !named || !control.closest('.form-field')
      })
      .map((control) => control.className || control.tagName)
    return { found: true, controls: controls.length, unnamed }
  }, rootSelector)
}

test('S-173: every field in the drawers, search and the assistant has a name', async ({ page }) => {
  await openApp(page)

  await page.locator('.activity-icon[title="General Options"]').click()
  await expect(page.locator('.drawer.left.open input').first()).toBeVisible({ timeout: 5000 })
  const general = await auditFields(page, '.drawer.left.open')
  expect(general.found, 'the General Options drawer did not open').toBe(true)
  expect(general.controls, 'the General Options drawer has no fields').toBeGreaterThan(0)
  expect(general.unnamed, `unnamed General Options fields: ${general.unnamed.join(', ')}`).toEqual([])

  await page.locator('.activity-icon[title="Text Options"]').click()
  await expect(page.locator('.drawer.left.open select').first()).toBeVisible({ timeout: 5000 })
  const text = await auditFields(page, '.drawer.left.open')
  expect(text.controls, 'the Text Options drawer has no selects').toBeGreaterThan(0)
  expect(text.unnamed, `unnamed Text Options fields: ${text.unnamed.join(', ')}`).toEqual([])

  await page.keyboard.press('Meta+f')
  await expect(page.locator('.search-panel')).toBeVisible({ timeout: 5000 })
  await page.locator('.search-panel .search-btn.toggle').click()
  const search = await auditFields(page, '.search-panel')
  expect(search.controls, 'the search panel has no fields').toBeGreaterThanOrEqual(2)
  expect(search.unnamed, `unnamed search fields: ${search.unnamed.join(', ')}`).toEqual([])

  await page.locator('button[title="Open Assistant"]').click()
  await expect(page.locator('.llm-panel .llm-input')).toBeVisible({ timeout: 5000 })
  const assistant = await auditFields(page, '.llm-panel')
  expect(assistant.controls, 'the assistant panel has no fields').toBeGreaterThan(0)
  expect(assistant.unnamed, `unnamed assistant fields: ${assistant.unnamed.join(', ')}`).toEqual([])
})
