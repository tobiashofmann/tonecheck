sap.ui.define([
	"./BaseController"
], function (BaseController) {
	"use strict";

	return BaseController.extend("tonegen.controller.Hoertest", {
		onEar(event) {
			this.state().setEar(this.selectedKey(event));
		},

		onPlay() {
			this.state().toggleHear();
		},

		onMark(heard) {
			this.state().markHeard(heard);
		},

		onReset() {
			this.state().resetHear();
		}
	});
});
