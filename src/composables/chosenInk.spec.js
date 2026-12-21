// The label of a chosen control (SPEC.md revision 17, S-194).
//
// The chosen state used to paint the accent on a wash of the same accent, which
// is 2.05:1 on Sky and under 3:1 in five themes. The decision is not a text
// floor: the wash stays light and the label takes the ink every other control
// already uses. This file checks the published pair, because both the ink and
// the wash come from the page's palette rather than from a stylesheet constant.

import { describe, expect, it } from 'vitest'
import { THEMES } from '../constants/themes.js'
import { contrastRatio, paperPalette } from './paperPalette.js'

/// The floor for a non-text mark, which is what the chosen state has to carry.
const MARK_FLOOR = 3

const parse = (value) => {
  const text = String(value).trim()
  const rgba = text.match(/^rgba?\(([^)]+)\)$/)
  if (rgba) {
    const parts = rgba[1].split(/[,\s/]+/).filter(Boolean).map(Number)
    return { rgb: parts.slice(0, 3), alpha: parts.length > 3 ? parts[3] : 1 }
  }
  if (text.startsWith('#') && (text.length === 7 || text.length === 9)) {
    const digits = [1, 3, 5].map((index) => parseInt(text.slice(index, index + 2), 16))
    return { rgb: digits, alpha: text.length === 9 ? parseInt(text.slice(7, 9), 16) / 255 : 1 }
  }
  return null
}

const over = (ink, surface) => {
  const blended = ink.rgb.map((channel, index) =>
    Math.round(channel * ink.alpha + surface.rgb[index] * (1 - ink.alpha)),
  )
  return `rgb(${blended.join(', ')})`
}

/// The surface a chosen control actually paints on: its wash over the paper.
const washOverPaper = (palette, theme) => over(parse(palette['--control-active-bg']), parse(theme.bg))

describe('the ink of a chosen control', () => {
  it('S-194: is the page text ink, and clears 3:1 over its own wash, in every theme', () => {
    let measured = 0
    const failures = []

    for (const theme of THEMES) {
      const palette = paperPalette(theme)
      const chosenInk = palette['--control-text-active']
      measured += 1

      if (String(chosenInk).toLowerCase() !== String(theme.text).toLowerCase()) {
        failures.push(`${theme.name} paints ${chosenInk} as its chosen ink, not ${theme.text}`)
      }

      const ratio = contrastRatio(chosenInk, washOverPaper(palette, theme))
      if (ratio < MARK_FLOOR) failures.push(`${theme.name} chosen ink at ${ratio.toFixed(2)}:1`)

      // The wash has to be a wash of the theme's own accent, or the chosen state
      // stops being the accent's cue and this test measures the wrong surface.
      const wash = parse(palette['--control-active-bg'])
      expect(wash, `${theme.name} publishes no wash`).not.toBeNull()
      expect(wash.alpha, `${theme.name} paints a flat accent instead of a wash`).toBeLessThan(1)
    }

    expect(measured, 'no theme was measured').toBe(THEMES.length)
    expect(failures, 'a theme paints its chosen control in the accent, or under the 3:1 floor')
      .toEqual([])
  })
})
