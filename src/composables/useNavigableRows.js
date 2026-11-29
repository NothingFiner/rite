// Shared roving-tab-stop rule for the app's three row lists (SPEC.md
// revision 11). A row list keeps one tab stop, on the current row.
// rovingTabindex returns 0 for the row that holds it and -1 for every other
// row. When no row is current (null, an empty id, or an id naming no
// rendered row), the first row takes the stop.
//
// The fallback keeps the keyboard entering every list on a row, whatever the
// selection does. NavigationDrawer.vue and ReferencesNavDrawer.vue call this
// for all three lists: the editor outline, the notes list and the reference
// panel.

export function rovingTabindex(currentId, rowIds, rowId) {
  if (!Array.isArray(rowIds) || rowIds.length === 0) return -1
  const stopId = rowIds.includes(currentId) ? currentId : rowIds[0]
  return rowId === stopId ? 0 : -1
}

// isRowActivationKey reports whether a key selects the focused row: Enter or
// Space. Each row handler preventDefaults the key first: Enter's native
// button activation would bubble a click and select twice, Space would
// scroll.
export function isRowActivationKey(key) {
  return key === 'Enter' || key === ' '
}

// rowFocusIndex maps a movement key onto the row to focus, or null for any
// other key. ArrowDown and ArrowUp move one row, clamped at the first and
// last row without wrapping. Home reaches the first row, End the last row.
// Movement is focus-only: callers preventDefault the key and focus the row
// with preventScroll, and no list selects on a movement key.
export function rowFocusIndex(key, index, count) {
  if (index < 0 || index >= count) return null
  if (key === 'ArrowDown') return Math.min(count - 1, index + 1)
  if (key === 'ArrowUp') return Math.max(0, index - 1)
  if (key === 'Home') return 0
  if (key === 'End') return count - 1
  return null
}
