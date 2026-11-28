/**
 * Control `BandLegend`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** Ein Frequenzbereich der Legende. */
export interface LegendBand {
	label: string;
	title: string;
	from: number;
	to: number;
}

/**
 * Feine Legende über dem Frequenzregler: nur Text, ein senkrechter Strich am Bereichsanfang und eine dünne
 * Linie bis zum nächsten Bereich. Keine Hervorhebung.
 *
 * Eigenschaft `bands`: Liste von {@link LegendBand}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class BandLegend extends Control {
	/**
	 * Erzeugt das Control, wahlweise nur mit ID oder nur mit Settings.
	 *
	 * @param id - ID des Controls oder die Settings (`$BandLegendSettings`); ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $BandLegendSettings);
	/**
	 * Erzeugt das Control.
	 *
	 * @param id - ID des Controls
	 * @param settings - Anfangswerte der Eigenschaften (`$BandLegendSettings`, Typen in `BandLegend.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $BandLegendSettings);
	constructor(id?: string, settings?: $BandLegendSettings) {
		super(id, settings);
	}

	/**
	 * Control-Metadaten: Eigenschaften, Assoziationen und Events. Getter und Setter erzeugt UI5 daraus
	 * (Typen in `BandLegend.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			bands: { type: "object", defaultValue: [] },
			ariaLabel: { type: "string", defaultValue: "" }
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
