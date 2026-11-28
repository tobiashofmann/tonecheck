sap.ui.define([
	"./BaseController"
], function (BaseController) {
	"use strict";

	return BaseController.extend("tonegen.controller.Aufnahme", {
		onDuration(event) {
			this.state().setRecDuration(this.selectedKey(event));
		},

		onTone(event) {
			this.state().setRecTone(event.getParameter("state"));
		},

		onToggleRec() {
			this.state().toggleRec();
		},

		onUseFreq() {
			this.state().useRecordedFreq();
		}
	});
});
