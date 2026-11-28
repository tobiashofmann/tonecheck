import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

export interface DriverBand {
	label: string;
	title: string;
	weight: number;
	active?: boolean;
}

/**
 * Grobe Felder unter der Frequenzskala (HiFi-Subwoofer, Bass, Mitteltöner, Hochtöner).
 * Breite logarithmisch; das Feld der aktuellen Frequenz ist hervorgehoben.
 * bands: [{ label, title, weight, active }]
 *
 * @namespace tonegen.control
 */
export default class DriverBands extends Control {
	// Konstruktor-Signaturen für TypeScript (Settings-Typ aus DriverBands.gen.d.ts)
	constructor(id?: string | $DriverBandsSettings);
	constructor(id?: string, settings?: $DriverBandsSettings);
	constructor(id?: string, settings?: $DriverBandsSettings) {
		super(id, settings);
	}

	static readonly metadata: MetadataOptions = {
		properties: {
			bands: { type: "object", defaultValue: [] },
			ariaLabel: { type: "string", defaultValue: "" },
			activeText: { type: "string", defaultValue: "" }
		}
	};

	static renderer = {
		apiVersion: 2,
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
