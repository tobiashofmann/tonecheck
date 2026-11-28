/**
 * Control `BandLegend`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** A frequency range of the legend. */
export interface LegendBand {
	label: string;
	title: string;
	from: number;
	to: number;
}

/**
 * Fine legend above the frequency slider: text only, a vertical line at the start of each range and a thin
 * line to the next range. No highlighting.
 *
 * Property `bands`: list of {@link LegendBand}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class BandLegend extends Control {
	/**
	 * Creates the control, either with an ID only or with settings only.
	 *
	 * @param id - ID of the control, or the settings (`$BandLegendSettings`); without an ID, UI5 generates one
	 */
	constructor(id?: string | $BandLegendSettings);
	/**
	 * Creates the control.
	 *
	 * @param id - ID of the control
	 * @param settings - initial property values (`$BandLegendSettings`, types in `BandLegend.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $BandLegendSettings);
	constructor(id?: string, settings?: $BandLegendSettings) {
		super(id, settings);
	}

	/**
	 * Control metadata: properties, associations and events. UI5 generates getters and setters
	 * from it (types in `BandLegend.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			bands: { type: "object", defaultValue: [] },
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
		render(rm: RenderManager, ctrl: BandLegend): void {
			rm.openStart("div", ctrl);
			rm.class("tgBandLegend");
			rm.attr("role", "list");
			rm.attr("aria-label", ctrl.getAriaLabel());
			rm.openEnd();
			(ctrl.getBands() as LegendBand[] || []).forEach((b) => {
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
	};
}
