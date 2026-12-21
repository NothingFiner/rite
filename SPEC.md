# 5.19a — Reference entries: one flat record, three kinds

Approved sentence list for the spec-to-tests stage. The tests are written and
red; they define what "done" means. This file is the implementer's whole
context.

Part of 5.19. 5.19b (`[[…]]` links in notes) and 5.19c (spellcheck vocabulary
sync) are separate specs and are **not** in scope here.

## Context

### Why this exists

5.19 was deferred by 5.17's spec with one sentence: *"`[[…]]` links, characters
in chapters, and custom words with where they are used … their own data model."*
This spec is that data model.

The approved model collapses the three ideas into **one flat record with a
kind**:

```js
ReferenceEntry {
  id,
  kind: 'term' | 'character' | 'place',
  name,
  definition,        // markdown; '' is legal
  aliases: [],
  tags: [],          // flat organisation, all kinds
  facts: [],         // [{ label, value }]
  includedSections: [],  // source: manual "appears in" additions
  excludedSections: [],  // source: manual removals of wrong matches
}
```

A **custom word is a `term` entry**. Defining it fills `definition`; leaving it
empty is a valid, undefined glossary entry. A **place** is term-shaped: it
carries no field a term does not.

### Source vs cache — the one rule

`VOCABULARY.md` is the authority:

- **Source** is authored, permanent, lives in the `.rite`. Entries are source.
- **Cache** is derived and disposable. *Where an entry appears* is derived from
  a scan of the manuscript, and is **never stored on the entry**.

The two arrays `includedSections` / `excludedSections` are source because a
human made them. The derived list is recomputed on read.

### The worked example the tests pin

An entry `Izildar Qualen` (alias `Essidor Agjadoff`), an entry `Izildar` (a
minor character sharing the first name), and an entry `Qualen Square` (a place).
Mentions match **whole names and aliases, longest first**, so:

- `Izildar Qualen` in the text belongs to the full-name entry only.
- `Essidor Agjadoff` belongs to it through the alias.
- a bare `Izildar` belongs to the minor character.

If a bare `Izildar` is also an alias of the first entry, the match is genuinely
ambiguous; manual inclusion/exclusion is how the writer fixes it.

### Vocabulary this spec must add

`VOCABULARY.md` says new terms enter it **before** they are used. The
implementation PR must update it in the same change:

- **Reference entry** — an authored record about the manuscript's world. Source.
- **Place** — a reference entry of kind `place`, term-shaped.
- **Glossary** — rewrite: the surface listing `term` and `place` entries,
  defined or not. It is no longer "authored term and definition only", and the
  old warning against calling a custom-word list a glossary is superseded by
  this model.

### What already exists — reuse it, do not rebuild it

- **`Notes`** is the template for a new additive `.rite` record:
  `src-tauri/src/notes.rs` (struct + `serde(default)`),
  `RiteFile.notes` (`src-tauri/src/history.rs`),
  `AppState.notes` (`src-tauri/src/state.rs`),
  `retrieve_notes` / `update_notes` (`src-tauri/src/commands.rs`),
  the load in `open_document`, and `build_rite_file`.
- **`useNotes.js`** is the template for pure record helpers: it returns new
  records, never mutates.
- **`useSectionFormat.js` → `sectionDisplayTitle`** is the naming rule for
  chapters. Do not derive a chapter title any other way.
- **`search_document`** (`src-tauri/src/commands.rs`) already walks every
  paragraph's `TextRun.content`. The mention scan uses the same walk shape; it
  does not need Rust, because it is a pure function over `doc`.
- **`ReferencesNavDrawer.vue` / `ReferencesView.vue` / `NotesView.vue`** are the
  shipped References surfaces. The three-surface control exists in the mock-ups
  (`~/Projects/rite-mockups/reference-view-v3.html`) but **not in the code**;
  build it here.

### DOM contract the tests pin

