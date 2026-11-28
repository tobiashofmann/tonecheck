sap.ui.define([
	"./BaseController"
], function (BaseController) {
	"use strict";

	return BaseController.extend("tonegen.controller.Subwoofer", {
		onTile(event) {
			this.state().toggleSubTile(this.contextValue(event, "freq"));
		},

		onSweep() {
			this.state().toggleSweep();
		},

		onVolume(event) {
			this.state().setVolume(Number(event.getParameter("value")));
		}
	});
});
