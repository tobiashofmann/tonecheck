sap.ui.define([
	"sap/ui/core/Control",
	"sap/base/security/encodeXML"
], function (Control, encodeXML) {
	"use strict";

	/**
	 * Wellenform der Aufnahme. variant "envelope": Hüllkurve (gefüllt),
	 * variant "line": Live-Oszilloskop. Der Pfad (viewBox 600×160) kommt aus dem Analyzer.
	 * Pfad-Änderungen werden direkt ins DOM geschrieben (Live-Anzeige ohne Neu-Rendern).
	 */
	const Waveform = Control.extend("tonegen.control.Waveform", {
		metadata: {
			properties: {
				path: { type: "string", defaultValue: "" },
				variant: { type: "string", defaultValue: "envelope" },
				ariaLabel: { type: "string", defaultValue: "" }
			}
		},

		setPath(path) {
			this.setProperty("path", path, true);
			const el = this.getDomRef() && this.getDomRef().querySelector("path.tgRecLine");
			if (el) {
				el.setAttribute("d", path || "M0 80");
			} else {
				this.invalidate();
			}
			return this;
		},

		renderer: {
			apiVersion: 2,
			render(rm, ctrl) {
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
		}
	});

	return Waveform;
});
