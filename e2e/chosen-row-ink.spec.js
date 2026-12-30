// The chosen row's ink and left bar in a real browser (SPEC.md revision 17,
// S-195 and S-196). Both lists paint a chosen row through one component, so
// each test reads the Sections drawer and the References outline. The unit
// layer pins the tokens across ten themes. This file proves the rendered row
// takes them.

import { test, expect } from '@playwright/test'
import { installTauriIpc } from './helpers/tauri-ipc.js'
import { paragraph, section } from './helpers/fixtures.js'
import { contrastRatio } from '../src/composables/paperPalette.js'

/// The floor for a non-text mark, which is what a left bar is.
const MARK_FLOOR = 3

const seededDoc = {
  title: 'Chosen Row Ink',
  author: 'Author Name',
  authorContact: '',
  hasTOC: false,
  sections: [
    section('c1', 'Chapter One', 'chapter', [
      paragraph('p-c1', 'Izildar Qualen kept the record of the Ashfall.'),
      paragraph('p-c2', 'The square was empty by the second bell.'),
    ]),
    section('s1', 'The Long Road', 'section', [
      paragraph('p-s1', 'Night fell over the road.'),
      paragraph('p-s2', 'The lanterns burned low.'),
    ]),
    section('c2', 'Chapter Two', 'chapter', [
      paragraph('p-c3', 'Morning came grey and quiet.'),
    ]),
  ],
}

async function openApp(page) {
  await installTauriIpc(page, { doc: seededDoc })
  await page.goto('/')
  await page.waitForSelector('.editor-sheet .paragraph', { timeout: 5000 })
}

/// Opens the Sections drawer and chooses the section row, not a chapter.
async function chooseInDrawer(page) {
  await page.locator('.activity-icon[title="Sections"]').click()
  await expect(page.locator('.drawer.left.open .nav-hidden-toggle').first())
    .toBeVisible({ timeout: 5000 })
  await page.locator('button[data-nav-id="s1"]').click()
  // The pointer would otherwise rest on a row and paint it with the hover ink.
  await page.mouse.move(0, 0)
  await page.waitForTimeout(300)
  return readRows(page, '.drawer.left.open button.control-row')
}

/// Opens the References outline and chooses the same section there.
async function chooseInOutline(page) {
  await page.locator('.view-tab').filter({ hasText: 'References' }).click()
  await expect(page.locator('.notes-list button.control-row').first())
    .toBeVisible({ timeout: 5000 })
  await page.locator('.notes-list button[data-entry-id="s1"]').click()
  await page.mouse.move(0, 0)
  await page.waitForTimeout(300)
  return readRows(page, '.notes-list button.control-row')
}

/// Reads each row as the browser paints it, keyed by the section it stands for.
async function readRows(page, selector) {
  return page.evaluate((chosenSelector) => {
    /// The colour a row sits on: its own background and every translucent
    /// ancestor, composited down to the first opaque one.
    const painted = (row) => {
      const layers = []
      for (let node = row; node; node = node.parentElement) {
        const match = getComputedStyle(node).backgroundColor.match(/rgba?\(([^)]+)\)/)
        if (!match) continue
        const parts = match[1].split(/[,\s/]+/).filter(Boolean).map(Number)
        const alpha = parts.length > 3 ? parts[3] : 1
        if (alpha <= 0) continue
        layers.push({ rgb: parts.slice(0, 3), alpha })
        if (alpha >= 1) break
      }
      let out = layers.length ? layers[layers.length - 1].rgb : [255, 255, 255]
      for (let index = layers.length - 2; index >= 0; index -= 1) {
        const layer = layers[index]
        out = layer.rgb.map((channel, at) =>
          Math.round(channel * layer.alpha + out[at] * (1 - layer.alpha)))
      }
      return `rgb(${out.join(', ')})`
    }

    return [...document.querySelectorAll(chosenSelector)].map((row) => {
      const style = getComputedStyle(row)
      return {
        id: row.dataset.navId ?? row.dataset.entryId ?? null,
        title: row.querySelector('.outline-row-title')?.textContent.trim() ?? null,
        ink: style.color,
        background: style.backgroundColor,
        surface: painted(row),
        bar: style.boxShadow,
        current: row.classList.contains('is-current'),
      }
    })
  }, selector)
}

const barColour = (shadow) => String(shadow).match(/rgba?\([^)]+\)/)?.[0] ?? null

const rowFor = (rows, id, label) => {
  const row = rows.find((candidate) => candidate.id === id)
  expect(row, `${label} has no row for ${id}`).toBeTruthy()
  expect(row.title, `${label} paints no title for ${id}`).toBeTruthy()
  return row
}

test('S-195: keeps the accent wash and paints the chosen row in the ink beside it', async ({ page }) => {
  await openApp(page)
  const drawer = await chooseInDrawer(page)
  const outline = await chooseInOutline(page)

  for (const [label, rows] of [['the Sections drawer', drawer], ['the References outline', outline]]) {
    const chosen = rowFor(rows, 's1', label)
    const beside = rowFor(rows, 'c1', label)

    expect(chosen.current, `${label} does not mark the chosen row`).toBe(true)
    expect(beside.current, `${label} marks an unchosen row`).toBe(false)

    // The wash is the accent's cue and the only thing telling a chosen row
    // apart, because the ink matches the row beside it.
    expect(chosen.background, `${label} paints no wash on the chosen row`)
      .not.toBe(beside.background)
    expect(chosen.background, `${label} leaves the chosen row unpainted`)
      .not.toBe('rgba(0, 0, 0, 0)')

    expect(chosen.ink, `${label} paints its chosen row in another ink`).toBe(beside.ink)
  }
})

test('S-196: draws the chosen row’s 2px left bar in that ink, over its own wash', async ({ page }) => {
  await openApp(page)
  const drawer = await chooseInDrawer(page)
  const outline = await chooseInOutline(page)

  for (const [label, rows] of [['the Sections drawer', drawer], ['the References outline', outline]]) {
    const chosen = rowFor(rows, 's1', label)

    expect(chosen.bar, `${label} draws no left bar on the chosen row`).toContain('inset')
    const bar = barColour(chosen.bar)
    expect(bar, `${label} draws a bar with no colour`).toBeTruthy()

    const ratio = contrastRatio(bar, chosen.surface)
    expect(Number.isFinite(ratio), `${label} bar ${bar} over ${chosen.surface}`).toBe(true)
    expect(ratio, `${label} bar at ${ratio.toFixed(2)}:1 over its wash`)
      .toBeGreaterThanOrEqual(MARK_FLOOR)
  }
})
