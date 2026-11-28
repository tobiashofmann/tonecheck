/**
 * Controller des Tabs „Aufnahme“.
 *
 * @packageDocumentation
 */

import BaseController from "./BaseController";
import type { SegmentedButton$SelectionChangeEvent } from "sap/m/SegmentedButton";
import type { Switch$ChangeEvent } from "sap/m/Switch";

/**
 * Controller des Tabs „Aufnahme“: Mikrofonaufnahme und Analyse.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class Aufnahme extends BaseController {
	/**
	 * Wählt die Aufnahmedauer (2, 5, 10 s oder unbegrenzt).
	 *
	 * @param event - selectionChange-Event; Schlüssel in Sekunden, `0` = unbegrenzt
	 */
	onDuration(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setRecDuration(this.selectedKey(event));
	}

	/**
	 * Schaltet den Testton während der Aufnahme ein oder aus.
	 *
	 * @param event - change-Event des Switch
	 */
	onTone(event: Switch$ChangeEvent): void {
		this.state().setRecTone(!!event.getParameter("state"));
	}

	/** Startet oder stoppt die Aufnahme. */
	onToggleRec(): void {
		this.state().toggleRec();
	}

	/** Übernimmt die erkannte Frequenz in den Generator und wechselt dorthin. */
	onUseFreq(): void {
		this.state().useRecordedFreq();
	}
}
