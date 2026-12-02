import { test, expect } from '@playwright/test'
import { installTauriIpc } from './helpers/tauri-ipc.js'
import { paragraph, referenceEntry, section } from './helpers/fixtures.js'

// The action button in the running app (SPEC.md revision 14, S-180).
//
// jsdom proves the component emits the right classes and forwards its
// attributes. The real document answers what that layer cannot. Does every
// bordered control come from the component? Does the border still paint on the
// element the component renders?

const seededDoc = {
  title: 'Action Button',
  author: 'Author Name',
  authorContact: '',
  hasTOC: false,
  sections: [
    section('c1', 'Chapter One', 'chapter', [
      paragraph('p-c1', 'Izildar Qualen kept the record of the Ashfall.'),
    ]),
  ],
}

const references = {
  entries: [referenceEntry('e-qualen', 'character', 'Izildar Qualen')],
}

async function openApp(page) {
  await installTauriIpc(page, { doc: seededDoc })
  await page.addInitScript((seed) => {
    window.__tauriMock.route('retrieve_references', () => seed)
  }, references)
  await page.goto('/')
  await page.waitForSelector('.editor-sheet .paragraph', { timeout: 5000 })
}

/// Reads every bordered control in the document. `stray` names the ones the
/// component did not render, and `unpainted` the visible ones with no border.
function auditButtons(page) {
  return page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button.control-bordered')]
    const visible = buttons.filter((button) => button.getClientRects().length > 0)
    return {
      count: buttons.length,
      visible: visible.length,
      stray: buttons
        .filter((button) => !button.classList.contains('action-button'))
        .map((button) => button.className),
      unpainted: visible
        .filter((button) => getComputedStyle(button).borderTopWidth === '0px')
        .map((button) => button.className),
    }
  })
}

async function expectAllFromTheComponent(page, surface) {
  const found = await auditButtons(page)
  expect(found.count, `no bordered control in ${surface}`).toBeGreaterThan(0)
  expect(found.visible, `no visible bordered control in ${surface}`).toBeGreaterThan(0)
  expect(found.stray, `hand-written bordered controls in ${surface}: ${found.stray.join(', ')}`).toEqual([])
  expect(found.unpainted, `bordered controls with no border in ${surface}: ${found.unpainted.join(', ')}`).toEqual([])
}

test('S-180: every bordered control comes from the action button and keeps its border', async ({ page }) => {
  await openApp(page)
  await expect(page.locator('.activity-format .format-btn').first()).toBeVisible()
  await expectAllFromTheComponent(page, 'the editor')

  await page.locator('.activity-icon[title="Sections"]').click()
  await expect(page.locator('.drawer.left.open .nav-hidden-toggle').first()).toBeVisible({ timeout: 5000 })
  await page.locator('.drawer.left.open .add-btn').click()
  await expect(page.locator('.drawer.left.open .add-confirm').first()).toBeVisible()
  await expectAllFromTheComponent(page, 'the navigation drawer')

  await page.locator('.activity-icon[title="Text Options"]').click()
  await expect(page.locator('.drawer.left.open .zoom-btn').first()).toBeVisible({ timeout: 5000 })
  await expectAllFromTheComponent(page, 'the text options drawer')

  await page.locator('.view-tab').filter({ hasText: 'References' }).click()
  await expect(page.locator('.surface-tabs')).toBeVisible({ timeout: 5000 })
  // The outline surface carries no add control, so the tour takes Characters.
  await page.locator('.surface-tab').filter({ hasText: 'Characters' }).click()
  await expect(page.locator('.reference-add-option')).toBeVisible()
  await expectAllFromTheComponent(page, 'the references drawer')

  await page.locator('.view-tab').filter({ hasText: 'Editor' }).click()
  await page.locator('button[title="Open Assistant"]').click()
  await expect(page.locator('.llm-send-btn')).toBeVisible({ timeout: 5000 })
  await expectAllFromTheComponent(page, 'the assistant')
})
