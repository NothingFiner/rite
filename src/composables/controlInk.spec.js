// The floor under a control's muted ink (SPEC.md revision 15, S-182).
//
// S-138 already put the paper under the chrome glass, so the resting ink clears
// 4.5:1 in all ten themes. The muted ink still misses its own floor in six of
// them. Both the ink and the surface come from `useTheme`, so the check follows
// whatever the chrome decides to paint.

import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { useTheme } from './useTheme.js'
import { contrastRatio } from './paperPalette.js'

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

/// The opaque colour a control paints on: the chrome's glass over whatever base
/// the chrome declares. Both come from the composable, never from this file.
const surfaceUnder = (theme) => {
  const base = parse(theme.uiBase.value)
  const glass = parse(theme.uiGlassBg.value)
  return base.alpha === 1 ? over(glass, base) : `rgb(${base.rgb.join(', ')})`
}

const themeWith = (viewMode) => useTheme(ref(viewMode))

describe('the mark ink of a control', () => {
  it('S-182: clears the 3:1 floor over the surface it paints on, in every theme', () => {
    const theme = themeWith('editor')

    const failures = theme.themes.map((preset, index) => {
      theme.selectTheme(index)
      const surface = surfaceUnder(theme)
      const mark = over(parse(theme.uiTextSecondary.value), parse(surface))
      const ratio = contrastRatio(mark, surface)
      return { name: preset.name, ratio: Number(ratio.toFixed(2)) }
    }).filter((result) => result.ratio < MARK_FLOOR)

    expect(
      failures.map((result) => `${result.name} ${result.ratio}:1`),
      'a theme paints its muted mark under the 3:1 floor',
    ).toEqual([])
  })
})
