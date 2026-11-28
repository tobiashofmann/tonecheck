sap.ui.define([
	"sap/ui/core/UIComponent",
	"sap/ui/Device",
	"./model/AppState"
], function (UIComponent, Device, AppState) {
	"use strict";

	return UIComponent.extend("tonegen.Component", {
		metadata: {
			manifest: "json",
			interfaces: ["sap.ui.core.IAsyncContentCreation"]
		},

		init() {
			UIComponent.prototype.init.apply(this, arguments);

			this._state = new AppState(
				sap.ui.require.toUrl("tonegen/model/RecorderWorklet.js"),
				this.getManifestEntry("/sap.app/applicationVersion/version")
			);
			this.setModel(this._state.getModel(), "app");

			Promise.resolve(this.getModel("i18n").getResourceBundle()).then((bundle) => {
				this._state.setBundle(bundle);
			});

			// Smartphone-Darstellung nach Fensterbreite (SAP-Standard: Phone < 600 px)
			const rangeSet = Device.media.RANGESETS.SAP_STANDARD;
			this._onMedia = (params) => this._state.setPhone(params.name === "Phone");
			Device.media.attachHandler(this._onMedia, this, rangeSet);
			this._onMedia(Device.media.getCurrentRange(rangeSet));
		},

		/** @returns {tonegen.model.AppState} */
		getAppState() {
			return this._state;
		},

		destroy() {
			Device.media.detachHandler(this._onMedia, this, Device.media.RANGESETS.SAP_STANDARD);
			if (this._state) {
				this._state.destroy();
			}
			UIComponent.prototype.destroy.apply(this, arguments);
		}
	});
});
