// SPEC.md revision 16, S-193. The same section is drawn by the Sections drawer
// and by the References outline, so the rendered row is compared in both.

import { test, expect } from '@playwright/test'
import { installTauriIpc } from './helpers/tauri-ipc.js'
import { paragraph, section } from './helpers/fixtures.js'

const seededDoc = {
  title: 'Outline Rows',
  author: 'Author Name',
  authorContact: '',
  hasTOC: false,
  sections: [
    section('c1', 'Chapter One', 'chapter', [
      paragraph('p-c1', 'Izildar Qualen kept the record of the Ashfall.'),
      paragraph('p-c2', 'The square was empty by the second bell.'),
      paragraph('p-c3', 'Rain moved across the roofs.'),
    ]),
    section('s1', 'The Long Road', 'section', [
      paragraph('p-s1', 'Night fell over the road.'),
      paragraph('p-s2', 'The lanterns burned low.'),
    ]),
    section('c2', 'Chapter Two', 'chapter', [
      paragraph('p-c4', 'Morning came grey and quiet.'),
      paragraph('p-c5', 'The river had risen in the night.'),
    ]),
  ],
}

async function openApp(page) {
  await installTauriIpc(page, { doc: seededDoc })
  await page.goto('/')
  await page.waitForSelector('.editor-sheet .paragraph', { timeout: 5000 })
}

/// Reads each row as the browser paints it, keyed by the section it stands for.
async function readRows(page, selector) {
  return page.evaluate((selector) => {
    const rows = [...document.querySelectorAll(selector)]
    return rows.map((row) => {
      const style = getComputedStyle(row)
      return {
        id: row.dataset.navId ?? row.dataset.entryId ?? null,
        title: row.querySelector('.outline-row-title')?.textContent.trim() ?? null,
        page: row.querySelector('.outline-row-page')?.textContent.trim() ?? null,
        weight: style.fontWeight,
        indent: style.paddingLeft,
        background: style.backgroundColor,
        bar: style.boxShadow,
        ink: style.color,
        current: row.classList.contains('is-current'),
      }
    })
  }, selector)
}

const byId = (rows) => Object.fromEntries(rows.map((row) => [row.id, row]))

test('S-193: shows a section identically in both lists', async ({ page }) => {
  await openApp(page)

  await page.locator('.activity-icon[title="Sections"]').click()
  await expect(page.locator('.drawer.left.open .nav-hidden-toggle').first()).toBeVisible({ timeout: 5000 })
  await page.locator('button[data-nav-id="s1"]').click()

  // Let the accent paint settle before the row is read.
  await page.waitForTimeout(300)
  const fromDrawer = byId(await readRows(page, '.drawer.left.open button.control-row'))

  await page.locator('.view-tab').filter({ hasText: 'References' }).click()
  await expect(page.locator('.notes-list button.control-row').first()).toBeVisible({ timeout: 5000 })
  await page.locator('.notes-list button[data-entry-id="s1"]').click()
  await page.waitForTimeout(300)
  const fromOutline = byId(await readRows(page, '.notes-list button.control-row'))

  // Title, weight, indent and page are one mapping read twice, so they must
  // agree for every section the two lists share.
  for (const id of ['c1', 's1', 'c2']) {
    expect(fromDrawer[id], `the Sections drawer has no row for ${id}`).toBeTruthy()
    expect(fromOutline[id], `the References outline has no row for ${id}`).toBeTruthy()
    // Two missing titles or pages would compare equal to each other, so each
    // side has to carry one before the two are compared.
    expect(fromDrawer[id].title, `${id} has no title in the Sections drawer`).toBeTruthy()
    expect(fromOutline[id].title, `${id} has no title in the References outline`).toBeTruthy()
    expect(fromDrawer[id].page, `${id} has no page in the Sections drawer`).toBeTruthy()
    expect(fromOutline[id].page, `${id} has no page in the References outline`).toBeTruthy()

    const drawn = { title: fromDrawer[id].title, page: fromDrawer[id].page }
    const outlined = { title: fromOutline[id].title, page: fromOutline[id].page }
    expect(outlined, `${id} is titled or paged differently in the two lists`).toEqual(drawn)
    expect(fromOutline[id].weight, `${id} is weighed differently in the two lists`).toBe(fromDrawer[id].weight)
    expect(fromOutline[id].indent, `${id} is indented differently in the two lists`).toBe(fromDrawer[id].indent)
  }

  // The current treatment is read as a shape, not as a colour. The two lists
  // sit on different surfaces, so an exact colour match would test the theme
  // rather than the row.
  for (const [label, rows] of [['drawer', fromDrawer], ['outline', fromOutline]]) {
    const current = rows.s1
    expect(current.current, `the ${label} does not mark the chosen row`).toBe(true)
    expect(current.background, `the ${label} paints no accent wash`).not.toBe('rgba(0, 0, 0, 0)')
    expect(current.bar, `the ${label} paints no left bar`).toContain('inset')
    expect(rows.c1.current, `the ${label} marks an unchosen row`).toBe(false)
  }

  // The two section-less rows belong to the References outline alone.
  expect(fromOutline.overview, 'the References outline lost the story overview row').toBeTruthy()
  expect(fromOutline.orphaned, 'the References outline lost the orphaned draft row').toBeTruthy()
  expect(fromDrawer.overview, 'the Sections drawer grew a story overview row').toBeFalsy()
  expect(fromDrawer.orphaned, 'the Sections drawer grew an orphaned draft row').toBeFalsy()
})