Only these selectors are contract. Everything else — file layout, component
names, props, CSS — follows the component you are touching.

| Selector | Meaning |
|---|---|
| `.surface-tab[data-surface="outline\|characters\|glossary"]` | the drawer-head control; all three enabled |
| `.reference-entry[data-entry-id]` | one row on the Characters or Glossary surface; the active row carries `selected` |
| `.reference-empty` | the empty surface message |
| `.reference-add` | the add control |
| `[data-add-kind="term\|character\|place"]` | its three options |
| `.reference-entry-view` | the detail page root |
| `.reference-definition` | rendered markdown definition |
| `.reference-definition-empty` | the empty state when no definition exists |
| `.reference-definition-source` | the editable definition field |
| `.reference-save` | commit the definition, including an edit that `.reference-definition-edit` reopened |
| `.reference-alias` / `.reference-tag` / `.reference-fact` | detail chips and rows |
| `.reference-alias-input` / `.reference-alias-add` / `.reference-alias-remove` | add an alias, and remove one |
| `.reference-name` / `.reference-name-error` | the entry's name field, committed on blur or Enter, and the refusal naming the entry that owns the name. The page hides a stale refusal as soon as the field changes |
| `.reference-entry-heading` | the entry's display name at the top of its page |
| `.reference-definition-edit` / `.reference-edit-cancel` | edit a committed definition, and abandon the edit |
| `.reference-kind-toggle` | switch an entry between term and place |
| `.reference-mention-add` / `.reference-section-option[data-section-id]` | a select listing the sections the entry is not already shown in, and one option per section |
| `.surface-tabs[role="tablist"]` / `.surface-tab[role="tab"][aria-selected]` | the surface head as one connected group with exactly one selected |
| `.regenerate-all` | the bulk summary control, in the Assistant panel |
| `.reference-mention[data-section-id]` | one "Appears in / Used in" row |
| `.reference-mention-go` | its jump control |
| `.reference-mention-remove` | remove a derived mention |
| `.reference-mention-add` | add a section by hand |
| `.reference-merge` | start a merge |
| `.reference-merge-target[data-entry-id]` | choose the entry to absorb |

### Traps this spec exists to avoid

1. **Do not store derived mentions.** Storing them turns a cache into a second
   source that drifts from the manuscript on every keystroke.
2. **Longest match, whole words.** A substring match makes `Izildar` match
   `Izildar Qualen`, which is the exact false positive the example is about.
3. **Do not put entries in `Document`.** They must stay out of exports, the
   word count, search, and version-history snapshots — exactly as `Notes` does.
4. **Do not let a merge lose manual associations.** They are source the writer
   authored; move them to the survivor.
5. **Blank names are not blank rows.** A new entry shows `Untitled term` /
   `Untitled character` / `Untitled place`, the same way an unnamed chapter
   shows `Chapter N`.

### Revision 2 — completing the surfaces

5.19a shipped the record and the read-only half. The writer could create an entry but not name it, could not correct a mention, could not re-edit a committed definition, and got no feedback when an add landed on a surface they were not looking at. S-026 onward close that gap. The DOM table states the commit trigger, the picker's control type and the reuse of `.reference-save` for edits, because a test that finds no element cannot tell a missing feature from an unstated contract. They are new behaviour, not bug fixes: the earlier sentences were satisfied as written.

Decisions the implementer needs:

