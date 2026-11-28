/**
 * Control `StepIndicator`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** A segment of the progress indicator. */
export interface Step {
	state: "yes" | "no" | "current" | "open";
}

/**
 * Progress of the hearing test: one segment per test frequency. Property `text`: summary for screen readers.
 *
 * Property `steps`: list of {@link Step}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class StepIndicator extends Control {
	/**
	 * Creates the control, either with an ID only or with settings only.
	 *
	 * @param id - ID of the control, or the settings (`$StepIndicatorSettings`); without an ID, UI5 generates one
	 */
	constructor(id?: string | $StepIndicatorSettings);
	/**
	 * Creates the control.
	 *
	 * @param id - ID of the control
	 * @param settings - initial property values (`$StepIndicatorSettings`, types in `StepIndicator.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $StepIndicatorSettings);
	constructor(id?: string, settings?: $StepIndicatorSettings) {
		super(id, settings);
	}

	/**
	 * Control metadata: properties, associations and events. UI5 generates getters and setters
	 * from it (types in `StepIndicator.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			steps: { type: "object", defaultValue: [] },
			text: { type: "string", defaultValue: "" }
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
		render(rm: RenderManager, ctrl: StepIndicator): void {
			rm.openStart("div", ctrl);
			rm.class("tgSteps");
			rm.attr("role", "img");
			rm.attr("aria-label", ctrl.getText());
			rm.openEnd();
			(ctrl.getSteps() as Step[] || []).forEach((s) => {
				rm.openStart("span");
				rm.class("tgStep");
				rm.class("tgStep-" + s.state);
				rm.openEnd();
				rm.close("span");
			});
			rm.close("div");
		}
	};
}
