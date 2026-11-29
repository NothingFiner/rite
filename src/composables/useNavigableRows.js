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
