import {ClassName, Value, View, ViewProps} from '@tweakpane/core';

export interface PaperSize {
	x: number;
	y: number;
}

export type PaperSizePreset = readonly [string, number, number];

interface Config {
	value: Value<PaperSize>;
	viewProps: ViewProps;
	max: number;
	presets: readonly PaperSizePreset[];
	clamp: (value: number) => number;
}

const NS = 'http://www.w3.org/2000/svg';

// ClassName('ps') generates `tp-psv` and `tp-psv_*` class names.
const className = ClassName('ps');

export class PaperSizeView implements View {
	public readonly element: HTMLElement;
	public inputs: HTMLInputElement[] = [];
	public textElement!: HTMLDivElement;
	public toggleButton!: HTMLButtonElement;
	public pad!: HTMLDivElement;
	public svg!: SVGSVGElement;
	public paperElement!: SVGRectElement;
	public handleElement!: SVGRectElement;
	public dimensionsElement!: SVGTextElement;
	public k!: number;
	private readonly value: Value<PaperSize>;
	private readonly viewProps: ViewProps;
	private readonly max: number;
	private readonly presets: readonly PaperSizePreset[];
	private readonly clamp_: (value: number) => number;
	private readonly onValueChange_: () => void;

	constructor(doc: Document, config: Config) {
		this.value = config.value;
		this.viewProps = config.viewProps;
		this.max = config.max;
		this.presets = config.presets;
		this.clamp_ = config.clamp;

		this.element = doc.createElement('div');
		this.element.classList.add(className());
		config.viewProps.bindClassModifiers(this.element);
		this.build_(doc);

		this.onValueChange_ = () => this.refresh_();
		this.value.emitter.on('change', this.onValueChange_);
		config.viewProps.handleDispose(() => {
			this.value.emitter.off('change', this.onValueChange_);
		});
		this.refresh_();
	}

	private build_(doc: Document): void {
		const element = this.element;
		const header = doc.createElement('div');
		header.className = className('h');
		const button = doc.createElement('button');
		button.className = className('b');
		button.title = 'show paper';
		button.innerHTML = `<svg viewBox="0 0 12 12"><rect x="1.5" y="3" width="9" height="6" fill="none" stroke="currentColor" stroke-width="1.2"/><rect x="8" y="6.5" width="3" height="3" fill="currentColor"/></svg>`;
		this.toggleButton = button;
		header.appendChild(button);

		this.textElement = doc.createElement('div');
		this.textElement.className = className('t');
		header.appendChild(this.textElement);
		element.appendChild(header);

		const pad = doc.createElement('div');
		pad.className = className('p');
		const scale = 300 / this.max; // Draw in a 300-unit square.
		this.k = scale;
		const svg = doc.createElementNS(NS, 'svg') as SVGSVGElement;
		svg.setAttribute('viewBox', '-6 -6 312 312');
		let graphics = '';
		for (let value = 50; value < this.max; value += 50) {
			graphics += `<line class="grid" x1="${value * scale}" y1="0" x2="${
				value * scale
			}" y2="300"/><line class="grid" x1="0" y1="${
				value * scale
			}" x2="300" y2="${value * scale}"/>`;
		}
		for (const [name, width, height] of this.presets) {
			for (const [presetWidth, presetHeight] of [
				[width, height],
				[height, width],
			] as [number, number][]) {
				if (presetWidth > this.max || presetHeight > this.max) continue;
				graphics += `<rect class="preset" data-w="${presetWidth}" data-h="${presetHeight}" x="0" y="0" width="${
					presetWidth * scale
				}" height="${presetHeight * scale}"/>`;
			}
			if (width <= this.max && height <= this.max && name !== 'postcard') {
				graphics += `<text class="preset-l" x="${width * scale - 4}" y="${
					height * scale - 4
				}" text-anchor="end">${name}</text>`;
			}
		}
		svg.innerHTML = `${graphics}<rect class="paper" x="0" y="0"/><rect class="handle" width="12" height="12"/><text class="dims" x="300" y="292" text-anchor="end"></text>`;
		this.paperElement = svg.querySelector('.paper') as SVGRectElement;
		this.handleElement = svg.querySelector('.handle') as SVGRectElement;
		this.dimensionsElement = svg.querySelector('.dims') as SVGTextElement;
		this.svg = svg;
		pad.appendChild(svg);
		this.pad = pad;
		element.appendChild(pad);
	}

	public setExpanded(force?: boolean): void {
		if (force === undefined) {
			this.element.classList.toggle('tp-psv-expanded');
		} else {
			this.element.classList.toggle('tp-psv-expanded', force);
		}
	}

	public preview_(value: PaperSize): void {
		this.inputs[0].value = this.format_(value.x);
		this.inputs[1].value = this.format_(value.y);
		this.render_(value);
	}

	public refresh_(value: PaperSize = this.value.rawValue): void {
		this.render_(value);
	}

	private render_(value: PaperSize): void {
		const width = value.x * this.k;
		const height = value.y * this.k;
		this.paperElement.setAttribute('width', String(width));
		this.paperElement.setAttribute('height', String(height));
		this.handleElement.setAttribute('x', String(width - 6));
		this.handleElement.setAttribute('y', String(height - 6));
		this.dimensionsElement.textContent = `${this.format_(
			value.x,
		)} × ${this.format_(value.y)}`;
		for (const rect of Array.from(
			this.svg.querySelectorAll<SVGRectElement>('.preset'),
		)) {
			const presetX = this.clamp_(Number(rect.getAttribute('data-w')));
			const presetY = this.clamp_(Number(rect.getAttribute('data-h')));
			rect.classList.toggle(
				'snapped',
				presetX === value.x && presetY === value.y,
			);
		}
	}

	private format_(number: number): string {
		return (Math.round(number * 100) / 100).toString();
	}
}
