// The shared button classes (SPEC.md revision 15, S-183 and S-184).
//
// Every <button> in the app carries one of these, so the five surfaces that draw
// buttons agree on how tall a control is, how its border is drawn and what ink it
// takes. The two exceptions draw something the classes cannot: `color-swatch`
// shows a colour and `add-btn` is the plus sign in the outline drawer.
//
// The list lives here because three different mechanisms need it — the ESLint rule
// that reads the source, the browser audit that reads the painted page, and any
// test that checks a component's class. A second copy is a list that drifts.

export const CONTROL_CLASSES = [
  'action-button',
  'control-borderless',
  'control-row',
  'control-segment',
  'accordion-header',
]

export const CONTROL_EXCEPTIONS = ['add-btn', 'color-swatch']

export const isControlClass = (name) =>
  CONTROL_CLASSES.includes(name) || CONTROL_EXCEPTIONS.includes(name)
