sap.ui.define([
	"sap/ui/core/Control"
], function (Control) {
	"use strict";

	/**
	 * Achsenbeschriftung. ticks: [{ label, pos }] mit pos 0…1.
	 * Die erste Marke steht linksbündig, die letzte rechtsbündig, die übrigen mittig.
	 */
	return Control.extend("tonegen.control.AxisTicks", {
		metadata: {
			properties: {
				ticks: { type: "object", defaultValue: [] }
			}
		},

		renderer: {
			apiVersion: 2,
			render(rm, ctrl) {
				const ticks = ctrl.getTicks() || [];
				rm.openStart("div", ctrl);
				rm.class("tgAxis");
				rm.attr("aria-hidden", "true");
				rm.openEnd();
				ticks.forEach((t, i) => {
					rm.openStart("span");
					rm.style("left", (t.pos * 100).toFixed(2) + "%");
					if (i === 0) {
						rm.class("tgAxisFirst");
					} else if (i === ticks.length - 1) {
						rm.class("tgAxisLast");
					}
					rm.openEnd();
					rm.text(t.label);
					rm.close("span");
				});
				rm.close("div");
			}
		}
	});
});
