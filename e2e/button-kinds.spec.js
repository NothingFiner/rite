// The runtime leg of the kind audit (SPEC.md revision 15, S-183 and S-184).
//
// What each button paints, rather than what it declares: first the kind on the
// element, then the ink that element resolves against its own surface.

import { test, expect } from '@playwright/test'
import { installTauriIpc } from './helpers/tauri-ipc.js'
import { paragraph, referenceEntry, section } from './helpers/fixtures.js'

const seededDoc = {
  title: 'Button Kinds',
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

const KINDS = ['action-button', 'control-borderless', 'control-row', 'control-segment', 'accordion-header']
const EXCEPTIONS = ['add-btn', 'color-swatch']
const PANELS = ['.toolbar', '.activity-bar', '.drawer.left.open', '.llm-panel', '.references-view', '.history-view']

const AUDIT = { KINDS, EXCEPTIONS, PANELS }

test('S-183: every button the app paints carries a shared kind', async ({ page }) => {
  await openApp(page)
  await openSurfaces(page)

  const audit = await page.evaluate(({ KINDS, EXCEPTIONS }) => {
    const buttons = [...document.querySelectorAll('button')]
    const unclassified = buttons
      .filter((button) => {
        const named = [...KINDS, ...EXCEPTIONS].some((kind) => button.classList.contains(kind))
        return !named
      })
      .map((button) => button.className || button.textContent.trim().slice(0, 24) || button.tagName)
    return { total: buttons.length, unclassified }
  }, AUDIT)

  expect(audit.total, 'the tour found no buttons at all').toBeGreaterThan(20)
  expect(audit.unclassified, `buttons with no kind: ${audit.unclassified.join(', ')}`).toEqual([])
})

const summarise = (label, entries) => {
  const shown = entries.slice(0, 12).join(', ')
  return entries.length > 12 ? `${label}: ${shown} (and ${entries.length - 12} more)` : `${label}: ${shown}`
}

const AUDIT_INK = async (page) => page.evaluate(({ KINDS, EXCEPTIONS, PANELS }) => {
  const parse = (value) => {
    const found = /rgba?\(([^)]+)\)/.exec(value)
    if (!found) return null
    const parts = found[1].split(/[,\s/]+/).filter(Boolean).map(Number)
    return { rgb: parts.slice(0, 3), a: parts.length > 3 ? parts[3] : 1 }
  }
  const blend = (over, under, alpha) =>
    over.map((channel, index) => Math.round(channel * alpha + under[index] * (1 - alpha)))
  const lin = (channel) => {
    const c = channel / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const luminance = (rgb) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2])
  const ratio = (a, b) => {
    const [high, low] = [luminance(a), luminance(b)].sort((m, n) => n - m)
    return (high + 0.05) / (low + 0.05)
  }
  // The ink is laid on the control's own fill over each translucent ancestor.
  const surfaceUnder = (node) => {
    const layers = []
    let element = node
    while (element) {
      const colour = parse(getComputedStyle(element).backgroundColor)
      if (colour && colour.a > 0) {
        layers.push(colour)
        if (colour.a === 1) break
      }
      element = element.parentElement
    }
    let surface = [255, 255, 255]
    for (let index = layers.length - 1; index >= 0; index -= 1) {
      surface = blend(layers[index].rgb, surface, layers[index].a)
    }
    return surface
  }

  const muted = new Set()
  const low = new Set()
  let checked = 0
  const panels = []
  for (const selector of PANELS) {
    const panel = document.querySelector(selector)
    if (!panel) continue
    const buttons = [...panel.querySelectorAll('button')]
      .filter((button) => button.getClientRects().length > 0 && !button.disabled)
    if (buttons.length === 0) continue
    panels.push(selector)
    const inks = new Set(
      buttons
        .filter((button) => KINDS.some((kind) => button.classList.contains(kind)))
        .filter((button) => !button.classList.contains('is-primary'))
        .map((button) => getComputedStyle(button).color),
    )
    for (const button of buttons) {
      // A primary paints the on-primary ink, and the two exceptions draw a
      // colour or a plus sign as their content, so neither is a label.
      if (button.classList.contains('is-primary')) continue
      if (EXCEPTIONS.some((kind) => button.classList.contains(kind))) continue
      checked += 1
      const colour = getComputedStyle(button).color
      if (!inks.has(colour)) {
        muted.add(`${selector} :: ${button.className} ${colour}`)
        continue
      }
      // A chosen control paints the theme accent, and the accent over its own
      // tint is the contrast-mode work recorded with the chosen-state decision.
      // Its ink is checked for authorship above, not for a floor here.
      const chosen = button.classList.contains('active')
        || button.getAttribute('aria-pressed') === 'true'
        || button.getAttribute('aria-selected') === 'true'
      if (chosen) continue
      const contrast = ratio(parse(colour).rgb, surfaceUnder(button))
      if (contrast < 3) low.add(`${selector} :: ${button.className} ${contrast.toFixed(2)}:1`)
    }
  }
  // One entry per class rather than per element: a colour picker repeats the
  // same swatch a hundred times, and the list has to stay readable.
  return { checked, panels, muted: [...muted], low: [...low] }
}, AUDIT)

test('S-184: every button paints the control ink of the surface it sits on', async ({ page }) => {
  await openApp(page)

  const totals = { checked: 0, surfaces: [], muted: [], low: [] }
  const visit = async (label) => {
    const found = await AUDIT_INK(page)
    expect(found.checked, `the audit found no buttons in ${label}`).toBeGreaterThan(0)
    totals.checked += found.checked
    totals.surfaces.push(label)
    totals.muted.push(...found.muted.map((entry) => `${label} :: ${entry}`))
    totals.low.push(...found.low.map((entry) => `${label} :: ${entry}`))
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
  expect(totals.muted, summarise('buttons off the control ink', totals.muted)).toEqual([])
  expect(totals.low, summarise('buttons under 3:1', totals.low)).toEqual([])
})
