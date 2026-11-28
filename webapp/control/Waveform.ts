/**
 * Control `Waveform`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";
import encodeXML from "sap/base/security/encodeXML";

/**
 * Wellenform der Aufnahme. Variante `envelope`: Hüllkurve (gefüllt), Variante `line`: Live-Oszilloskop.
 * Der Pfad (viewBox 600 × 160) kommt aus dem {@link model/Analyzer!Analyzer | Analyzer}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class Waveform extends Control {
	/**
	 * Erzeugt das Control, wahlweise nur mit ID oder nur mit Settings.
	 *
	 * @param id - ID des Controls oder die Settings (`$WaveformSettings`); ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $WaveformSettings);
	/**
	 * Erzeugt das Control.
	 *
	 * @param id - ID des Controls
	 * @param settings - Anfangswerte der Eigenschaften (`$WaveformSettings`, Typen in `Waveform.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $WaveformSettings);
	constructor(id?: string, settings?: $WaveformSettings) {
		super(id, settings);
	}

	/**
	 * Control-Metadaten: Eigenschaften, Assoziationen und Events. Getter und Setter erzeugt UI5 daraus
	 * (Typen in `Waveform.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			path: { type: "string", defaultValue: "" },
			variant: { type: "string", defaultValue: "envelope" },
			ariaLabel: { type: "string", defaultValue: "" }
		}
	};

	/**
	 * Setzt den Pfad. Ist das Control gerendert, wird nur das Attribut `d` im DOM geändert
	 * (Live-Anzeige ohne Neu-Rendern).
	 *
	 * @param path - SVG-Pfaddaten
	 * @returns this, für Verkettung
	 */
	setPath(path: string): this {
		this.setProperty("path", path, true);
		const el = this.getDomRef()?.querySelector("path.tgRecLine");
		if (el) {
			el.setAttribute("d", path || "M0 80");
		} else {
			this.invalidate();
		}
		return this;
	}

	/** Renderer (apiVersion 2, DOM-Patching). */
	static renderer = {
		apiVersion: 2,
		/**
		 * Schreibt das HTML des Controls.
		 *
		 * @param rm - RenderManager
		 * @param ctrl - das zu rendernde Control
		 */
		render(rm: RenderManager, ctrl: Waveform): void {
			const env = ctrl.getVariant() === "envelope";
			rm.openStart("div", ctrl);
			rm.class("tgPlot");
			rm.openEnd();
			rm.unsafeHtml("<svg class=\"tgPlotSvg\" viewBox=\"0 0 600 160\" preserveAspectRatio=\"none\" style=\"height:160px\""
				+ " role=\"img\" aria-label=\"" + encodeXML(ctrl.getAriaLabel()) + "\">"
				+ "<line class=\"tgPlotAxis\" x1=\"0\" y1=\"80\" x2=\"600\" y2=\"80\"/>"
				+ "<path class=\"tgRecLine " + (env ? "tgRecEnvelope" : "tgRecLive") + "\" d=\"" + (ctrl.getPath() || "M0 80") + "\"/>"
				+ "</svg>");
			rm.close("div");
		}
	};
}
