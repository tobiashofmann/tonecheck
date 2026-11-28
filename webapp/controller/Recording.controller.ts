/**
 * Controller of the “Recording” tab.
 *
 * @packageDocumentation
 */

import BaseController from "./BaseController";
import type { SegmentedButton$SelectionChangeEvent } from "sap/m/SegmentedButton";
import type { Switch$ChangeEvent } from "sap/m/Switch";

/**
 * Controller of the “Recording” tab: microphone recording and analysis.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class Recording extends BaseController {
	/**
	 * Selects the recording duration (2, 5, 10 s or unlimited).
	 *
	 * @param event - selectionChange event; key in seconds, `0` = unlimited
	 */
	onDuration(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setRecDuration(this.selectedKey(event));
	}

	/**
	 * Switches the test tone during recording on or off.
	 *
	 * @param event - change event of the switch
	 */
	onTone(event: Switch$ChangeEvent): void {
		this.state().setRecTone(!!event.getParameter("state"));
	}

	/** Starts or stops the recording. */
	onToggleRec(): void {
		this.state().toggleRec();
	}

	/** Copies the detected frequency to the generator and switches to it. */
	onUseFreq(): void {
		this.state().useRecordedFreq();
	}
}
