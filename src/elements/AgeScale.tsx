// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-age-scale`.
 *
 * @packageDocumentation
 */

import UI5Element from "@ui5/webcomponents-base/dist/UI5Element.js";
import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import property from "@ui5/webcomponents-base/dist/decorators/property.js";
import jsxRenderer from "@ui5/webcomponents-base/dist/renderer/JsxRenderer.js";
import styles from "./AgeScale.css?inline";

/** An age group on the scale. */
export interface AgeItem {
	/** Age range */
	label: string;
	/** Typical upper hearing limit, formatted */
	freq: string;
	/** Which ear reached this group */
	mark?: string;
	/** Group reached by at least one ear */
	active?: boolean;
	/** Accessible name of the group */
	aria: string;
}

/** Renders the shadow DOM of {@link AgeScale}. */
function template(this: AgeScale) {
	return (
		<ol class="tgAgeScale" aria-label={this.accessibleName}>
			{this.items.map((item) => (
				<li class={{ tgAge: true, tgAgeActive: !!item.active }} aria-current={item.active ? "true" : undefined} aria-label={item.aria}>
					<span class="tgAgeLabel" aria-hidden="true">{item.label}</span>
					<span class="tgAgeFreq" aria-hidden="true">{item.freq}</span>
					<span class="tgAgeMark" aria-hidden="true">{item.mark || ""}</span>
				</li>
			))}
		</ol>
	);
}

/**
 * Scale of age groups with the typical upper hearing limit, ascending by frequency.
 * The reached group is highlighted and carries the ear marker.
 */
@customElement({ tag: "tc-age-scale", renderer: jsxRenderer, styles, template })
export default class AgeScale extends UI5Element {
	/** Age groups */
	@property({ type: Array })
	items: AgeItem[] = [];

	/** Accessible name of the list */
	@property()
	accessibleName?: string;
}

AgeScale.define();
