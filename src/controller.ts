import {
	createPointAxis,
	parseNumber,
	PointAxis,
	PointNdAssembly,
	PointNdTextController,
	Value,
	ValueController,
	ViewProps,
} from '@tweakpane/core';

import {PaperSize, PaperSizePreset, PaperSizeView} from './view';

export interface PaperSizeOptions {
	min?: number;
	max?: number;
	step?: number;
	snapPx?: number;
	expanded?: boolean;
	presets?: readonly PaperSizePreset[];
}

interface Config {
	value: Value<PaperSize>;
	viewProps: ViewProps;
	params: PaperSizeOptions;
}

const PRESETS: PaperSizePreset[] = [
	['A6', 148, 105],
	['A5', 210, 148],
	['A4', 297, 210],
	['A3', 420, 297],
];
const DEFAULT_SNAP_PX = 6; // default snapping distance in screen pixels
const PAPER_SIZE_ASSEMBLY: PointNdAssembly<PaperSize> = {
	toComponents: (value) => [value.x, value.y],
	fromComponents: (components) => ({
		x: components[0],
		y: components[1],
	}),
};

export class PaperSizeController
	implements ValueController<PaperSize, PaperSizeView>
{
	public readonly value: Value<PaperSize>;
	public readonly view: PaperSizeView;
	public readonly viewProps: ViewProps;
	private readonly textController: PointNdTextController<PaperSize>;
	private readonly min: number;
	private readonly max: number;
	private readonly step: number;
	private readonly snapPx: number;
	private readonly presets: readonly PaperSizePreset[];

	constructor(doc: Document, config: Config) {
		const params = config.params;
		this.value = config.value;
		this.viewProps = config.viewProps;
		this.min = params.min ?? 1;
		this.max = params.max ?? 500;
		this.step = params.step ?? 1;
		this.snapPx = params.snapPx ?? DEFAULT_SNAP_PX;
		this.presets = params.presets ?? PRESETS;

		this.view = new PaperSizeView(doc, {
			value: this.value,
			viewProps: this.viewProps,
			max: this.max,
			presets: this.presets,
			clamp: (value) => this.clamp_(value),
		});
		this.textController = new PointNdTextController(doc, {
			assembly: PAPER_SIZE_ASSEMBLY,
			axes: this.createAxes_(),
			parser: parseNumber,
			value: this.value,
			viewProps: this.viewProps,
		});
		this.view.textElement.appendChild(this.textController.view.element);
		this.view.inputs = this.textController.textControllers.map(
			(controller) => controller.view.inputElement,
		);
		this.bindEvents_();
		if (params.expanded) this.toggle_(true);
	}

	private createAxes_(): PointAxis[] {
		return (['x', 'y'] as const).map((key) =>
			createPointAxis({
				constraint: {
					constrain: (value: number) => this.clamp_(value),
				},
				initialValue: this.value.rawValue[key],
				params: {min: this.min, max: this.max, step: this.step},
			}),
		);
	}

	private bindEvents_(): void {
		this.view.toggleButton.addEventListener('click', () => this.toggle_());
		this.view.pad.addEventListener('pointerdown', (event) =>
			this.onDown_(event),
		);
	}

	private toggle_(force?: boolean): void {
		this.view.setExpanded(force);
	}

	private clamp_(value: number): number {
		return Math.min(
			this.max,
			Math.max(this.min, Math.round(value / this.step) * this.step),
		);
	}

	private set_(value: PaperSize): void {
		const nextValue = {
			x: this.clamp_(value.x),
			y: this.clamp_(value.y),
		};
		this.value.setRawValue(nextValue);
		this.view.refresh_(nextValue);
	}

	// Pad coordinates (mm) of a pointer event.
	private mm_(event: PointerEvent): [number, number] {
		const rect = this.view.svg.getBoundingClientRect();
		const unitsPerCssPixel = 312 / rect.width; // viewBox units per CSS pixel
		return [
			((event.clientX - rect.left) * unitsPerCssPixel - 6) / this.view.k,
			((event.clientY - rect.top) * unitsPerCssPixel - 6) / this.view.k,
		];
	}

	// Snap to the nearest preset corner within snapPx screen pixels; with Shift
	// (keep ratio) only along the diagonal.
	private snap_(x: number, y: number, keepRatio: boolean): [number, number] {
		const rect = this.view.svg.getBoundingClientRect();
		const tolerance = (this.snapPx * (312 / rect.width)) / this.view.k; // in mm
		let best: [number, number] | null = null;
		let bestDistance = tolerance;
		for (const [, width, height] of this.presets) {
			for (const [presetWidth, presetHeight] of [
				[width, height],
				[height, width],
			] as [number, number][]) {
				if (presetWidth > this.max || presetHeight > this.max) continue;
				if (keepRatio && Math.abs(presetWidth / presetHeight - x / y) > 0.01)
					continue;
				const distance = Math.hypot(x - presetWidth, y - presetHeight);
				if (distance < bestDistance) {
					bestDistance = distance;
					best = [presetWidth, presetHeight];
				}
			}
		}
		return best || [x, y];
	}

	private onDown_(event: PointerEvent): void {
		if (event.button > 0) return;
		event.preventDefault();
		const pad = this.view.pad;
		try {
			pad.setPointerCapture(event.pointerId);
		} catch {
			// Synthetic events have no capturable pointer.
		}
		const start = {...this.value.rawValue};
		const ratio = start.x / start.y;
		let current: PaperSize = start;
		const move = (moveEvent: PointerEvent): void => {
			let [x, y] = this.mm_(moveEvent);
			if (moveEvent.shiftKey) {
				// Keep aspect ratio: project onto the diagonal.
				const projection = (x * ratio + y) / (ratio * ratio + 1);
				x = projection * ratio;
				y = projection;
			}
			if (!moveEvent.altKey) {
				[x, y] = this.snap_(x, y, moveEvent.shiftKey);
			}
			current = {x: this.clamp_(x), y: this.clamp_(y)};
			this.view.preview_(current); // Preview only; set the value on release.
		};
		move(event);
		const onMove = (moveEvent: PointerEvent): void => move(moveEvent);
		const onUp = (upEvent: PointerEvent): void => {
			pad.removeEventListener('pointermove', onMove);
			pad.removeEventListener('pointerup', onUp);
			pad.removeEventListener('pointercancel', onUp);
			if (upEvent.type === 'pointerup') move(upEvent);
			this.set_(upEvent.type === 'pointerup' ? current : start);
		};
		pad.addEventListener('pointermove', onMove);
		pad.addEventListener('pointerup', onUp);
		pad.addEventListener('pointercancel', onUp);
	}
}
