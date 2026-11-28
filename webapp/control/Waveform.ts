/**
 * Control `Waveform`.
 *
 * @packageDocumentation
 */

import Control from "sap/ui/core/Control";
import type { MetadataOptions } from "sap/ui/core/Element";
import type RenderManager from "sap/ui/core/RenderManager";
import encodeXML from "sap/base/security/encodeXML";

/**
 * Waveform of the recording. Variant `envelope`: envelope (filled), variant `line`: live oscilloscope.
 * The path (viewBox 600 × 160) comes from the {@link model/Analyzer!Analyzer | Analyzer}.
 *
 * @namespace de.itsfullofstars.tonecheck.control
 */
export default class Waveform extends Control {
	/**
	 * Creates the control, either with an ID only or with settings only.
	 *
	 * @param id - ID of the control, or the settings (`$WaveformSettings`); without an ID, UI5 generates one
	 */
	constructor(id?: string | $WaveformSettings);
	/**
	 * Creates the control.
	 *
	 * @param id - ID of the control
	 * @param settings - initial property values (`$WaveformSettings`, types in `Waveform.gen.d.ts`)
	 */
	constructor(id?: string, settings?: $WaveformSettings);
	constructor(id?: string, settings?: $WaveformSettings) {
		super(id, settings);
	}

	/**
	 * Control metadata: properties, associations and events. UI5 generates getters and setters
	 * from it (types in `Waveform.gen.d.ts`).
	 */
	static readonly metadata: MetadataOptions = {
		properties: {
			path: { type: "string", defaultValue: "" },
			variant: { type: "string", defaultValue: "envelope" },
			ariaLabel: { type: "string", defaultValue: "" }
		}
	};

	/**
	 * Sets the path. If the control is rendered, only the `d` attribute is changed in the DOM
	 * (live display without re-rendering).
	 *
	 * @param path - SVG path data
	 * @returns this, for chaining
	 */
	setPath(path: string): this {
		this.setProperty("path", path, true);
		const el = this.getDomRef()?.querySelector("path.tgRecLine");
		if (el) {
			el.setAttribute("d", path || "M0 80");
		} else {
			this.invalidate();
		}
		return this;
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
		render(rm: RenderManager, ctrl: Waveform): void {
			const env = ctrl.getVariant() === "envelope";
			rm.openStart("div", ctrl);
			rm.class("tgPlot");
			rm.openEnd();
			rm.unsafeHtml("<svg class=\"tgPlotSvg\" viewBox=\"0 0 600 160\" preserveAspectRatio=\"none\" style=\"height:160px\""
				+ " role=\"img\" aria-label=\"" + encodeXML(ctrl.getAriaLabel()) + "\">"
				+ "<line class=\"tgPlotAxis\" x1=\"0\" y1=\"80\" x2=\"600\" y2=\"80\"/>"
				+ "<path class=\"tgRecLine " + (env ? "tgRecEnvelope" : "tgRecLive") + "\" d=\"" + (ctrl.getPath() || "M0 80") + "\"/>"
				+ "</svg>");
			rm.close("div");
		}
	};
}
