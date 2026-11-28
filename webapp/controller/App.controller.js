sap.ui.define([
	"./BaseController",
	"sap/base/strings/formatMessage"
], function (BaseController, formatMessage) {
	"use strict";

	return BaseController.extend("tonegen.controller.App", {
		onTabSelect(event) {
			// Ein Tabwechsel stoppt jede laufende Wiedergabe und Aufnahme.
			this.state().selectTab(event.getParameter("key"));
		},

		onStopAll() {
			this.state().stopAll();
		},

		async onInfo() {
			if (!this._infoDialog) {
				this._infoDialog = await this.loadFragment({ name: "tonegen.view.InfoDialog" });
			}
			this._infoDialog.open();
		},

		/** Formatter für Texte mit Platzhaltern, z. B. „Version {0}“. */
		formatMessage(pattern, ...args) {
			return pattern ? formatMessage(pattern, args) : "";
		},

		onInfoClose() {
			this._infoDialog.close();
		}
	});
});
