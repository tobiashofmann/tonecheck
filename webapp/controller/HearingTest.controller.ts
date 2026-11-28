/**
 * Controller of the “Hearing test” tab.
 *
 * @packageDocumentation
 */

import BaseController from "./BaseController";
import type { SegmentedButton$SelectionChangeEvent } from "sap/m/SegmentedButton";
import type { Ear } from "../model/AppState";

/**
 * Controller of the “Hearing test” tab: plays test frequencies per ear and records the ratings.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class HearingTest extends BaseController {
	/**
	 * Selects the ear; the test restarts for this ear.
	 *
	 * @param event - selectionChange event; key `L` or `R`
	 */
	onEar(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setEar(this.selectedKey(event) as Ear);
	}

	/** Plays or stops the current test frequency. */
	onPlay(): void {
		this.state().toggleHear();
	}

	/**
	 * Rates the current test frequency and moves to the next one.
	 *
	 * @param heard - `true` = heard, `false` = not heard
	 */
	onMark(heard: boolean): void {
		this.state().markHeard(heard);
	}

	/** Resets the hearing test for both ears. */
	onReset(): void {
		this.state().resetHear();
	}
}
