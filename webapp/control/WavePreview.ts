/**
 * Control `WavePreview`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";
import encodeXML from "sap/base/security/encodeXML";

/**
 * Vorschau der Wellenform im Generator. Die Zahl der Perioden steigt mit der Frequenz (1,5 bis 8),
 * die Amplitude folgt der Lautstärke.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class WavePreview extends Control {
	/**
	 * Erzeugt das Control, wahlweise nur mit ID oder nur mit Settings.
	 *
	 * @param id - ID des Controls oder die Settings (`$WavePreviewSettings`); ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $WavePreviewSettings);
	/**
	 * Erzeugt das Control.
	 *
	 * @param id - ID des Controls
	 * @param settings - Anfangswerte der Eigenschaften (`$WavePreviewSettings`, Typen in `WavePreview.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $WavePreviewSettings);
	constructor(id?: string, settings?: $WavePreviewSettings) {
		super(id, settings);
	}

	/**
	 * Control-Metadaten: Eigenschaften, Assoziationen und Events. Getter und Setter erzeugt UI5 daraus
	 * (Typen in `WavePreview.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			frequency: { type: "float", defaultValue: 440 },
			wave: { type: "string", defaultValue: "sine" },
			volume: { type: "float", defaultValue: 30 },
			active: { type: "boolean", defaultValue: false },
			ariaLabel: { type: "string", defaultValue: "" }
		}
	};

	/** Renderer (apiVersion 2, DOM-Patching). */
	static renderer = {
		apiVersion: 2,
		/**
		 * Schreibt das HTML des Controls.
		 *
		 * @param rm - RenderManager
		 * @param ctrl - das zu rendernde Control
		 */
		render(rm: RenderManager, ctrl: WavePreview): void {
			rm.openStart("div", ctrl);
			rm.class("tgPlot");
			rm.openEnd();
			rm.unsafeHtml(WavePreview.svg(ctrl));
			rm.close("div");
		}
	};

	/**
	 * Berechnet den SVG-Pfad der Vorschau (viewBox 600 × 160, Mittellinie bei 80).
	 *
	 * @param f - Frequenz in Hz (bestimmt die Zahl der Perioden)
	 * @param wave - Wellenform: `sine`, `square`, `sawtooth` oder `triangle`
	 * @param vol - Lautstärke 0–100 (bestimmt die Amplitude)
	 * @returns Pfad-Daten für das Attribut `d`
	 */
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

	/**
	 * Erzeugt das vollständige SVG der Vorschau.
	 *
	 * @param ctrl - Control, dessen Eigenschaften gezeichnet werden
	 * @returns SVG-Markup
	 */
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