- **Naming is in place on the entry page**, committed the way the definition is. No `PromptModal` on create. The page heading shows the display name; a blank name reads `Untitled term` / `Untitled character` / `Untitled place` (S-026).
- **Adding an entry switches the drawer** to the surface that lists it (S-038). A term added from Characters currently lands in a list the writer cannot see, so the click reads as a no-op.
- **A committed definition keeps an edit path** (S-030–S-032): an edit control reopens the source field holding the current text, saving replaces it, cancelling discards.
- **Mentions are correctable in the UI** (S-033–S-035), and **adding a section back must clear its exclusion** (S-036). Without that last rule the control is a dead end: `deriveMentions` skips an excluded section before it looks at inclusions, so an exclusion outranks an inclusion for the same section and a removed mention can never come back.
- **Aliases are editable** (S-041–S-043). The worked example needs `Essidor Agjadoff` to trigger a mention; with aliases display-only the record cannot express it. Tags and facts stay display-only in this change.
- **`place` keeps its kind but loses its own creation button.** Glossary's single add control creates a term, and the page switches an entry between term and place (S-047). Character is not switchable — that would move the entry to another surface. The two kinds are structurally identical today; the kind survives because it is single-valued, schema-bearing, already persisted, and the only place future place-specific fields can attach. Dropping it needs a schema migration and is not this change.
- **The References panel is permanent in the References view** (retired in revision 3). One 5.20a e2e sentence that made the rail button close the drawer is retired for the same reason as the Regenerate all test: it is protected, it contradicts these sentences, and only this stage may change it. It is the only navigation for entries: closing it leaves the view showing "Choose an entry in the drawer." with no drawer to choose from. It stays collapsible in every other view, where it is a tool drawer over the text. Closing another panel while in References must fall back to it, not to no panel.
- **Regenerate all belongs to the Assistant panel** (S-045–S-046). It refreshes every section summary, which is a manuscript-wide action; it was sitting in the References drawer. Moving it supersedes the 5.20a drawer sentences that pinned the control's old home: their unit tests are removed, the per-section regenerate they also guarded stays where it was, and `SPEC-5.20-references.md` records the supersession. A coder cannot resolve this class of conflict, because the old test is protected — the spec stage has to retire it.
- **Surface head and add control reuse existing chrome.** The connected tab group is `.view-tabs` in `Toolbar.vue`; the plus is `.add-btn` in `NavigationDrawer.vue`. Design directives, not testable — do not invent a third style.
- **The References rail icon is out of scope.** It draws a bookmark where a library glyph belongs; that change was deferred and must not ride on this one.
- **`VOCABULARY.md` still lacks Reference entry / Place / Glossary.** 5.19a's spec requires them in the same change. That duty was not done and carries over to this one.

The rail-icon sentence was removed from the approved list when the icon work was deferred, and it has no ID here on purpose: this file is scanned for every `S-nnn` token, and an ID with no test reads as a missing test. The three panel-preservation sentences were tagged `e2e`, not `unit`: they are `App.vue` shell behaviour, and the repository has no `App` mount test, so a unit test would require a helper that does not exist — that would be implementation, not a sentence.

One further sentence was withdrawn after S-006 was revised. It mapped an entry kind to its drawer surface, so the shell could switch the drawer after a cross-surface add. With one add control per surface, an add always creates an entry the current surface lists: nothing to switch to, and no consumer for the helper. S-038 was reworded for the same reason, because its old text ("add a term from the Characters surface") described an action the revision removed. Neither is listed with an ID, for the reason above.

## Sentences

