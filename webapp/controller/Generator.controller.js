sap.ui.define([
	"./BaseController"
], function (BaseController) {
	"use strict";

	return BaseController.extend("tonegen.controller.Generator", {
		onTogglePlay() {
			this.state().toggleGen();
		},

		onFreqSlider(event) {
			this.state().setSliderPos(Number(event.getParameter("value")));
		},

		onStep(kind) {
			this.state().step(kind);
		},

		onFreqLiveChange(event) {
			this.state().freqInput(event.getParameter("value"), false);
		},

		onFreqChange(event) {
			this.state().freqInput(event.getParameter("value"), true);
		},

		onWays(event) {
			this.state().setWays(this.selectedKey(event));
		},

		onXo(event, key) {
			this.state().xoInput(key, event.getParameter("value"));
		},

		onResetXo() {
			this.state().resetCrossover();
		},

		onWave(event) {
			this.state().setWave(this.selectedKey(event));
		},

		onVolume(event) {
			this.state().setVolume(Number(event.getParameter("value")));
		},

		onChannel(event) {
			this.state().setChannel(event.getParameter("key"));
		},

		onFade(event) {
			this.state().setFade(event.getParameter("state"));
		},

		onPreset(event) {
			this.state().setPreset(this.contextValue(event, "freq"));
		}
	});
});
