/**
 * Controller des Tabs „Hörtest“.
 *
 * @packageDocumentation
 */

import BaseController from "./BaseController";
import type { SegmentedButton$SelectionChangeEvent } from "sap/m/SegmentedButton";
import type { Ear } from "../model/AppState";

/**
 * Controller des Tabs „Hörtest“: Testfrequenzen je Ohr abspielen und bewerten.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class Hoertest extends BaseController {
	/**
	 * Ohr wählen; der Test beginnt für dieses Ohr von vorn.
	 *
	 * @param event - selectionChange-Event; Schlüssel `L` oder `R`
	 */
	onEar(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setEar(this.selectedKey(event) as Ear);
	}

	/** Spielt die aktuelle Testfrequenz ab oder stoppt sie. */
	onPlay(): void {
		this.state().toggleHear();
	}

	/**
	 * Bewertet die aktuelle Testfrequenz und geht zur nächsten.
	 *
	 * @param heard - `true` = gehört, `false` = nicht gehört
	 */
	onMark(heard: boolean): void {
		this.state().markHeard(heard);
	}

	/** Setzt den Hörtest für beide Ohren zurück. */
	onReset(): void {
		this.state().resetHear();
	}
}
