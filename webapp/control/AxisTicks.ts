/**
 * Control `AxisTicks`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** Eine Marke der Achse. */
export interface Tick {
	label: string;
	pos: number;
}

/**
 * Achsenbeschriftung. Die erste Marke steht linksbündig, die letzte rechtsbündig, die übrigen mittig.
 *
 * Eigenschaft `ticks`: Liste von {@link Tick}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class AxisTicks extends Control {
	/**
	 * Erzeugt das Control, wahlweise nur mit ID oder nur mit Settings.
	 *
	 * @param id - ID des Controls oder die Settings (`$AxisTicksSettings`); ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $AxisTicksSettings);
	/**
	 * Erzeugt das Control.
	 *
	 * @param id - ID des Controls
	 * @param settings - Anfangswerte der Eigenschaften (`$AxisTicksSettings`, Typen in `AxisTicks.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $AxisTicksSettings);
	constructor(id?: string, settings?: $AxisTicksSettings) {
		super(id, settings);
	}

	/**
	 * Control-Metadaten: Eigenschaften, Assoziationen und Events. Getter und Setter erzeugt UI5 daraus
	 * (Typen in `AxisTicks.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			ticks: { type: "object", defaultValue: [] }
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
