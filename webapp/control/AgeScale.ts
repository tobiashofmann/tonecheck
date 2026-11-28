/**
 * Control `AgeScale`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** An age group on the scale. */
export interface AgeItem {
	label: string;
	freq: string;
	mark?: string;
	active?: boolean;
	aria: string;
}

/**
 * Scale of age groups with the typical upper hearing limit, ascending by frequency.
 * The reached group is highlighted and carries the ear marker.
 *
 * Property `items`: list of {@link AgeItem}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class AgeScale extends Control {
	/**
	 * Creates the control, either with an ID only or with settings only.
	 *
	 * @param id - ID of the control, or the settings (`$AgeScaleSettings`); without an ID, UI5 generates one
	 */
	constructor(id?: string | $AgeScaleSettings);
	/**
	 * Creates the control.
	 *
	 * @param id - ID of the control
	 * @param settings - initial property values (`$AgeScaleSettings`, types in `AgeScale.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $AgeScaleSettings);
	constructor(id?: string, settings?: $AgeScaleSettings) {
		super(id, settings);
	}

	/**
	 * Control metadata: properties, associations and events. UI5 generates getters and setters
	 * from it (types in `AgeScale.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			items: { type: "object", defaultValue: [] },
			ariaLabel: { type: "string", defaultValue: "" }
		}
	};

	/** Renderer (apiVersion 2, DOM patching). */
	static renderer = {
		apiVersion: 2,
		/**
		 * Writes the HTML of the control.
		 *
		 * @param rm - RenderManager
		 * @param ctrl - the control to render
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
