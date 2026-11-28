/**
 * Gemeinsame Basis der Controller.
 *
 * @packageDocumentation
 */

import Controller from "sap/ui/core/mvc/Controller";
import type Control from "sap/ui/core/Control";
import type SegmentedButton from "sap/m/SegmentedButton";
import type { SegmentedButton$SelectionChangeEvent } from "sap/m/SegmentedButton";
import type UI5Event from "sap/ui/base/Event";
import type Component from "../Component";
import type AppState from "../model/AppState";

/**
 * Basis aller Controller: Zugriff auf den App-Zustand und Hilfen zum Auslesen von Events.
 *
 * Die Controller enthalten keine Logik; sie rufen nur Methoden von {@link model/AppState!AppState | AppState} auf.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class BaseController extends Controller {
	/**
	 * Liefert den zentralen Zustand der App.
	 *
	 * @returns der {@link model/AppState!AppState | AppState} der Owner-Component
	 */
	protected state(): AppState {
		return (this.getOwnerComponent() as Component).getAppState();
	}

	/**
	 * Liest den Schlüssel des gewählten Eintrags eines SegmentedButton.
	 *
	 * @param event - selectionChange-Event des SegmentedButton
	 * @returns Schlüssel des gewählten Eintrags
	 */
	protected selectedKey(event: SegmentedButton$SelectionChangeEvent): string {
		const item = event.getParameter("item");
		return item ? item.getKey() : (event.getSource() as SegmentedButton).getSelectedKey();
	}

	/**
	 * Liest einen Wert aus dem Binding-Kontext (Modell „app“) des auslösenden Controls.
	 *
	 * @typeParam T - erwarteter Typ des Werts
	 * @param event - Event eines Controls innerhalb eines Listen-Bindings
	 * @param prop - relativer Pfad der Eigenschaft, z. B. `freq`
	 * @returns Wert der Eigenschaft oder `undefined` ohne Binding-Kontext
	 */
	protected contextValue<T>(event: UI5Event, prop: string): T | undefined {
		const ctx = (event.getSource() as Control).getBindingContext("app");
		return ctx ? (ctx.getProperty(prop) as T) : undefined;
	}
}
