sap.ui.define([
	"sap/ui/core/Control"
], function (Control) {
	"use strict";

	// Zwei Lautsprecher; der aktive ist gefüllt und hat Schallwellen, bei „Mitte“ beide plus ein Punkt.
	function icon(key) {
		const l = key !== "R";
		const r = key !== "L";
		const side = (on) => on ? "tgSpkOn" : "tgSpkOff";
		return "<svg class=\"tgChanIcon\" viewBox=\"0 0 72 24\" width=\"72\" height=\"24\" aria-hidden=\"true\" focusable=\"false\">"
			+ "<path class=\"" + side(l) + "\" d=\"M3 9h4l5-4v14l-5-4H3z\"/>"
			+ (l ? "<path class=\"tgSpkWave\" d=\"M15.5 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13\"/>" : "")
			+ (key === "B" ? "<circle class=\"tgSpkDot\" cx=\"36\" cy=\"12\" r=\"3\"/>" : "")
			+ (r ? "<path class=\"tgSpkWave\" d=\"M53 8.5a5 5 0 0 0 0 7M49.5 5.5a9 9 0 0 0 0 13\"/>" : "")
			+ "<path class=\"" + side(r) + "\" d=\"M69 9h-4l-5-4v14l5-4h4z\"/>"
			+ "</svg>";
	}

	/**
	 * Kanalwahl Links | Mitte | Rechts als drei gleich breite Schaltflächen mit aria-pressed.
	 * items: [{ key, label, aria }]
	 */
	return Control.extend("tonegen.control.ChannelPicker", {
		metadata: {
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
		},

		onclick(event) {
			const btn = event.target.closest("button[data-tg-key]");
			if (!btn) {
				return;
			}
			const key = btn.getAttribute("data-tg-key");
			if (key !== this.getSelectedKey()) {
				this.setSelectedKey(key);
				this.fireChange({ key });
			}
		},

		renderer: {
			apiVersion: 2,
			render(rm, ctrl) {
				const sel = ctrl.getSelectedKey();
				rm.openStart("div", ctrl);
				rm.class("tgChannels");
				rm.attr("role", "group");
				const lb = ctrl.getAriaLabelledBy();
				if (lb.length) {
					rm.attr("aria-labelledby", lb.join(" "));
				}
				rm.openEnd();
				(ctrl.getItems() || []).forEach((it) => {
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
		}
	});
});
