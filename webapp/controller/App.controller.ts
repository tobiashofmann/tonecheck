/**
 * Controller of the main view.
 *
 * @packageDocumentation
 */

import BaseController from "./BaseController";
import formatMessage from "sap/base/strings/formatMessage";
import type Dialog from "sap/m/Dialog";
import type { IconTabBar$SelectEvent } from "sap/m/IconTabBar";

/**
 * Controller of the main view: header, tabs and info dialog.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class App extends BaseController {
	/** Info dialog, loaded when first opened. */
	private _infoDialog?: Dialog;

	/**
	 * Tab change: stops any running playback and recording and shows the new tab.
	 *
	 * @param event - select event of the IconTabBar
	 */
	onTabSelect(event: IconTabBar$SelectEvent): void {
		// A tab change stops any running playback and recording.
		this.state().selectTab(event.getParameter("key") as string);
	}

	/** “Stop all”: ends playback and recording. */
	onStopAll(): void {
		this.state().stopAll();
	}

	/**
	 * Opens the info dialog; the fragment is loaded on the first call.
	 *
	 * @returns promise that resolves once the dialog is open
	 */
	async onInfo(): Promise<void> {
		if (!this._infoDialog) {
			this._infoDialog = await this.loadFragment({ name: "de.itsfullofstars.tonecheck.view.InfoDialog" }) as Dialog;
		}
		this._infoDialog.open();
	}

	/**
	 * Formatter for texts with placeholders, e.g. “Version \{0\}”.
	 *
	 * @param pattern - text with placeholders from the i18n model
	 * @param args - values for the placeholders
	 * @returns formatted text, empty without a pattern
	 */
	formatMessage(pattern: string, ...args: unknown[]): string {
		return pattern ? formatMessage(pattern, args) : "";
	}

	/** Closes the info dialog. */
	onInfoClose(): void {
		this._infoDialog?.close();
	}
}
