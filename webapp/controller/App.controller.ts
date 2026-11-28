import BaseController from "./BaseController";
import formatMessage from "sap/base/strings/formatMessage";
import type Dialog from "sap/m/Dialog";
import type { IconTabBar$SelectEvent } from "sap/m/IconTabBar";

/**
 * @namespace tonegen.controller
 */
export default class App extends BaseController {
	private _infoDialog?: Dialog;

	onTabSelect(event: IconTabBar$SelectEvent): void {
		// Ein Tabwechsel stoppt jede laufende Wiedergabe und Aufnahme.
		this.state().selectTab(event.getParameter("key") as string);
	}

	onStopAll(): void {
		this.state().stopAll();
	}

	async onInfo(): Promise<void> {
		if (!this._infoDialog) {
			this._infoDialog = await this.loadFragment({ name: "tonegen.view.InfoDialog" }) as Dialog;
		}
		this._infoDialog.open();
	}

	/** Formatter für Texte mit Platzhaltern, z. B. „Version {0}“. */
	formatMessage(pattern: string, ...args: unknown[]): string {
		return pattern ? formatMessage(pattern, args) : "";
	}

	onInfoClose(): void {
		this._infoDialog?.close();
	}
}
