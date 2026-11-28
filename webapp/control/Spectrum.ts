/**
 * Control `Spectrum`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";
import encodeXML from "sap/base/security/encodeXML";

/**
 * Spektrum 20 Hz – 20 kHz (logarithmisch), Höhe 0 … −100 dB mit Rasterlinien alle 20 dB.
 * Gestrichelte Linie an der erkannten Grundfrequenz (`peakX` in viewBox-Einheiten 0…600, negativ = keine).
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class Spectrum extends Control {
	/**
	 * Erzeugt das Control, wahlweise nur mit ID oder nur mit Settings.
	 *
	 * @param id - ID des Controls oder die Settings (`$SpectrumSettings`); ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $SpectrumSettings);
	/**
	 * Erzeugt das Control.
	 *
	 * @param id - ID des Controls
	 * @param settings - Anfangswerte der Eigenschaften (`$SpectrumSettings`, Typen in `Spectrum.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $SpectrumSettings);
	constructor(id?: string, settings?: $SpectrumSettings) {
		super(id, settings);
	}

	/**
	 * Control-Metadaten: Eigenschaften, Assoziationen und Events. Getter und Setter erzeugt UI5 daraus
	 * (Typen in `Spectrum.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			path: { type: "string", defaultValue: "" },
			peakX: { type: "float", defaultValue: -1 },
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
		render(rm: RenderManager, ctrl: Spectrum): void {
			const x = ctrl.getPeakX();
			let svg = "<svg class=\"tgPlotSvg\" viewBox=\"0 0 600 180\" preserveAspectRatio=\"none\" style=\"height:180px\""
				+ " role=\"img\" aria-label=\"" + encodeXML(ctrl.getAriaLabel()) + "\">";
			[36, 72, 108, 144].forEach((y) => {
				svg += "<line class=\"tgPlotGrid\" x1=\"0\" y1=\"" + y + "\" x2=\"600\" y2=\"" + y + "\"/>";
			});
			svg += "<path class=\"tgSpecArea\" d=\"" + (ctrl.getPath() || "M0 180L600 180Z") + "\"/>";
			if (x >= 0) {
				svg += "<line class=\"tgSpecPeak\" x1=\"" + x.toFixed(1) + "\" y1=\"0\" x2=\"" + x.toFixed(1) + "\" y2=\"180\"/>";
			}
			svg += "</svg>";
			rm.openStart("div", ctrl);
			rm.class("tgPlot");
			rm.openEnd();
			rm.unsafeHtml(svg);
			rm.close("div");
		}
	};
}
