// The mapping that stamps a row with its outline hierarchy fields (S-192).
// useNotes.js builds the Sections drawer with it and useNavigation.js builds
// the References outline, so a section cannot disagree with itself across
// the two lists.

// A backed section carries no page here: the drawer resolves one through
// `pageOf` and the outline through the shared pagination. Section-less rows
// have no section to start a page from, so they get `page: null` from this
// mapping directly.
export function outlineRowFields(sectionType) {
  if (!sectionType) return { level: 0, strong: false, page: null }
  if (sectionType === 'chapter') return { level: 0, strong: true }
  return { level: 1, strong: false }
}
