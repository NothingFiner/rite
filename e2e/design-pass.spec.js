import { test, expect } from '@playwright/test'
import { installTauriIpc } from './helpers/tauri-ipc.js'
import { paragraph, referenceEntry, section } from './helpers/fixtures.js'

// SPEC.md revision 11, S-150, S-151, S-152 and S-159. These four ask what jsdom
// cannot answer: computed transitions, hover paint, and the settled row box.

const seededDoc = {
  title: 'Design Pass',
  author: 'Author Name',
  authorContact: '',
  hasTOC: false,
  sections: [
    section('c1', 'Chapter One', 'chapter', [
      paragraph('p-c1', 'Izildar Qualen kept the record of the Ashfall.'),
    ]),
    section('s1', 'The Door', 'section', [
      paragraph('p-s1', 'The door opened onto the square.'),
    ]),
    section('c2', 'Chapter Two', 'chapter', [
      paragraph('p-c2', 'The second bell had not rung.'),
    ]),
  ],
}

const references = {
  entries: [
    referenceEntry('e-qualen', 'character', 'Izildar Qualen', {
      definition: 'The keeper of the Ashfall record.',
    }),
  ],
}

async function openApp(page) {
  await installTauriIpc(page, { doc: seededDoc })
  await page.addInitScript((seed) => {
    window.__tauriMock.route('retrieve_references', () => seed)
  }, references)
  await page.goto('/')
  await page.waitForSelector('.editor-sheet .paragraph', { timeout: 5000 })
}

async function openGeneralOptions(page) {
  await page.locator('.activity-icon[title="General Options"]').click()
  await expect(page.locator('.drawer.left.open .accordion-body').first()).toBeVisible({
    timeout: 5000,
  })
}

function box(locator) {
  return locator.evaluate((node) => {
    const style = getComputedStyle(node)
    return {
      height: parseFloat(style.height),
      radius: style.borderTopLeftRadius,
      paddingTop: parseFloat(style.paddingTop),
      paddingRight: parseFloat(style.paddingRight),
      paddingBottom: parseFloat(style.paddingBottom),
      paddingLeft: parseFloat(style.paddingLeft),
    }
  })
}

test('S-150: keeps every section body and animates its height', async ({ page }) => {
  await openApp(page)
  await openGeneralOptions(page)

  await expect(page.locator('.accordion-body')).toHaveCount(4)

  const motion = await page.locator('.accordion-body').first().evaluate((node) => {
    const style = getComputedStyle(node)
    return { duration: parseFloat(style.transitionDuration), property: style.transitionProperty }
  })

  expect(motion.duration, 'the section body has no transition duration').toBeGreaterThan(0)
  expect(
    ['height', 'max-height', 'grid-template-rows'].some((name) => motion.property.includes(name)),
    `the body transitions ${motion.property}, not a height`
  ).toBe(true)
})

test('S-151: paints a hover state on a closed trigger', async ({ page }) => {
  await openApp(page)
  await openGeneralOptions(page)

  const trigger = page.locator('.accordion-header').filter({ hasText: 'Document Info' })
  await expect(trigger).toBeVisible()

  const paint = () =>
    trigger.evaluate((node) => {
      const style = getComputedStyle(node)
      return `${style.backgroundColor}|${style.color}|${style.borderBottomColor}`
    })

  const resting = await paint()
  await trigger.hover()
  await expect.poll(paint, { timeout: 3000 }).not.toBe(resting)
})

test('S-152: renders the chapter preview as prose, not as an input field', async ({ page }) => {
  await openApp(page)
  await openGeneralOptions(page)

  const preview = page.locator('.preview-text')
  await expect(preview).toBeVisible()

  const paint = await preview.evaluate((node) => {
    const style = getComputedStyle(node)
    return {
      background: style.backgroundColor,
      borderWidth: style.borderTopWidth,
    }
  })

  expect(paint.background, 'the preview still paints an input background').toBe('rgba(0, 0, 0, 0)')
  expect(paint.borderWidth, 'the preview still draws a field border').toBe('0px')
})

test('S-159: gives the three lists one row box and keeps the section indent', async ({ page }) => {
  await openApp(page)

  await page.click('button[title="Sections"]')
  const outlineRow = page.locator('.drawer.left.open .nav-row-control').first()
  await expect(outlineRow).toBeVisible({ timeout: 5000 })
  const outline = await box(outlineRow)

  await page.locator('.view-tab').filter({ hasText: 'References' }).click()
  const notesRow = page.locator('.notes-entry').first()
  await expect(notesRow).toBeVisible({ timeout: 5000 })
  const notes = await box(notesRow)

  await page.locator('.surface-tab[data-surface="characters"]').click()
  const panelRow = page.locator('.reference-entry').first()
  await expect(panelRow).toBeVisible({ timeout: 5000 })
  const panel = await box(panelRow)

  for (const [name, row] of [['notes list', notes], ['reference panel', panel]]) {
    expect(Math.abs(row.height - outline.height), `${name} row height differs`).toBeLessThanOrEqual(1)
    expect(row.radius, `${name} row radius differs`).toBe(outline.radius)
    expect(row.paddingTop, `${name} row top padding differs`).toBe(outline.paddingTop)
    expect(row.paddingRight, `${name} row right padding differs`).toBe(outline.paddingRight)
    expect(row.paddingBottom, `${name} row bottom padding differs`).toBe(outline.paddingBottom)
  }

  const indent = await page.evaluate(() => {
    const chapter = document.querySelector('.notes-entry.is-chapter')
    const nested = document.querySelector('.notes-entry.is-section')
    if (!chapter || !nested) return null
    return {
      chapter: parseFloat(getComputedStyle(chapter).paddingLeft),
      section: parseFloat(getComputedStyle(nested).paddingLeft),
    }
  })

  expect(indent, 'the notes list has no chapter and section rows to compare').not.toBeNull()
  expect(indent.section, 'a section row no longer indents under its chapter').toBeGreaterThan(
    indent.chapter
  )
})
