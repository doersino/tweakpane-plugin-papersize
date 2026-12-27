import {
	BaseInputParams,
	BindingTarget,
	createPlugin,
	InputBindingPlugin,
	parseRecord,
} from '@tweakpane/core';

import {PaperSizeController, PaperSizeOptions} from './controller';
import {PaperSize, PaperSizePreset} from './view';

export interface PaperSizeInputParams
	extends BaseInputParams,
		PaperSizeOptions {
	view: 'papersize';
}

const isSize = (value: unknown): value is PaperSize => {
	if (typeof value !== 'object' || value === null) return false;
	const size = value as Record<string, unknown>;
	return typeof size.x === 'number' && typeof size.y === 'number';
};

const isPreset = (value: unknown): value is PaperSizePreset =>
	Array.isArray(value) &&
	value.length === 3 &&
	typeof value[0] === 'string' &&
	typeof value[1] === 'number' &&
	typeof value[2] === 'number';

const isPresets = (value: unknown): value is PaperSizePreset[] =>
	Array.isArray(value) && value.every(isPreset);

const parsePresets = (value: unknown): PaperSizePreset[] | undefined =>
	isPresets(value) ? value : undefined;

// InputBindingPlugin<In, Ex, P> receives the external value, converts it to the
// internal {x, y} value, and creates the controller for the custom view.
export const TweakpanePaperSizePlugin: InputBindingPlugin<
	PaperSize,
	PaperSize,
	PaperSizeInputParams
> = createPlugin({
	id: 'input-papersize',
	type: 'input',

	accept(exValue: unknown, params: Record<string, unknown>) {
		if (!isSize(exValue)) return null;
		const result = parseRecord<PaperSizeInputParams>(params, (p) => ({
			view: p.required.constant('papersize'),
			min: p.optional.number,
			max: p.optional.number,
			step: p.optional.number,
			snapPx: p.optional.number,
			expanded: p.optional.boolean,
			presets: p.optional.custom(parsePresets),
		}));
		return result ? {initialValue: exValue, params: result} : null;
	},

	binding: {
		reader(_args) {
			return (exValue: unknown): PaperSize =>
				isSize(exValue) ? {x: exValue.x, y: exValue.y} : {x: 0, y: 0};
		},
		writer(_args) {
			return (target: BindingTarget, value: PaperSize) => {
				target.write({x: value.x, y: value.y});
			};
		},
		equals(a, b) {
			return a.x === b.x && a.y === b.y;
		},
	},

	controller(args) {
		return new PaperSizeController(args.document, {
			value: args.value,
			viewProps: args.viewProps,
			params: args.params,
		});
	},
});