| ID | Layer | Sentence |
|---|---|---|
| S-001 | rust | it should store a references record in the `.rite` file beside the notes record, and read a file without one as an empty record |
| S-002 | unit | it should keep one flat list of reference entries, each with an id, a kind, a name, a definition, aliases, tags and facts |
| S-003 | unit | it should support three kinds — term, character and place — and give a place the same shape as a term |
| S-004 | unit | it should offer Outline, Characters and Glossary in the References drawer head, with all three enabled |
| S-005 | unit | it should list character entries on the Characters surface and term and place entries on the Glossary surface |
| S-006 | unit | it should show one add control on each reference surface, creating an entry of that surface's kind — a character on Characters, a term on Glossary — and show no add control on Outline |
| S-007 | unit | it should create an entry of the chosen kind, select it, and show it as `Untitled term` / `Untitled character` / `Untitled place` until it is named |
| S-008 | unit | it should render an entry's definition as markdown, and show an empty definition as an editable empty state |
| S-009 | unit | it should show an entry's aliases, tags and facts beside its definition |
| S-010 | unit | it should derive the sections an entry appears in by scanning manuscript paragraphs for its name and aliases as whole words |
| S-011 | unit | it should give a mention to the longest matching name or alias, so `Izildar Qualen` does not also count as `Izildar` |
| S-012 | unit | it should let the writer remove a derived mention from a section, and keep that exclusion in the saved record |
| S-013 | unit | it should let the writer add a section to an entry's appears-in list by hand, and keep that inclusion in the saved record |
| S-014 | unit | it should merge two entries into the chosen survivor, absorbing the other's name and aliases, unioning tags and facts, and keeping the survivor's non-empty definition |
| S-015 | unit | it should move the merged entry's inclusions and exclusions to the survivor and remove the merged entry |
| S-016 | unit | it should save and load the references record through one command pair, so a reopened file shows the same entries |
| S-017 | unit | it should refuse to create or rename an entry to a name another entry already uses, and say which entry owns it |
| S-018 | unit | it should show an empty Characters and Glossary surface for a document with no entries, with no error |
| S-019 | unit | it should keep reference entries out of the word count and out of search results |
| S-020 | rust | it should keep reference entries out of the text and DOCX exports and out of version-history snapshots |
| S-021 | e2e | it should add a term, define it, reopen the file, and show the definition |
| S-022 | e2e | it should show a character's appears-in sections and jump to one |
| S-023 | e2e | it should merge two entries and show the survivor carrying both names |
| S-024 | e2e | it should switch between Outline, Characters and Glossary without leaving References |
| S-026 | unit | it should show the selected entry's name as its page heading, and `Untitled term` / `Untitled character` / `Untitled place` while the name is blank |
| S-027 | unit | it should let the writer commit a new name for the selected entry and keep it in the saved record |
| S-028 | unit | it should refuse a name another entry already owns when the writer commits it, name the owning entry, and leave the record unchanged |
| S-029 | unit | it should clear the name error when the writer changes the field to a name no entry owns |
| S-030 | unit | it should offer an edit control on a rendered definition that reopens the source field holding the current definition |
| S-031 | unit | it should replace an entry's definition when the writer saves an edit to a rendered definition |
| S-032 | unit | it should leave the definition unchanged when the writer cancels an edit |
| S-033 | unit | it should offer a remove control on every appears-in row that excludes that section and removes the row |
| S-034 | unit | it should offer an add control listing the sections this entry is not already shown in, and no others |
| S-035 | unit | it should add the chosen section to an entry's appears-in rows even when the entry's name does not occur in that section, and keep it in the saved record |
| S-036 | unit | it should clear a section's exclusion when the writer adds that section by hand, so a removed mention can be restored |
| S-037 | e2e | it should name a character, show the sections its name appears in, and keep the name after reopening the file |
| S-038 | e2e | it should add an entry from the Characters surface, show the new row selected in the drawer, and open its page with the untitled heading |
| S-039 | e2e | it should remove a mention, then add the same section back by hand, and show the row again |
| S-040 | rust | it should keep reference entries out of the DOCX export |
| S-041 | unit | it should let the writer add an alias to the selected entry and keep it in the saved record |
| S-042 | unit | it should let the writer remove an alias from the selected entry |
| S-043 | unit | it should treat an alias as a mention trigger, so a section containing only the alias appears in the entry's appears-in rows |
| S-044 | unit | it should render Outline, Characters and Glossary as one connected tab group in which exactly one surface is marked selected |
| S-045 | unit | it should show Regenerate all in the Assistant panel and not in the References drawer |
| S-046 | e2e | it should regenerate all summaries from the Assistant panel |
| S-047 | unit | it should let the writer switch an entry between the term and place kinds on its page, and refuse any other kind change |

## Where the earlier revisions live

