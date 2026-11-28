/**
 * Control `AxisTicks`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** A tick on the axis. */
export interface Tick {
	label: string;
	pos: number;
}

/**
 * Axis labels. The first tick is left-aligned, the last right-aligned, the others centered.
 *
 * Property `ticks`: list of {@link Tick}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class AxisTicks extends Control {
	/**
	 * Creates the control, either with an ID only or with settings only.
	 *
	 * @param id - ID of the control, or the settings (`$AxisTicksSettings`); without an ID, UI5 generates one
	 */
	constructor(id?: string | $AxisTicksSettings);
	/**
	 * Creates the control.
	 *
	 * @param id - ID of the control
	 * @param settings - initial property values (`$AxisTicksSettings`, types in `AxisTicks.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $AxisTicksSettings);
	constructor(id?: string, settings?: $AxisTicksSettings) {
		super(id, settings);
	}

	/**
	 * Control metadata: properties, associations and events. UI5 generates getters and setters
	 * from it (types in `AxisTicks.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			ticks: { type: "object", defaultValue: [] }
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
		render(rm: RenderManager, ctrl: AxisTicks): void {
			const ticks = ctrl.getTicks() as Tick[] || [];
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
	};
}
