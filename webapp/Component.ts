/**
 * UI5 component of the app: entry point, models and device type.
 *
 * @packageDocumentation
 */

import UIComponent from "sap/ui/core/UIComponent";
import type { $UIComponentSettings } from "sap/ui/core/UIComponent";
import Device from "sap/ui/Device";
import Localization from "sap/base/i18n/Localization";
import type ResourceModel from "sap/ui/model/resource/ResourceModel";
import AppState from "./model/AppState";
import fmt from "./model/formatter";

/** Parameters of the media handler of `sap/ui/Device` (only the range name is used). */
type MediaParams = { name?: string };

/**
 * Component of the “Tone Check” app.
 *
 * Creates the central {@link model/AppState!AppState | AppState}, provides its JSONModel as model “app”
 * and reports whether the phone layout is active (width below 600 px).
 *
 * @namespace de.itsfullofstars.tonecheck
 */
export default class Component extends UIComponent {
	/**
	 * Creates the component, either with an ID only or with settings only.
	 * The app starts it through `ComponentSupport` from index.html.
	 *
	 * @param id - ID of the component, or the settings; without an ID, UI5 generates one
	 */
	constructor(id?: string | $UIComponentSettings);
	/**
	 * Creates the component.
	 *
	 * @param id - ID of the component
	 * @param settings - settings of the component
	 */
	constructor(id?: string, settings?: $UIComponentSettings);
	constructor(id?: string, settings?: $UIComponentSettings) {
		super(id, settings);
	}

	/** Component metadata: manifest and asynchronous content creation. */
	static readonly metadata = {
		manifest: "json",
		interfaces: ["sap.ui.core.IAsyncContentCreation"]
	};

	/** Central state of the app. */
	private _state!: AppState;
	/** Handler for changes of the screen range (phone/tablet/desktop). */
	private _onMedia!: (params: MediaParams) => void;

	/**
	 * Initializes the component.
	 *
	 * Sets language and number format, creates the {@link model/AppState!AppState | AppState}, passes the resource bundle
	 * to it once loaded, and registers the media handler for the phone layout.
	 */
	init(): void {
		super.init();

		// UI language (browser or ?sap-ui-language=…) also for number formats
		const lang = Localization.getLanguageTag().toString();
		fmt.configure({ locale: lang });
		document.documentElement.lang = lang;

		this._state = new AppState(
			sap.ui.require.toUrl("de/itsfullofstars/tonecheck/model/RecorderWorklet.js"),
			this.getManifestEntry("/sap.app/applicationVersion/version") as string
		);
		this.setModel(this._state.getModel(), "app");

		void Promise.resolve((this.getModel("i18n") as ResourceModel).getResourceBundle()).then((bundle) => {
			this._state.setBundle(bundle);
		});

		// Phone layout by window width (SAP standard: phone < 600 px)
		const rangeSet = Device.media.RANGESETS.SAP_STANDARD;
		this._onMedia = (params) => this._state.setPhone(params.name === "Phone");
		Device.media.attachHandler(this._onMedia, this, rangeSet);
		this._onMedia(Device.media.getCurrentRange(rangeSet));
	}

	/**
	 * Returns the central state of the app.
	 *
	 * @returns the {@link model/AppState!AppState | AppState} of this component
	 */
	getAppState(): AppState {
		return this._state;
	}

	/** Releases the media handler, audio resources and the model. */
	destroy(): void {
		Device.media.detachHandler(this._onMedia, this, Device.media.RANGESETS.SAP_STANDARD);
		if (this._state) {
			this._state.destroy();
		}
		super.destroy();
	}
}
