sap.ui.define([
	"sap/ui/core/Control"
], function (Control) {
	"use strict";

	/**
	 * Fortschritt im Hörtest: ein Segment je Testfrequenz.
	 * steps: [{ state: "yes" | "no" | "current" | "open" }]; text: Zusammenfassung für Screenreader.
	 */
	return Control.extend("tonegen.control.StepIndicator", {
		metadata: {
			properties: {
				steps: { type: "object", defaultValue: [] },
				text: { type: "string", defaultValue: "" }
			}
		},

		renderer: {
			apiVersion: 2,
			render(rm, ctrl) {
				rm.openStart("div", ctrl);
				rm.class("tgSteps");
				rm.attr("role", "img");
				rm.attr("aria-label", ctrl.getText());
				rm.openEnd();
				(ctrl.getSteps() || []).forEach((s) => {
					rm.openStart("span");
					rm.class("tgStep");
					rm.class("tgStep-" + s.state);
					rm.openEnd();
					rm.close("span");
				});
				rm.close("div");
			}
		}
	});
});
