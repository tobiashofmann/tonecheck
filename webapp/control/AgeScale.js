sap.ui.define([
	"sap/ui/core/Control"
], function (Control) {
	"use strict";

	/**
	 * Skala der Altersgruppen mit typischer oberer Hörgrenze, aufsteigend nach Frequenz.
	 * Die erreichte Gruppe ist hervorgehoben und trägt die Ohr-Markierung.
	 * items: [{ label, freq, mark, active, aria }]
	 */
	return Control.extend("tonegen.control.AgeScale", {
		metadata: {
			properties: {
				items: { type: "object", defaultValue: [] },
				ariaLabel: { type: "string", defaultValue: "" }
			}
		},

		renderer: {
			apiVersion: 2,
			render(rm, ctrl) {
				rm.openStart("ol", ctrl);
				rm.class("tgAgeScale");
				rm.attr("aria-label", ctrl.getAriaLabel());
				rm.openEnd();
				(ctrl.getItems() || []).forEach((it) => {
					rm.openStart("li");
					rm.class("tgAge");
					if (it.active) {
						rm.class("tgAgeActive");
						rm.attr("aria-current", "true");
					}
					rm.attr("aria-label", it.aria);
					rm.openEnd();
					rm.openStart("span");
					rm.class("tgAgeLabel");
					rm.attr("aria-hidden", "true");
					rm.openEnd();
					rm.text(it.label);
					rm.close("span");
					rm.openStart("span");
					rm.class("tgAgeFreq");
					rm.attr("aria-hidden", "true");
					rm.openEnd();
					rm.text(it.freq);
					rm.close("span");
					rm.openStart("span");
					rm.class("tgAgeMark");
					rm.attr("aria-hidden", "true");
					rm.openEnd();
					rm.text(it.mark || "");
					rm.close("span");
					rm.close("li");
				});
				rm.close("ol");
			}
		}
	});
});
