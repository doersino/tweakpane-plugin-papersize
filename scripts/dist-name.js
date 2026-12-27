'use strict';

/* eslint-disable no-console */
/* eslint-env node */

const Package = require('../package.json');

// `@tweakpane/plugin-foobar` -> `tweakpane-plugin-foobar`
// `tweakpane-plugin-papersize` -> `tweakpane-plugin-papersize`
const name = Package.name
	.split(/[@/-]/)
	.reduce((comps, comp) => (comp !== '' ? [...comps, comp] : comps), [])
	.join('-');
console.log(name);
