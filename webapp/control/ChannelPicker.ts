/**
 * Control `ChannelPicker`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";

/** A button of the channel selection. */
export interface ChannelItem {
	key: string;
	label: string;
	aria: string;
}

/**
 * SVG icon of a channel button: two speakers; the active one is filled and has sound waves,
 * for “center” both plus a dot.
 *
 * @param key - channel: `L`, `B` (center) or `R`
 * @returns SVG markup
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
 * Channel selection Left | Center | Right as three equally wide buttons with `aria-pressed`.
 * Fires `change` with the key of the selected channel.
 *
 * Property `items`: list of {@link ChannelItem}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class ChannelPicker extends Control {
	/**
	 * Creates the control, either with an ID only or with settings only.
	 *
	 * @param id - ID of the control, or the settings (`$ChannelPickerSettings`); without an ID, UI5 generates one
	 */
	constructor(id?: string | $ChannelPickerSettings);
	/**
	 * Creates the control.
	 *
	 * @param id - ID of the control
	 * @param settings - initial property values (`$ChannelPickerSettings`, types in `ChannelPicker.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $ChannelPickerSettings);
	constructor(id?: string, settings?: $ChannelPickerSettings) {
		super(id, settings);
	}

	/**
	 * Control metadata: properties, associations and events. UI5 generates getters and setters
	 * from it (types in `ChannelPicker.gen.d.ts`).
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
	 * Click on a button: sets the channel and fires `change` if it changes.
	 *
	 * @param event - browser event; only the target is used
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

	/** Renderer (apiVersion 2, DOM patching). */
	static renderer = {
		apiVersion: 2,
		/**
		 * Writes the HTML of the control.
		 *
		 * @param rm - RenderManager
		 * @param ctrl - the control to render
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
