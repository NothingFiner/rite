// The runtime leg of the class audit (SPEC.md revision 15, S-183 and S-184).
//
// What each button paints, rather than what it declares: first the class on the
// element, then the ink that element resolves against its own surface. The class
// list itself lives in src/constants/controlClasses.js, where the lint rule that
// reads the source also gets it.

import { test, expect } from '@playwright/test'
import { installTauriIpc } from './helpers/tauri-ipc.js'
import { paragraph, referenceEntry, section } from './helpers/fixtures.js'
import { CONTROL_CLASSES, CONTROL_EXCEPTIONS } from '../src/constants/controlClasses.js'

const seededDoc = {
  title: 'Button Classes',
  author: 'Author Name',
  authorContact: '',
  hasTOC: false,
  sections: [
    section('c1', 'Chapter One', 'chapter', [
      paragraph('p-c1', 'Izildar Qualen kept the record of the Ashfall.'),
      paragraph('p-c2', 'The square was empty by the second bell.'),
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

/// Walks into every surface the app can open, so the audit sees their buttons.
async function openSurfaces(page) {
  await page.locator('.activity-icon[title="Sections"]').click()
  await expect(page.locator('.drawer.left.open .nav-hidden-toggle').first()).toBeVisible({ timeout: 5000 })
  await page.locator('.drawer.left.open .add-btn').click()
  await expect(page.locator('.drawer.left.open .add-confirm').first()).toBeVisible()

  await page.locator('.activity-icon[title="Text Options"]').click()
  await expect(page.locator('.drawer.left.open .zoom-btn').first()).toBeVisible({ timeout: 5000 })

  await page.locator('.activity-icon[title="General Options"]').click()
  await expect(page.locator('.drawer.left.open .accordion-header').first()).toBeVisible({ timeout: 5000 })

  await page.locator('.view-tab').filter({ hasText: 'References' }).click()
  await expect(page.locator('.surface-tabs')).toBeVisible({ timeout: 5000 })

  await page.locator('.view-tab').filter({ hasText: 'History' }).click()
  await expect(page.locator('.history-view')).toBeVisible({ timeout: 5000 })

  await page.locator('.view-tab').filter({ hasText: 'Editor' }).click()
  await page.locator('button[title="Open Assistant"]').click()
  await expect(page.locator('.llm-send-btn')).toBeVisible({ timeout: 5000 })
}

const PANELS = ['.toolbar', '.activity-bar', '.drawer.left.open', '.llm-panel', '.references-view', '.history-view']

const AUDIT = { CLASSES: CONTROL_CLASSES, EXCEPTIONS: CONTROL_EXCEPTIONS, PANELS }

test('S-183: every button the app paints carries a shared class', async ({ page }) => {
  await openApp(page)
  await openSurfaces(page)

  const audit = await page.evaluate(({ CLASSES, EXCEPTIONS }) => {
    const buttons = [...document.querySelectorAll('button')]
    const unclassified = buttons
      .filter((button) => {
        const named = [...CLASSES, ...EXCEPTIONS].some((name) => button.classList.contains(name))
        return !named
      })
      .map((button) => button.className || button.textContent.trim().slice(0, 24) || button.tagName)
    return { total: buttons.length, unclassified }
  }, AUDIT)

  expect(audit.total, 'the tour found no buttons at all').toBeGreaterThan(20)
  expect(audit.unclassified, `buttons with no shared class: ${audit.unclassified.join(', ')}`).toEqual([])
})

const summarise = (label, entries) => {
  const shown = entries.slice(0, 12).join(', ')
  return entries.length > 12 ? `${label}: ${shown} (and ${entries.length - 12} more)` : `${label}: ${shown}`
}

const AUDIT_INK = async (page) => page.evaluate(({ EXCEPTIONS }) => {
  // The ink a class must paint, read from the token chain at the button itself.
  // A probe resolves --control-text in that element's own context, so a panel
  // where every control drifted to the muted ink cannot look correct.
  const expectedInk = (button) => {
    const probe = document.createElement('span')
    probe.style.color = 'var(--control-text)'
    button.appendChild(probe)
    const ink = getComputedStyle(probe).color
    probe.remove()
    return ink
  }

  const off = new Set()
  let checked = 0
  for (const button of document.querySelectorAll('button')) {
    if (!button.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue
    if (button.disabled) continue
    // A primary paints the on-primary ink, the two exceptions draw a colour
    // or a plus sign, and a chosen control paints the accent.
    if (button.classList.contains('is-primary')) continue
    if (EXCEPTIONS.some((name) => button.classList.contains(name))) continue
    const chosen = button.classList.contains('active')
      || button.classList.contains('selected')
      || button.getAttribute('aria-pressed') === 'true'
      || button.getAttribute('aria-selected') === 'true'
    if (chosen) continue
    checked += 1
    const painted = getComputedStyle(button).color
    const expected = expectedInk(button)
    if (painted !== expected) off.add(`${button.className || '(no class)'} :: ${painted} not ${expected}`)
  }
  return { checked, off: [...off] }
}, AUDIT)

test('S-184: every button paints the control ink of the surface it sits on', async ({ page }) => {
  await openApp(page)

  const totals = { checked: 0, surfaces: [], off: new Set() }
  const visit = async (label) => {
    // Colours animate for 120ms when a view switches the palette, so the
    // audit reads the settled paint rather than a frame of the change.
    await page.waitForTimeout(300)
    const found = await AUDIT_INK(page)
    expect(found.checked, `the audit found no buttons in ${label}`).toBeGreaterThan(0)
    totals.checked += found.checked
    totals.surfaces.push(label)
    found.off.forEach((entry) => totals.off.add(`${label} :: ${entry}`))
  }

  await visit('the editor')

  await page.locator('.activity-icon[title="Sections"]').click()
  await expect(page.locator('.drawer.left.open .nav-hidden-toggle').first()).toBeVisible({ timeout: 5000 })
  await page.locator('.drawer.left.open .add-btn').click()
  await expect(page.locator('.drawer.left.open .add-confirm').first()).toBeVisible()
  await visit('the navigation drawer')

  await page.locator('.activity-icon[title="Text Options"]').click()
  await expect(page.locator('.drawer.left.open .zoom-btn').first()).toBeVisible({ timeout: 5000 })
  await visit('the text options drawer')

  await page.locator('.activity-icon[title="General Options"]').click()
  await expect(page.locator('.drawer.left.open .accordion-header').first()).toBeVisible({ timeout: 5000 })
  await visit('the general options drawer')

  await page.locator('.view-tab').filter({ hasText: 'References' }).click()
  await expect(page.locator('.surface-tabs')).toBeVisible({ timeout: 5000 })
  await visit('the references view')

  await page.locator('.view-tab').filter({ hasText: 'History' }).click()
  await expect(page.locator('.history-view')).toBeVisible({ timeout: 5000 })
  await visit('the history view')

  await page.locator('.view-tab').filter({ hasText: 'Editor' }).click()
  await page.locator('button[title="Open Assistant"]').click()
  await expect(page.locator('.llm-send-btn')).toBeVisible({ timeout: 5000 })
  await visit('the assistant')

  expect(totals.surfaces.length, 'the tour opened too few surfaces').toBeGreaterThanOrEqual(6)
  expect(totals.checked, 'the audit checked no buttons').toBeGreaterThan(20)
  expect([...totals.off], summarise('buttons off the control ink', [...totals.off])).toEqual([])
})
