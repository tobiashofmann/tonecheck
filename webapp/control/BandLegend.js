sap.ui.define([
	"sap/ui/core/Control"
], function (Control) {
	"use strict";

	/**
	 * Feine Legende über dem Frequenzregler: nur Text, ein senkrechter Strich am
	 * Bereichsanfang und eine dünne Linie bis zum nächsten Bereich. Keine Hervorhebung.
	 * bands: [{ label, title, from, to }] mit from/to als Position 0…1 auf der Log-Achse.
	 */
	return Control.extend("tonegen.control.BandLegend", {
		metadata: {
			properties: {
				bands: { type: "object", defaultValue: [] },
				ariaLabel: { type: "string", defaultValue: "" }
			}
		},

		renderer: {
			apiVersion: 2,
			render(rm, ctrl) {
				rm.openStart("div", ctrl);
				rm.class("tgBandLegend");
				rm.attr("role", "list");
				rm.attr("aria-label", ctrl.getAriaLabel());
				rm.openEnd();
				(ctrl.getBands() || []).forEach((b) => {
					rm.openStart("div");
					rm.class("tgBandLegendItem");
					rm.attr("role", "listitem");
					rm.attr("title", b.title);
					rm.attr("aria-label", b.title);
					rm.style("left", (b.from * 100).toFixed(2) + "%");
					rm.style("width", ((b.to - b.from) * 100).toFixed(2) + "%");
					rm.openEnd();
					rm.openStart("span");
					rm.attr("aria-hidden", "true");
					rm.openEnd();
					rm.text(b.label);
					rm.close("span");
					rm.close("div");
				});
				rm.close("div");
			}
		}
	});
});
