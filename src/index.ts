import {TweakpanePaperSizePlugin} from './plugin';

// The identifier of the plugin bundle.
export const id = 'papersize';

// This plugin template injects compiled CSS by @rollup/plugin-replace.
// See rollup.config.js for details.
export const css = '__css__';

// Export the plugin(s) as constant `plugins`.
export const plugins = [TweakpanePaperSizePlugin];
