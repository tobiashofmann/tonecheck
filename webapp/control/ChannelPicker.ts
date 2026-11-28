/**
 * Control `ChannelPicker`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** Eine Schaltfläche der Kanalwahl. */
export interface ChannelItem {
	key: string;
	label: string;
	aria: string;
}

/**
 * SVG-Symbol einer Kanal-Schaltfläche: zwei Lautsprecher; der aktive ist gefüllt und hat Schallwellen,
 * bei „Mitte“ beide plus ein Punkt.
 *
 * @param key - Kanal: `L`, `B` (Mitte) oder `R`
 * @returns SVG-Markup
 */
function icon(key: string): string {
	const l = key !== "R";
	const r = key !== "L";
	const side = (on: boolean) => on ? "tgSpkOn" : "tgSpkOff";
	return "<svg class=\"tgChanIcon\" viewBox=\"0 0 72 24\" width=\"72\" height=\"24\" aria-hidden=\"true\" focusable=\"false\">"
		+ "<path class=\"" + side(l) + "\" d=\"M3 9h4l5-4v14l-5-4H3z\"/>"
		+ (l ? "<path class=\"tgSpkWave\" d=\"M15.5 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13\"/>" : "")
		+ (key === "B" ? "<circle class=\"tgSpkDot\" cx=\"36\" cy=\"12\" r=\"3\"/>" : "")
		+ (r ? "<path class=\"tgSpkWave\" d=\"M53 8.5a5 5 0 0 0 0 7M49.5 5.5a9 9 0 0 0 0 13\"/>" : "")
		+ "<path class=\"" + side(r) + "\" d=\"M69 9h-4l-5-4v14l5-4h4z\"/>"
		+ "</svg>";
}

/**
 * Kanalwahl Links | Mitte | Rechts als drei gleich breite Schaltflächen mit `aria-pressed`.
 * Feuert `change` mit dem Schlüssel des gewählten Kanals.
 *
 * Eigenschaft `items`: Liste von {@link ChannelItem}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class ChannelPicker extends Control {
	/**
	 * Erzeugt das Control, wahlweise nur mit ID oder nur mit Settings.
	 *
	 * @param id - ID des Controls oder die Settings (`$ChannelPickerSettings`); ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $ChannelPickerSettings);
	/**
	 * Erzeugt das Control.
	 *
	 * @param id - ID des Controls
	 * @param settings - Anfangswerte der Eigenschaften (`$ChannelPickerSettings`, Typen in `ChannelPicker.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $ChannelPickerSettings);
	constructor(id?: string, settings?: $ChannelPickerSettings) {
		super(id, settings);
	}

	/**
	 * Control-Metadaten: Eigenschaften, Assoziationen und Events. Getter und Setter erzeugt UI5 daraus
	 * (Typen in `ChannelPicker.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			selectedKey: { type: "string", defaultValue: "B" },
			items: { type: "object", defaultValue: [] }
		},
		associations: {
			ariaLabelledBy: { type: "sap.ui.core.Control", multiple: true, singularName: "ariaLabelledBy" }
		},
		events: {
			change: { parameters: { key: { type: "string" } } }
		}
	};

	/**
	 * Klick auf eine Schaltfläche: setzt den Kanal und feuert `change`, wenn er sich ändert.
	 *
	 * @param event - Browser-Event; ausgewertet wird nur das Ziel
	 */
	onclick(event: { target: EventTarget | null }): void {
		const btn = (event.target as Element | null)?.closest("button[data-tg-key]");
		if (!btn) {
			return;
		}
		const key = btn.getAttribute("data-tg-key") ?? "";
		if (key !== this.getSelectedKey()) {
			this.setSelectedKey(key);
			this.fireChange({ key });
		}
	}

	/** Renderer (apiVersion 2, DOM-Patching). */
	static renderer = {
		apiVersion: 2,
		/**
		 * Schreibt das HTML des Controls.
		 *
		 * @param rm - RenderManager
		 * @param ctrl - das zu rendernde Control
		 */
		render(rm: RenderManager, ctrl: ChannelPicker): void {
			const sel = ctrl.getSelectedKey();
			rm.openStart("div", ctrl);
			rm.class("tgChannels");
			rm.attr("role", "group");
			const lb = ctrl.getAriaLabelledBy();
			if (lb.length) {
				rm.attr("aria-labelledby", lb.join(" "));
			}
			rm.openEnd();
			(ctrl.getItems() as ChannelItem[] || []).forEach((it) => {
				const on = it.key === sel;
				rm.openStart("button", ctrl.getId() + "-" + it.key);
				rm.attr("type", "button");
				rm.attr("data-tg-key", it.key);
				rm.attr("aria-pressed", on ? "true" : "false");
				rm.attr("aria-label", it.aria);
				rm.class("tgChannel");
				if (on) {
					rm.class("tgChannelOn");
				}
				rm.openEnd();
				rm.unsafeHtml(icon(it.key));
				rm.openStart("span");
				rm.attr("aria-hidden", "true");
				rm.openEnd();
				rm.text(it.label);
				rm.close("span");
				rm.close("button");
			});
			rm.close("div");
		}
	};
}
