/**
 * Control `DriverBands`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** A field: the driver responsible for a frequency range. */
export interface DriverBand {
	label: string;
	title: string;
	weight: number;
	active?: boolean;
}

/**
 * Coarse fields below the frequency scale (hi-fi subwoofer, bass, midrange, tweeter).
 * Width is logarithmic; the field of the current frequency is highlighted.
 *
 * Property `bands`: list of {@link DriverBand}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class DriverBands extends Control {
	/**
	 * Creates the control, either with an ID only or with settings only.
	 *
	 * @param id - ID of the control, or the settings (`$DriverBandsSettings`); without an ID, UI5 generates one
	 */
	constructor(id?: string | $DriverBandsSettings);
	/**
	 * Creates the control.
	 *
	 * @param id - ID of the control
	 * @param settings - initial property values (`$DriverBandsSettings`, types in `DriverBands.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $DriverBandsSettings);
	constructor(id?: string, settings?: $DriverBandsSettings) {
		super(id, settings);
	}

	/**
	 * Control metadata: properties, associations and events. UI5 generates getters and setters
	 * from it (types in `DriverBands.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			bands: { type: "object", defaultValue: [] },
			ariaLabel: { type: "string", defaultValue: "" },
			activeText: { type: "string", defaultValue: "" }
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
		render(rm: RenderManager, ctrl: DriverBands): void {
			rm.openStart("div", ctrl);
			rm.class("tgDrivers");
			rm.attr("role", "list");
			rm.attr("aria-label", ctrl.getAriaLabel());
			rm.openEnd();
			(ctrl.getBands() as DriverBand[] || []).forEach((b) => {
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
	};
}
