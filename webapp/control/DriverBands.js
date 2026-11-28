sap.ui.define([
	"sap/ui/core/Control"
], function (Control) {
	"use strict";

	/**
	 * Grobe Felder unter der Frequenzskala (HiFi-Subwoofer, Bass, Mitteltöner, Hochtöner).
	 * Breite logarithmisch; das Feld der aktuellen Frequenz ist hervorgehoben.
	 * bands: [{ label, title, weight, active }]
	 */
	return Control.extend("tonegen.control.DriverBands", {
		metadata: {
			properties: {
				bands: { type: "object", defaultValue: [] },
				ariaLabel: { type: "string", defaultValue: "" },
				activeText: { type: "string", defaultValue: "" }
			}
		},

		renderer: {
			apiVersion: 2,
			render(rm, ctrl) {
				rm.openStart("div", ctrl);
				rm.class("tgDrivers");
				rm.attr("role", "list");
				rm.attr("aria-label", ctrl.getAriaLabel());
				rm.openEnd();
				(ctrl.getBands() || []).forEach((b) => {
					rm.openStart("div");
					rm.class("tgDriver");
					if (b.active) {
						rm.class("tgDriverActive");
						rm.attr("aria-current", "true");
					}
					rm.attr("role", "listitem");
					rm.attr("title", b.title);
					rm.style("flex-grow", String(b.weight));
					rm.openEnd();
					rm.text(b.label);
					if (b.active && ctrl.getActiveText()) {
						rm.openStart("span");
						rm.class("sapUiInvisibleText");
						rm.openEnd();
						rm.text(", " + ctrl.getActiveText());
						rm.close("span");
					}
					rm.close("div");
				});
				rm.close("div");
			}
		}
	});
});
