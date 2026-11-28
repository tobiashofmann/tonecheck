import UIComponent from "sap/ui/core/UIComponent";
import Device from "sap/ui/Device";
import Localization from "sap/base/i18n/Localization";
import type ResourceModel from "sap/ui/model/resource/ResourceModel";
import AppState from "./model/AppState";
import fmt from "./model/formatter";

type MediaParams = { name?: string };

/**
 * @namespace tonegen
 */
export default class Component extends UIComponent {
	static readonly metadata = {
		manifest: "json",
		interfaces: ["sap.ui.core.IAsyncContentCreation"]
	};

	private _state!: AppState;
	private _onMedia!: (params: MediaParams) => void;

	init(): void {
		super.init();

		// Sprache der Oberfläche (Browser oder ?sap-ui-language=…) auch für Zahlenformate
		const lang = Localization.getLanguageTag().toString();
		fmt.configure({ locale: lang });
		document.documentElement.lang = lang;

		this._state = new AppState(
			sap.ui.require.toUrl("tonegen/model/RecorderWorklet.js"),
			this.getManifestEntry("/sap.app/applicationVersion/version") as string
		);
		this.setModel(this._state.getModel(), "app");

		void Promise.resolve((this.getModel("i18n") as ResourceModel).getResourceBundle()).then((bundle) => {
			this._state.setBundle(bundle);
		});

		// Smartphone-Darstellung nach Fensterbreite (SAP-Standard: Phone < 600 px)
		const rangeSet = Device.media.RANGESETS.SAP_STANDARD;
		this._onMedia = (params) => this._state.setPhone(params.name === "Phone");
		Device.media.attachHandler(this._onMedia, this, rangeSet);
		this._onMedia(Device.media.getCurrentRange(rangeSet));
	}

	getAppState(): AppState {
		return this._state;
	}

	destroy(): void {
		Device.media.detachHandler(this._onMedia, this, Device.media.RANGESETS.SAP_STANDARD);
		if (this._state) {
			this._state.destroy();
		}
		super.destroy();
	}
}