Revisions 3 to 14 are shipped and are archived in `docs/spec-history.md`. Each
one is implemented, and the sentences it approved are enforced by the tests it
produced, so the text is history rather than context. Revision numbers are kept
in the archive, because test comments cite them.

## Revision 15 — every button is a kind, and every kind has an ink

### Context

Revision 9 named four control kinds and styled them from tokens. It never
required a button to be one of them. Measured across `src/**/*.vue`, there are
95 `<button>` elements and 53 of them carry no kind at all: `tool-btn`,
`search-btn`, `note-save`, `ai-test-btn`, `history-action`, `llm-tab`,
`diff-nav-prev`, `nav-delete`, `btn-ghost`, `thesaurus-synonym`, `color-swatch`
and more. Each one invents its own ink.

The toolbar's Assistant toggle is the clearest symptom. It carries no kind, so
it takes `--text-secondary`, which the chrome publishes as the theme's ink at
60%. Its neighbours in the activity bar are kinded and take the full control
ink. On Mist the toggle resolves to 1.95:1 against the toolbar while the icons
beside it are at 3.27:1, and on Cream nothing in the chrome clears the text
floor. Naming the toggle would fix one button. Requiring a kind fixes the class
of defect.

### Decisions

- **Five kinds, and nothing else.** A button carries `.action-button` (a
  bordered action), `.control-borderless` (a ghost action), `.control-row` (a
  control that is a list row), `.control-segment` (one segment of a segmented
  set) or `.accordion-header` (a disclosure trigger).
- **Two named exceptions.** `.add-btn` is round because its shape is the
  control, and `.color-swatch` shows a colour as its content. Both keep their
  own class and take their ink from the same control tokens as the kinds.
- **A kind's ink is the control ink.** `--control-text` at rest,
  `--control-text-hover` under the pointer, `--control-text-active` when chosen,
  and `--control-on-primary` on a filled primary. No button paints
  `--text-secondary`, which is the muted ink of a passive label.
- **Two floors, and only one of them is in doubt.** The resting control ink
  (`--text-primary`) over the surface a kind publishes clears 4.5:1. It already
  does: measured over the paper the chrome sits on, the worst case is 4.50. The
  chosen state paints the accent over the accent tint and misses the floor in
  nine themes; that is the contrast-mode work recorded with the chosen-state
  decision, and it is out of scope here.
- **The mark ink is the secondary token.** `--text-secondary` is published as
  the theme's ink at 60%, and it is what a glyph paints when its button has no
  kind. It clears 3:1 in four themes and misses it in the other six.
- **The surface is what the chrome publishes.** The chrome's surface is
  `uiGlassBg` composited over `uiBase`, and the paper's surface is the theme's
  `bg`. A tint that drags a light paper toward the near-black base is not a
  surface a control may sit on.
- **The audit has two legs.** A source leg reads every `<button>` tag in
  `src/**/*.vue`, so a button no test can open still counts. A runtime leg
  visits the surfaces the app can open and checks the ink it actually paints.

### DOM contract

| Hook | Meaning |
|---|---|
| `.action-button` | a bordered action (revision 14) |
| `.control-borderless` | a ghost action |
| `.control-row` | a control that is a list row |
| `.control-segment` | one segment inside `.control-segmented` |
| `.accordion-header` | a disclosure trigger |
| `.add-btn` | the round add control, an exception |
| `.color-swatch` | a colour sample, an exception |

The runtime leg covers the editor, the three left drawers, the assistant, the
references view and the history view.

The first sentence drafted for this revision asked for the text floor on the
kind's resting ink. Measured across all ten themes that ink already clears it,
so the test could only pass at baseline, and a test that cannot fail is not a
test. Its intent survives in the mark-floor sentence below and in the runtime
ink audit.

### Sentences

