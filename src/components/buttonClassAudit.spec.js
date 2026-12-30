// Every button tag in the repository names a shared class (SPEC.md revision 15, S-183).
//
// Reading the tags covers controls no tour can open: the diff view's pair, a
// popover's synonyms, a modal's ghost. Each `<button>` must carry one of the
// five classes or one of the two exceptions.

import { describe, expect, it } from 'vitest'

const sources = import.meta.glob('../**/*.vue', { query: '?raw', import: 'default', eager: true })

const CLASSES = ['action-button', 'control-borderless', 'control-row', 'control-segment', 'accordion-header']
const EXCEPTIONS = ['add-btn', 'color-swatch']

const nameOf = (path) => path.split('/').slice(-2).join('/')

describe('every button names a shared class', () => {
  it('S-183: draws every button in the source through one of the shared classes', () => {
    const offenders = []

    for (const [path, source] of Object.entries(sources)) {
      // A `>` inside a quoted attribute (an arrow function in a handler)
      // would end the tag early, so the quoted runs are matched first.
      const tags = source.match(/<button\b(?:"[^"]*"|'[^']*'|[^>])*>/g) ?? []
      for (const tag of tags) {
        const named = [...CLASSES, ...EXCEPTIONS].some((name) => tag.includes(name))
        if (named) continue
        const classes = [...tag.matchAll(/(?::?class)="([^"]*)"/g)].map((match) => match[1]).join(' ')
        offenders.push(`${nameOf(path)} :: ${classes.trim() || '(no class)'}`)
      }
    }

    expect(offenders, 'buttons with no shared class and no exception').toEqual([])
  })
})
