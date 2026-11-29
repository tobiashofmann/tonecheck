// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Web component `tc-step-indicator`.
 *
 * @packageDocumentation
 */

import UI5Element from "@ui5/webcomponents-base/dist/UI5Element.js";
import customElement from "@ui5/webcomponents-base/dist/decorators/customElement.js";
import property from "@ui5/webcomponents-base/dist/decorators/property.js";
import jsxRenderer from "@ui5/webcomponents-base/dist/renderer/JsxRenderer.js";
import styles from "./StepIndicator.css?inline";

/** A segment of the progress indicator. */
export interface Step {
	/** Result of the test frequency */
	state: "yes" | "no" | "current" | "open";
}

/** Renders the shadow DOM of {@link StepIndicator}. */
function template(this: StepIndicator) {
	return (
		<div class="tgSteps" role="img" aria-label={this.text}>
			{this.steps.map((step) => <span class={`tgStep tgStep-${step.state}`} />)}
		</div>
	);
}

/** Progress of the hearing test: one segment per test frequency. */
@customElement({ tag: "tc-step-indicator", renderer: jsxRenderer, styles, template })
export default class StepIndicator extends UI5Element {
	/** Segments */
	@property({ type: Array })
	steps: Step[] = [];

	/** Summary for screen readers */
	@property()
	text = "";
}

StepIndicator.define();
