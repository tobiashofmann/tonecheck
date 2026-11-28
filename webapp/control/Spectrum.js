sap.ui.define([
	"sap/ui/core/Control",
	"sap/base/security/encodeXML"
], function (Control, encodeXML) {
	"use strict";

	/**
	 * Spektrum 20 Hz – 20 kHz (logarithmisch), Höhe 0 … −100 dB mit Rasterlinien alle 20 dB.
	 * Gestrichelte Linie an der erkannten Grundfrequenz (peakX in viewBox-Einheiten 0…600, &lt; 0 = keine).
	 */
	return Control.extend("tonegen.control.Spectrum", {
		metadata: {
			properties: {
				path: { type: "string", defaultValue: "" },
				peakX: { type: "float", defaultValue: -1 },
				ariaLabel: { type: "string", defaultValue: "" }
			}
		},

		renderer: {
			apiVersion: 2,
			render(rm, ctrl) {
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
		}
	});
});
