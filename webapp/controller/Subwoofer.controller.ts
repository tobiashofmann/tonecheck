/**
 * Controller des Tabs „Subwoofer-Test“.
 *
 * @packageDocumentation
 */

import BaseController from "./BaseController";
import type { ToggleButton$PressEvent } from "sap/m/ToggleButton";
import type { Slider$LiveChangeEvent } from "sap/m/Slider";

/**
 * Controller des Tabs „Subwoofer-Test“: Einzeltöne 20–160 Hz und Gleitton 20–200 Hz.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class Subwoofer extends BaseController {
	/**
	 * Einzelton ein- oder ausschalten.
	 *
	 * @param event - press-Event der Kachel; die Frequenz kommt aus dem Binding-Kontext
	 */
	onTile(event: ToggleButton$PressEvent): void {
		const freq = this.contextValue<number>(event, "freq");
		if (freq !== undefined) {
			this.state().toggleSubTile(freq);
		}
	}

	/** Startet oder stoppt den Gleitton. */
	onSweep(): void {
		this.state().toggleSweep();
	}

	/**
	 * Lautstärke ändern.
	 *
	 * @param event - liveChange-Event des Reglers (0–100)
	 */
	onVolume(event: Slider$LiveChangeEvent): void {
		this.state().setVolume(Number(event.getParameter("value")));
	}
}