| ID | Layer | Sentence |
|---|---|---|
| S-182 | unit | it should give every control kind mark that clears the 3:1 floor for a non-text object, in every theme |
| S-183 | e2e | it should render every button in the app through one of the shared kinds, so no button is styled by a class of its own |
| S-184 | e2e | it should paint every button’s ink from a control token, so no button takes the muted ink of a passive label |

### Traps

1. **Do not satisfy a floor by lightening the ink alone.** The surface has to
   clear it too, or a light theme stays muddy and a dark one goes glaring.
2. **Do not add a sixth kind for one button.** The five cover the shapes the app
   has. A new kind is a new vocabulary and belongs in a revision.
3. **Do not keep a button's own class off the element.** The hooks in
   `src/components/*.spec.js` and `e2e/*.spec.js` address buttons by class, so a
   kind is added beside the class, never instead of it.
4. **Do not exempt a button by name in the audit.** The two exceptions are
   classes, so a third one cannot be smuggled in as a file path.
5. **Do not measure the muted ink as a button's ink.** A muted label beside a
   control is not a control.

### Out of scope

- Non-button controls: inputs, selects, textareas, checkboxes.
- Chips, which are spans.
- The look of the glass beyond the floors above.
- The Stats view in History, the entry page padding and the contrast mode.

## Revision 16 — one outline row, two lists

### Context

The app lists the manuscript's sections twice. `NavigationDrawer.vue` draws the
Sections drawer, and `ReferencesNavDrawer.vue` draws the outline inside the
References view. Both read `sectionDisplayTitle` from the same document, and
both rows already carry `.control-row`, which revision 9 gave them so they
could not drift apart in size. Everything else drifted.

| | Sections drawer | References outline |
|---|---|---|
| row element | `<li>` wrapping `button.nav-row-control` | `button.notes-entry` |
| chapter vs section | every row 600, no indent | chapter 600, section 400 and indented 18px |
| current row | hover background, ink unchanged | accent wash, 2px inset accent bar, accent ink |
| page number | yes | no |

Revisions 9, 13 and 15 each fixed a class of drift by moving a rule into one
place. This revision does the same for the row: one display component renders
the row, and one mapping decides what a section's row looks like.

### Decisions

- **The row is a display component.** `OutlineRow.vue` is told what to paint
  through `level`, `strong`, `current` and `page`. It holds no document
  vocabulary: no chapter, no section, no outline. Any list in the app can use
  it.
- **The domain rule lives in one mapping.** A chapter maps to level 0 and
  strong, a section to level 1 and not strong, and the two section-less notes
  rows to level 0, not strong, no page. `noteEntries` and `tocItems` are the two
  producers, and both take those fields from `outlineRowFields`.
- **The callers own the extra content.** The row's trailing slot takes what a
  caller wants after the title, and the row renders none of its own. The
  Sections drawer's type, hidden, rename and delete controls are buttons, and a
  button inside the row's button is invalid, so they stay beside the row inside
  its list item. The list paints the chosen row's fill across that whole item.
- **Both lists show the page.** The References outline gains a page number, so
  it needs `getPageForBlock` threaded from the shell into `ReferencesView`.
  `noteEntries(doc, pageOf)` takes a reader from a section id to a page, and
  answers null for the two rows with no section behind them. A section's page
  is the page of its title block, which is the index `getPageForBlock` takes.
- **The References outline keeps its two section-less rows.** `Story overview`
  and `Orphaned notes` have no section behind them, so they render level 0 with
  no page. The Sections drawer lists sections, so it never has them.
- **Existing hooks stay.** The protected tests address `.nav-row-control`,
  `.notes-entry`, `.is-chapter`, `.is-section` and `.selected`, so the callers
  keep passing those classes. The row's own `is-level-1`, `is-strong` and
  `is-current` ride beside them, and the stylesheet paints from the row's
  classes.

### DOM contract

