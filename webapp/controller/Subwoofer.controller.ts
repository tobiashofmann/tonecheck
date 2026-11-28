/**
 * Controller of the “Subwoofer test” tab.
 *
 * @packageDocumentation
 */

import BaseController from "./BaseController";
import type { ToggleButton$PressEvent } from "sap/m/ToggleButton";
import type { Slider$LiveChangeEvent } from "sap/m/Slider";

/**
 * Controller of the “Subwoofer test” tab: single tones 20–160 Hz and sweep 20–200 Hz.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class Subwoofer extends BaseController {
	/**
	 * Switches a single tone on or off.
	 *
	 * @param event - press event of the tile; the frequency comes from the binding context
	 */
	onTile(event: ToggleButton$PressEvent): void {
		const freq = this.contextValue<number>(event, "freq");
		if (freq !== undefined) {
			this.state().toggleSubTile(freq);
		}
	}

	/** Starts or stops the sweep. */
	onSweep(): void {
		this.state().toggleSweep();
	}

	/**
	 * Changes the volume.
	 *
	 * @param event - liveChange event of the slider (0–100)
	 */
	onVolume(event: Slider$LiveChangeEvent): void {
		this.state().setVolume(Number(event.getParameter("value")));
	}
}
