import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

export interface AgeItem {
	label: string;
	freq: string;
	mark?: string;
	active?: boolean;
	aria: string;
}

/**
 * Skala der Altersgruppen mit typischer oberer Hörgrenze, aufsteigend nach Frequenz.
 * Die erreichte Gruppe ist hervorgehoben und trägt die Ohr-Markierung.
 * items: [{ label, freq, mark, active, aria }]
 *
 * @namespace tonegen.control
 */
export default class AgeScale extends Control {
	// Konstruktor-Signaturen für TypeScript (Settings-Typ aus AgeScale.gen.d.ts)
	constructor(id?: string | $AgeScaleSettings);
	constructor(id?: string, settings?: $AgeScaleSettings);
	constructor(id?: string, settings?: $AgeScaleSettings) {
		super(id, settings);
	}

	static readonly metadata: MetadataOptions = {
		properties: {
			items: { type: "object", defaultValue: [] },
			ariaLabel: { type: "string", defaultValue: "" }
		}
	};

	static renderer = {
		apiVersion: 2,
		render(rm: RenderManager, ctrl: AgeScale): void {
			rm.openStart("ol", ctrl);
			rm.class("tgAgeScale");
			rm.attr("aria-label", ctrl.getAriaLabel());
			rm.openEnd();
			(ctrl.getItems() as AgeItem[] || []).forEach((it) => {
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
	};
}
