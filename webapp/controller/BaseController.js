sap.ui.define([
	"sap/ui/core/mvc/Controller"
], function (Controller) {
	"use strict";

	return Controller.extend("tonegen.controller.BaseController", {
		/** @returns {tonegen.model.AppState} zentraler Zustand der App */
		state() {
			return this.getOwnerComponent().getAppState();
		},

		/** Schlüssel des gewählten Eintrags eines SegmentedButton. */
		selectedKey(event) {
			const item = event.getParameter("item");
			return item ? item.getKey() : event.getSource().getSelectedKey();
		},

		/** Wert aus dem Binding-Kontext des auslösenden Controls ("app"-Modell). */
		contextValue(event, prop) {
			const ctx = event.getSource().getBindingContext("app");
			return ctx ? ctx.getProperty(prop) : undefined;
		}
	});
});
