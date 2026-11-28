/**
 * Control `StepIndicator`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** Ein Segment der Fortschrittsanzeige. */
export interface Step {
	state: "yes" | "no" | "current" | "open";
}

/**
 * Fortschritt im Hörtest: ein Segment je Testfrequenz. Eigenschaft `text`: Zusammenfassung für Screenreader.
 *
 * Eigenschaft `steps`: Liste von {@link Step}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class StepIndicator extends Control {
	/**
	 * Erzeugt das Control, wahlweise nur mit ID oder nur mit Settings.
	 *
	 * @param id - ID des Controls oder die Settings (`$StepIndicatorSettings`); ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $StepIndicatorSettings);
	/**
	 * Erzeugt das Control.
	 *
	 * @param id - ID des Controls
	 * @param settings - Anfangswerte der Eigenschaften (`$StepIndicatorSettings`, Typen in `StepIndicator.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $StepIndicatorSettings);
	constructor(id?: string, settings?: $StepIndicatorSettings) {
		super(id, settings);
	}

	/**
	 * Control-Metadaten: Eigenschaften, Assoziationen und Events. Getter und Setter erzeugt UI5 daraus
	 * (Typen in `StepIndicator.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			steps: { type: "object", defaultValue: [] },
			text: { type: "string", defaultValue: "" }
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
