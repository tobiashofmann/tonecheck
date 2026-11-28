import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";
import encodeXML from "sap/base/security/encodeXML";

/**
 * Vorschau der Wellenform im Generator. Die Zahl der Perioden steigt mit der
 * Frequenz (1,5 bis 8), die Amplitude folgt der Lautstärke.
 *
 * @namespace tonegen.control
 */
export default class WavePreview extends Control {
	// Konstruktor-Signaturen für TypeScript (Settings-Typ aus WavePreview.gen.d.ts)
	constructor(id?: string | $WavePreviewSettings);
	constructor(id?: string, settings?: $WavePreviewSettings);
	constructor(id?: string, settings?: $WavePreviewSettings) {
		super(id, settings);
	}

	static readonly metadata: MetadataOptions = {
		properties: {
			frequency: { type: "float", defaultValue: 440 },
			wave: { type: "string", defaultValue: "sine" },
			volume: { type: "float", defaultValue: 30 },
			active: { type: "boolean", defaultValue: false },
			ariaLabel: { type: "string", defaultValue: "" }
		}
	};

	static renderer = {
		apiVersion: 2,
		render(rm: RenderManager, ctrl: WavePreview): void {
			rm.openStart("div", ctrl);
			rm.class("tgPlot");
			rm.openEnd();
			rm.unsafeHtml(WavePreview.svg(ctrl));
			rm.close("div");
		}
	};

	static path(f: number, wave: string, vol: number): string {
		const cycles = 1.5 + 6.5 * (Math.log(Math.max(20, f) / 20) / Math.log(1000));
		const amp = 8 + 0.62 * vol;
		const N = 300;
		let d = "";
		for (let i = 0; i <= N; i++) {
			const ph = (i / N) * cycles;
			const fr = ph - Math.floor(ph);
			let v;
			if (wave === "square") {
				v = fr < 0.5 ? 1 : -1;
			} else if (wave === "sawtooth") {
				v = 2 * fr - 1;
			} else if (wave === "triangle") {
				v = 1 - 4 * Math.abs(fr - 0.5);
			} else {
				v = Math.sin(2 * Math.PI * fr);
			}
			d += (i ? "L" : "M") + (i * 600 / N).toFixed(1) + " " + (80 - amp * v).toFixed(1);
		}
		return d;
	}

	static svg(ctrl: WavePreview): string {
		const d = WavePreview.path(ctrl.getFrequency(), ctrl.getWave(), ctrl.getVolume());
		return "<svg class=\"tgPlotSvg\" viewBox=\"0 0 600 160\" preserveAspectRatio=\"none\" style=\"height:160px\""
			+ " role=\"img\" aria-label=\"" + encodeXML(ctrl.getAriaLabel()) + "\">"
			+ "<line class=\"tgPlotAxis\" x1=\"0\" y1=\"80\" x2=\"600\" y2=\"80\"/>"
			+ "<line class=\"tgPlotGrid\" x1=\"0\" y1=\"20\" x2=\"600\" y2=\"20\"/>"
			+ "<line class=\"tgPlotGrid\" x1=\"0\" y1=\"140\" x2=\"600\" y2=\"140\"/>"
			+ "<path class=\"tgWaveLine" + (ctrl.getActive() ? " tgWaveLineActive" : "") + "\" d=\"" + d + "\"/>"
			+ "</svg>";
	}
}
