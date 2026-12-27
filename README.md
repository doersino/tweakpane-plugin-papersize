# tweakpane-plugin-papersize

A *papersize* input plugin for [Tweakpane](https://tweakpane.github.io/docs/). It binds an object `{x: width, y: height}` in millimeters and provides two number fields plus an expandable, to-scale paper pad.

![](screenshot.png)

**Note:** Versions match Tweakpane major versions (*e.g.*, [v4.0.1](https://github.com/doersino/tweakpane-plugin-papersize/releases/tag/v4.0.1) is [compatible with](https://github.com/cocopon/tweakpane/issues/396#issuecomment-1418929095) Tweakpane 4.0.0 and subsequent minor releases) but minor/patch versions may differ (due to bug fixes and improvements both here and there).

## Installation

### Browser

Download the most recent release from [here](https://github.com/doersino/tweakpane-plugin-papersize/releases).

```html
<script type="module">
  import {Pane} from 'tweakpane.js';
  import * as PaperSizePlugin from 'tweakpane-plugin-papersize.js';

  const pane = new Pane();
  pane.registerPlugin(PaperSizePlugin);
</script>
```

You can also dynamically load the latest...

```js
import * as PaperSizePlugin from 'https://unpkg.com/tweakpane-plugin-papersize';
```

...or a fixed...

```js
import * as PaperSizePlugin from 'https://unpkg.com/tweakpane-plugin-papersize@4.0.0/dist/tweakpane-plugin-infodump.js';
```

...version via [UNPKG](https://unpkg.com) if you're just quickly testing something (personally, I don't trust services like that for permanent, let alone production, use).

### Package

You can install with `npm`:

```
npm install tweakpane-plugin-papersize
```

And import it like so.

```js
import {Pane} from 'tweakpane';
import * as PaperSizePlugin from 'tweakpane-plugin-papersize';

const pane = new Pane();
pane.registerPlugin(PaperSizePlugin);
```

## Usage

```js
const params = {size: {x: 297, y: 210}};

pane.addBinding(params, 'size', {
  view: 'papersize',
  label: 'size (mm)',
  min: 40,
  max: 420,
  step: 1,
  snapPx: 6,
  expanded: false,
});
```

The pad snaps to common paper sizes. The optional `snapPx` parameter controls the snapping distance in screen pixels (default: `6`); set it to `0` to disable snapping. Hold **Shift** while dragging to preserve the aspect ratio, and hold **Alt** to disable snapping. The bound value is committed when dragging ends.

Custom size presets can be supplied as `[name, width, height]` tuples:

```js
pane.addBinding(params, 'size', {
  view: 'papersize',
  presets: [
    ['A4', 297, 210],
    ['Letter', 279.4, 215.9],
  ],
});
```

## Development

### Quick start

Clone this repository, then:

* Install dependencies:

  ```sh
  npm install
  ```

* Build and watch changes, and serve the browser lab:

  ```sh
  npm start
  ```

  Then open `http://localhost:8080/test/browser.html` if it doesn't open automatically.

* Alternatively, build the JavaScript and declaration files:

  ```sh
  npm run build
  ```

* Run the lint checks:

  ```sh
  npm test
  ```

* Format TypeScript and Sass:

  ```sh
  npm run format
  ```

* Cutting a release:

  ```sh
  npm run assets
  ```

  Then `git push` the current state of the code, upload the resulting ZIP file to GitHub (create a release with tag etc., name like "v4.0.0"), and don't forget to run `npm publish`.

### File structure

```text
|- src
|  |- sass ............ Plugin CSS
|  |- index.ts ........ Entrypoint
|  |- plugin.ts ....... Plugin
|  |- controller.ts ... Controller for the custom view
|  `- view.ts ......... Custom view
|- dist ............... Compiled files and declarations
|- scripts ............ Release asset helpers
`- test
   `- browser.html .... Plugin lab
```
