import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

export interface Step {
	state: "yes" | "no" | "current" | "open";
}

/**
 * Fortschritt im Hörtest: ein Segment je Testfrequenz.
 * steps: [{ state: "yes" | "no" | "current" | "open" }]; text: Zusammenfassung für Screenreader.
 *
 * @namespace tonegen.control
 */
export default class StepIndicator extends Control {
	// Konstruktor-Signaturen für TypeScript (Settings-Typ aus StepIndicator.gen.d.ts)
	constructor(id?: string | $StepIndicatorSettings);
	constructor(id?: string, settings?: $StepIndicatorSettings);
	constructor(id?: string, settings?: $StepIndicatorSettings) {
		super(id, settings);
	}

	static readonly metadata: MetadataOptions = {
		properties: {
			steps: { type: "object", defaultValue: [] },
			text: { type: "string", defaultValue: "" }
		}
	};

	static renderer = {
		apiVersion: 2,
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