| Hook | Meaning |
|---|---|
| `.outline-row` | the shared row, on a native `button` |
| `.outline-row.is-level-1` | indented one step under its chapter |
| `.outline-row.is-strong` | heavier title weight |
| `.outline-row.is-current` | accent wash, left accent bar and accent ink |
| `.outline-row-title` | the title slot, so a test can read the title alone |
| `.outline-row-page` | the page number, absent when the row has none |
| `[data-slot="trailing"]` | the caller's trailing content, after the title |

### Sentences

| ID | Layer | Sentence |
|---|---|---|
| S-186 | unit | it should render every outline row through one shared display row component, used by both the Sections drawer and the References outline |
| S-187 | unit | it should indent a row by its level alone, one step for level 1 and none for level 0 |
| S-188 | unit | it should paint a strong row's title heavier than a plain row's title, and paint nothing else differently |
| S-189 | unit | it should paint a current row with the accent wash, a left accent bar and the accent ink |
| S-190 | unit | it should render a caller's trailing content after the title, and render no trailing content of its own |
| S-191 | unit | it should show the page number it is given, and no page when it is given none |
| S-192 | unit | it should give the same section the same level, weight and page in both lists, because both lists take them from one mapping |
| S-193 | e2e | it should show a section identically in both lists, and list the story overview and the orphaned draft only in the References outline |

### Traps

1. **Do not move document vocabulary into the row.** A `kind` prop would make
   the component a section list, and the next list to use it would lie.
2. **Do not let the callers pass the weight and the indent.** That is the
   arrangement that produced the drift, one level up.
3. **Do not drop the callers' own classes.** The protected tests find rows by
   `.nav-row-control`, `.notes-entry` and `.selected`.
4. **Do not restyle the reference-entry rows.** Characters and Glossary rows are
   a different list and stay as they are.
5. **Do not give the row a page it was not handed.** A row with no section shows
   no number, not a zero.
6. **Do not let the row inherit a weight.** The drawer's own `<li>` is 600, so
   an indented section would inherit it. The row states its own weight.
7. **Do not decorate the page.** The row prints the number alone, because both
   lists are compared on that text.
8. **Do not put a button in the trailing slot.** The row is a button, and a
   nested button is invalid. Interactive controls sit beside it.

### Out of scope

- The Characters and Glossary rows.
- The Notes page's own headers.
- Drag-reorder, rename and the type and hidden toggles, which keep working as
  they do now.

---

## Revision 17 — the chosen state is a bar, not a colour

### Why this exists

Revision 15 recorded the chosen state as a known miss and deferred it: the
accent ink over the accent tint clears 4.5:1 in one theme of ten, and misses
even 3:1 in five. Sky, the worst, paints gold on gold at 2.05:1.

The decision this revision records is **not a floor**. A reader may prefer a
soft surface. The palette is the writer's to choose, and a lighter chosen state
is a preference, not a defect. What the app owes is a chosen state a reader can
find. So the accent tint stays as the cue, the label becomes the ink every other
row already uses, and a 2px left bar carries the signal.

### What the tokens do today

| | chrome (`style.css`) | paper (`paperPalette.js`) | paints |
|---|---|---|---|
| `--control-text-active` | `var(--accent)` | `theme.accent` | the label of a chosen control |
| `--control-active-bg` | `var(--accent-bg)`, accent at 25% | accent at 25% | the wash under it |
| the left bar | `var(--accent)` in `OutlineRow.vue` | `--note-accent` in `ReferencesNavDrawer.vue` | the chosen row's mark |

Measured over its own wash, the chosen ink runs 2.05:1 (Sky) to 6.01:1
(Midnight) across the ten presets. After this revision it runs 3.28:1 (Cream) to
7.45:1 (Mauve).

