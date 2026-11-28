import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

export interface Tick {
	label: string;
	pos: number;
}

/**
 * Achsenbeschriftung. ticks: [{ label, pos }] mit pos 0…1.
 * Die erste Marke steht linksbündig, die letzte rechtsbündig, die übrigen mittig.
 *
 * @namespace tonegen.control
 */
export default class AxisTicks extends Control {
	// Konstruktor-Signaturen für TypeScript (Settings-Typ aus AxisTicks.gen.d.ts)
	constructor(id?: string | $AxisTicksSettings);
	constructor(id?: string, settings?: $AxisTicksSettings);
	constructor(id?: string, settings?: $AxisTicksSettings) {
		super(id, settings);
	}

	static readonly metadata: MetadataOptions = {
		properties: {
			ticks: { type: "object", defaultValue: [] }
		}
	};

	static renderer = {
		apiVersion: 2,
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
