// One rule, one convention: a <button> in a .vue template names a shared class.
//
// This is the rule that retires the source-scanning test that used to assert the
// same thing (SPEC.md revision 15, S-183). The convention matters because the
// five button surfaces share one border, one height and one ink; a button that
// names none of the classes is drawn by the browser's default and looks like it
// belongs to another application. The test could only read the file text and
// report a list of offenders; a rule reports the element, with its line, in the
// same pass as every other lint error, so the coding agent sees it before it
// reaches a test run.
//
// The class list is imported rather than repeated, so the rule, the browser audit
// and the component tests cannot disagree about it.

import { CONTROL_CLASSES, CONTROL_EXCEPTIONS } from '../../src/constants/controlClasses.js'

const CLASS_ATTRIBUTE = /(?::?class)="([^"]*)"/g

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'every <button> names one of the shared control classes',
    },
    schema: [],
    messages: {
      unclassified:
        'This <button> names {{declared}}, which is no shared class ({{classes}}) and no exception ({{exceptions}}).',
    },
  },

  create(context) {
    const source = context.sourceCode

    // The template is a second AST. vue-eslint-parser hands it over through this
    // service, and a plain VElement visitor sees nothing without it.
    const visitTemplate = {
      VElement(node) {
        if (node.name !== 'button') return

        // The start tag's own text, so a class on a child element cannot satisfy
        // the rule for its parent.
        const tag = source.getText(node.startTag)
        if ([...CONTROL_CLASSES, ...CONTROL_EXCEPTIONS].some((name) => tag.includes(name))) return

        const declared = [...tag.matchAll(CLASS_ATTRIBUTE)].map((match) => match[1]).join(' ').trim()
        context.report({
          node,
          messageId: 'unclassified',
          data: {
            classes: CONTROL_CLASSES.join(', '),
            exceptions: CONTROL_EXCEPTIONS.join(', '),
            declared: declared || 'no class',
          },
        })
      },
    }

    const services = source.parserServices
    if (typeof services?.defineTemplateBodyVisitor === 'function') {
      return services.defineTemplateBodyVisitor(visitTemplate)
    }
    return visitTemplate
  },
}
