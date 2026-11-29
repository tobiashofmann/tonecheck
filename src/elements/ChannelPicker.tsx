// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-channel-picker`.
 *
 * @packageDocumentation
 */

import UI5Element from "@ui5/webcomponents-base/dist/UI5Element.js";
import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import event from "@ui5/webcomponents-base/dist/decorators/event-strict.js";
import property from "@ui5/webcomponents-base/dist/decorators/property.js";
import jsxRenderer from "@ui5/webcomponents-base/dist/renderer/JsxRenderer.js";
import styles from "./ChannelPicker.css?inline";

/** A button of the channel selection. */
export interface ChannelItem {
	/** Channel: `L`, `B` (center) or `R` */
	key: string;
	/** Visible text */
	label: string;
	/** Accessible name of the button */
	aria: string;
}

/**
 * SVG icon of a channel button: two speakers; the active one is filled and has sound waves,
 * for “center” both plus a dot.
 *
 * @param channel - channel: `L`, `B` (center) or `R`
 * @returns the icon
 */
function icon(channel: string) {
	const left = channel !== "R";
	const right = channel !== "L";
	const side = (on: boolean) => on ? "tgSpkOn" : "tgSpkOff";
	return (
		<svg class="tgChanIcon" viewBox="0 0 72 24" width="72" height="24" aria-hidden="true" focusable="false">
			<path class={side(left)} d="M3 9h4l5-4v14l-5-4H3z" />
			{left && <path class="tgSpkWave" d="M15.5 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13" />}
			{channel === "B" && <circle class="tgSpkDot" cx="36" cy="12" r="3" />}
			{right && <path class="tgSpkWave" d="M53 8.5a5 5 0 0 0 0 7M49.5 5.5a9 9 0 0 0 0 13" />}
			<path class={side(right)} d="M69 9h-4l-5-4v14l5-4h4z" />
		</svg>
	);
}

/** Renders the shadow DOM of {@link ChannelPicker}. */
function template(this: ChannelPicker) {
	return (
		<div class="tgChannels" role="group" aria-label={this.accessibleName}>
			{this.items.map((item) => {
				const on = item.key === this.selectedKey;
				return (
					<button type="button" class={{ tgChannel: true, tgChannelOn: on }} data-key={item.key}
						aria-pressed={on ? "true" : "false"} aria-label={item.aria}
						onClick={() => this.select(item.key)}>
						{icon(item.key)}
						<span aria-hidden="true">{item.label}</span>
					</button>
				);
			})}
		</div>
	);
}

/**
 * Channel selection Left | Center | Right as three equally wide buttons with `aria-pressed`.
 *
 * Fires `change` with the key of the selected channel.
 */
@customElement({ tag: "tc-channel-picker", renderer: jsxRenderer, styles, template })
@event("change", { bubbles: true })
export default class ChannelPicker extends UI5Element {
	/** Types of the fired events */
	eventDetails!: {
		/** The user selected another channel. */
		change: {
			/** Selected channel */
			key: string;
		};
	};

	/** Selected channel */
	@property()
	selectedKey = "B";

	/** The three buttons */
	@property({ type: Array })
	items: ChannelItem[] = [];

	/** Accessible name of the button group */
	@property()
	accessibleName?: string;

	/**
	 * Selects a channel and fires `change` if it differs from the current one.
	 *
	 * @param key - clicked channel
	 */
	select(key: string): void {
		if (key !== this.selectedKey) {
			this.selectedKey = key;
			this.fireDecoratorEvent("change", { key });
		}
	}
}

ChannelPicker.define();
