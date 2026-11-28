/**
 * UI5-Component der App: Einstieg, Modelle und Gerätetyp.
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

/** Parameter des Media-Handlers von `sap/ui/Device` (nur der Name des Bereichs wird gebraucht). */
type MediaParams = { name?: string };

/**
 * Component der App „Tone Check“.
 *
 * Legt den zentralen {@link model/AppState!AppState | AppState} an, stellt dessen JSONModel als Modell „app“ bereit
 * und meldet, ob die Smartphone-Darstellung aktiv ist (Breite unter 600 px).
 *
 * @namespace de.itsfullofstars.tonecheck
 */
export default class Component extends UIComponent {
	/**
	 * Erzeugt die Component, wahlweise nur mit ID oder nur mit Settings.
	 * Die App startet sie über `ComponentSupport` aus index.html.
	 *
	 * @param id - ID der Component oder die Settings; ohne ID vergibt UI5 eine
	 */
	constructor(id?: string | $UIComponentSettings);
	/**
	 * Erzeugt die Component.
	 *
	 * @param id - ID der Component
	 * @param settings - Settings der Component
	 */
	constructor(id?: string, settings?: $UIComponentSettings);
	constructor(id?: string, settings?: $UIComponentSettings) {
		super(id, settings);
	}

	/** Component-Metadaten: Manifest und asynchrone Inhaltserzeugung. */
	static readonly metadata = {
		manifest: "json",
		interfaces: ["sap.ui.core.IAsyncContentCreation"]
	};

	/** Zentraler Zustand der App. */
	private _state!: AppState;
	/** Handler für Wechsel des Bildschirmbereichs (Phone/Tablet/Desktop). */
	private _onMedia!: (params: MediaParams) => void;

	/**
	 * Initialisiert die Component.
	 *
	 * Setzt Sprache und Zahlenformat, erzeugt den {@link model/AppState!AppState | AppState}, übergibt ihm das
	 * ResourceBundle, sobald es geladen ist, und registriert den Media-Handler für die Smartphone-Darstellung.
	 */
	init(): void {
		super.init();

		// Sprache der Oberfläche (Browser oder ?sap-ui-language=…) auch für Zahlenformate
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

		// Smartphone-Darstellung nach Fensterbreite (SAP-Standard: Phone < 600 px)
		const rangeSet = Device.media.RANGESETS.SAP_STANDARD;
		this._onMedia = (params) => this._state.setPhone(params.name === "Phone");
		Device.media.attachHandler(this._onMedia, this, rangeSet);
		this._onMedia(Device.media.getCurrentRange(rangeSet));
	}

	/**
	 * Liefert den zentralen Zustand der App.
	 *
	 * @returns der {@link model/AppState!AppState | AppState} dieser Component
	 */
	getAppState(): AppState {
		return this._state;
	}

	/** Gibt Media-Handler, Audio-Ressourcen und Modell frei. */
	destroy(): void {
		Device.media.detachHandler(this._onMedia, this, Device.media.RANGESETS.SAP_STANDARD);
		if (this._state) {
			this._state.destroy();
		}
		super.destroy();
	}
}