| | Mist | Sepia | Forest | Sky | Cream | Midnight | Olive | Charcoal | Sage | Mauve |
|---|---|---|---|---|---|---|---|---|---|---|
| chosen ink now | 2.29 | 2.56 | 2.44 | 2.05 | 3.41 | 6.01 | 3.81 | 3.21 | 3.28 | 2.97 |
| chosen ink after | 4.05 | 4.09 | 4.46 | 6.75 | 3.28 | 5.88 | 4.82 | 5.77 | 5.74 | 7.45 |
| bar after, over the paper | 5.20 | 5.39 | 6.24 | 8.35 | 4.50 | 8.75 | 7.84 | 8.75 | 8.09 | 10.06 |

### Decisions

1. **The chosen ink is the text ink.** `--control-text-active` resolves to
   `--text-primary` on the chrome and to `theme.text` on the paper. It is not
   the accent.
2. **The wash stays as it is.** `--control-active-bg` does not move: the accent
   at 25%. Softening or deepening it is not part of this change.
3. **The bar carries the signal, in that ink.** `OutlineRow`'s inset bar paints
   `--control-text-active`, so the mark clears 3:1 over the wash in every theme
   by construction.
4. **One owner for the chosen paint.** The scoped
   `.notes-list .notes-entry.selected` rule in `ReferencesNavDrawer.vue` is
   deleted, so `OutlineRow` is the only thing that paints a chosen outline row.
5. **No floor is promised for the chosen ink.** Cream stays at 3.28:1 over its
   own wash, below the 4.5 text floor, and that is accepted rather than fixed.
   The palette is the writer's, and a softer chosen surface is a preference.
6. **`--control-active-border` does not move.** It still borders a chosen
   bordered control and the LLM tabs, and the filled primary button reads it. An
   accent border is a different question from an accent label.

### Amended sentences

These sentences were approved in earlier revisions and now say something else.
Their tests keep their IDs and change with them.

| ID | Was | Is |
|---|---|---|
| S-120 | published `--control-text-active` as the theme's accent | as the theme's text ink |
| S-130 | painted only the chosen segment in the accent | in the theme's ink, over the accent wash |
| S-022 | painted a selected note in Forest's accent | in Forest's text ink |
| S-189 | the accent wash, a left accent bar and the accent ink | the accent wash, a left bar and the ink of an ordinary row |

### Sentences

| ID | Layer | Sentence |
|---|---|---|
| S-194 | unit | it should give a chosen control the page's text ink, and that ink should clear 3:1 over its own wash, in every theme |
| S-195 | e2e | it should keep the accent wash on a chosen row and paint its title in the ink of the row beside it, in both lists |
| S-196 | e2e | it should draw the chosen row's 2px left bar in that ink, so the bar clears 3:1 over the row's own wash, in both lists |

The two e2e sentences read hooks revision 16 already publishes: `.is-current`,
`.outline-row-title` and the inset bar. This revision adds no selector.

### Traps

1. **Delete the References rule; do not override it.**
   `.notes-list .notes-entry.selected` compiles to the same specificity as
   `.outline-row.is-current`, so which one wins is a matter of bundle order.
2. **Do not darken the wash.** The light tint is the decision, not the defect. A
   darker wash buys the ink contrast this revision declined.
3. **Do not take the chosen ink from a muted token.** `--text-secondary` and
   `--note-text-muted` are the ink of a passive label.
4. **Change both surfaces or neither.** `style.css` and `paperPalette.js`
   publish the same token name for the chrome and the paper, and changing one
   leaves the other surface accent coloured.
5. **Do not touch `--accent` or `--note-accent`.** The wash, the focus ring and
   the drag insertion line still read them.
6. **Do not restyle the drag previews.** `.nav-section.drop-above` and
   `.drop-below` are a drop target, not a chosen state.
7. **Keep the reference entries out of it.** `.reference-entry.selected` paints
   the Characters and Glossary lists and stays as it is.

### Out of scope

- The filled primary button, whose `--control-on-primary` ink misses 4.5:1 on
  four themes. That is its own revision.
- `--control-active-border`, and the chosen segmented segment, which draws no
  border at all.
- A user-facing contrast setting. This revision changes what the app paints, not
  what the writer can choose.
