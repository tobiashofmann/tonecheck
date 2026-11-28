/**
 * Control `AgeScale`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** Eine Altersgruppe auf der Skala. */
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
 *
 * Eigenschaft `items`: Liste von {@link AgeItem}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class AgeScale extends Control {
	/**
	 * Erzeugt das Control, wahlweise nur mit ID oder nur mit Settings.
	 *
	 * @param id - ID des Controls oder die Settings (`$AgeScaleSettings`); ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $AgeScaleSettings);
	/**
	 * Erzeugt das Control.
	 *
	 * @param id - ID des Controls
	 * @param settings - Anfangswerte der Eigenschaften (`$AgeScaleSettings`, Typen in `AgeScale.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $AgeScaleSettings);
	constructor(id?: string, settings?: $AgeScaleSettings) {
		super(id, settings);
	}

	/**
	 * Control-Metadaten: Eigenschaften, Assoziationen und Events. Getter und Setter erzeugt UI5 daraus
	 * (Typen in `AgeScale.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			items: { type: "object", defaultValue: [] },
			ariaLabel: { type: "string", defaultValue: "" }
		}
	};

	/** Renderer (apiVersion 2, DOM-Patching). */
	static renderer = {
		apiVersion: 2,
		/**
		 * Schreibt das HTML des Controls.
		 *
		 * @param rm - RenderManager
		 * @param ctrl - das zu rendernde Control
		 */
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
