import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";
import encodeXML from "sap/base/security/encodeXML";

/**
 * Wellenform der Aufnahme. variant "envelope": Hüllkurve (gefüllt),
 * variant "line": Live-Oszilloskop. Der Pfad (viewBox 600×160) kommt aus dem Analyzer.
 * Pfad-Änderungen werden direkt ins DOM geschrieben (Live-Anzeige ohne Neu-Rendern).
 *
 * @namespace tonegen.control
 */
export default class Waveform extends Control {
	// Konstruktor-Signaturen für TypeScript (Settings-Typ aus Waveform.gen.d.ts)
	constructor(id?: string | $WaveformSettings);
	constructor(id?: string, settings?: $WaveformSettings);
	constructor(id?: string, settings?: $WaveformSettings) {
		super(id, settings);
	}

	static readonly metadata: MetadataOptions = {
		properties: {
			path: { type: "string", defaultValue: "" },
			variant: { type: "string", defaultValue: "envelope" },
			ariaLabel: { type: "string", defaultValue: "" }
		}
	};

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

	static renderer = {
		apiVersion: 2,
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
