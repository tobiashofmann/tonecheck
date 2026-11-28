/**
 * Control `DriverBands`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** Ein Feld: der zuständige Lautsprecher für einen Frequenzbereich. */
export interface DriverBand {
	label: string;
	title: string;
	weight: number;
	active?: boolean;
}

/**
 * Grobe Felder unter der Frequenzskala (HiFi-Subwoofer, Bass, Mitteltöner, Hochtöner).
 * Breite logarithmisch; das Feld der aktuellen Frequenz ist hervorgehoben.
 *
 * Eigenschaft `bands`: Liste von {@link DriverBand}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class DriverBands extends Control {
	/**
	 * Erzeugt das Control, wahlweise nur mit ID oder nur mit Settings.
	 *
	 * @param id - ID des Controls oder die Settings (`$DriverBandsSettings`); ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $DriverBandsSettings);
	/**
	 * Erzeugt das Control.
	 *
	 * @param id - ID des Controls
	 * @param settings - Anfangswerte der Eigenschaften (`$DriverBandsSettings`, Typen in `DriverBands.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $DriverBandsSettings);
	constructor(id?: string, settings?: $DriverBandsSettings) {
		super(id, settings);
	}

	/**
	 * Control-Metadaten: Eigenschaften, Assoziationen und Events. Getter und Setter erzeugt UI5 daraus
	 * (Typen in `DriverBands.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			bands: { type: "object", defaultValue: [] },
			ariaLabel: { type: "string", defaultValue: "" },
			activeText: { type: "string", defaultValue: "" }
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
