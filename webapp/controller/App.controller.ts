/**
 * Controller der Hauptansicht.
 *
 * @packageDocumentation
 */

import BaseController from "./BaseController";
import formatMessage from "sap/base/strings/formatMessage";
import type Dialog from "sap/m/Dialog";
import type { IconTabBar$SelectEvent } from "sap/m/IconTabBar";

/**
 * Controller der Hauptansicht: Kopfbereich, Tabs und Info-Dialog.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class App extends BaseController {
	/** Info-Dialog, beim ersten Öffnen geladen. */
	private _infoDialog?: Dialog;

	/**
	 * Tabwechsel: stoppt jede laufende Wiedergabe und Aufnahme und zeigt den neuen Tab.
	 *
	 * @param event - select-Event der IconTabBar
	 */
	onTabSelect(event: IconTabBar$SelectEvent): void {
		// Ein Tabwechsel stoppt jede laufende Wiedergabe und Aufnahme.
		this.state().selectTab(event.getParameter("key") as string);
	}

	/** „Alles stoppen“: beendet Wiedergabe und Aufnahme. */
	onStopAll(): void {
		this.state().stopAll();
	}

	/**
	 * Öffnet den Info-Dialog; das Fragment wird beim ersten Aufruf geladen.
	 *
	 * @returns Promise, das nach dem Öffnen erfüllt ist
	 */
	async onInfo(): Promise<void> {
		if (!this._infoDialog) {
			this._infoDialog = await this.loadFragment({ name: "de.itsfullofstars.tonecheck.view.InfoDialog" }) as Dialog;
		}
		this._infoDialog.open();
	}

	/**
	 * Formatter für Texte mit Platzhaltern, z. B. „Version \{0\}“.
	 *
	 * @param pattern - Text mit Platzhaltern aus dem i18n-Modell
	 * @param args - Werte für die Platzhalter
	 * @returns formatierter Text, leer ohne Muster
	 */
	formatMessage(pattern: string, ...args: unknown[]): string {
		return pattern ? formatMessage(pattern, args) : "";
	}

	/** Schließt den Info-Dialog. */
	onInfoClose(): void {
		this._infoDialog?.close();
	}
}
