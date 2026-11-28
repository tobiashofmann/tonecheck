import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

export interface LegendBand {
	label: string;
	title: string;
	from: number;
	to: number;
}

/**
 * Feine Legende über dem Frequenzregler: nur Text, ein senkrechter Strich am
 * Bereichsanfang und eine dünne Linie bis zum nächsten Bereich. Keine Hervorhebung.
 * bands: [{ label, title, from, to }] mit from/to als Position 0…1 auf der Log-Achse.
 *
 * @namespace tonegen.control
 */
export default class BandLegend extends Control {
	// Konstruktor-Signaturen für TypeScript (Settings-Typ aus BandLegend.gen.d.ts)
	constructor(id?: string | $BandLegendSettings);
	constructor(id?: string, settings?: $BandLegendSettings);
	constructor(id?: string, settings?: $BandLegendSettings) {
		super(id, settings);
	}

	static readonly metadata: MetadataOptions = {
		properties: {
			bands: { type: "object", defaultValue: [] },
			ariaLabel: { type: "string", defaultValue: "" }
		}
	};

	static renderer = {
		apiVersion: 2,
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
