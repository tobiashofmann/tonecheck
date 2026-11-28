/**
 * Common base of the controllers.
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
 * Base of all controllers: access to the app state and helpers for reading events.
 *
 * Controllers contain no logic; they only call methods of {@link model/AppState!AppState | AppState}.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class BaseController extends Controller {
	/**
	 * Returns the central state of the app.
	 *
	 * @returns the {@link model/AppState!AppState | AppState} of the owner component
	 */
	protected state(): AppState {
		return (this.getOwnerComponent() as Component).getAppState();
	}

	/**
	 * Reads the key of the selected item of a SegmentedButton.
	 *
	 * @param event - selectionChange event of the SegmentedButton
	 * @returns key of the selected item
	 */
	protected selectedKey(event: SegmentedButton$SelectionChangeEvent): string {
		const item = event.getParameter("item");
		return item ? item.getKey() : (event.getSource() as SegmentedButton).getSelectedKey();
	}

	/**
	 * Reads a value from the binding context (model “app”) of the control that fired the event.
	 *
	 * @typeParam T - expected type of the value
	 * @param event - event of a control inside a list binding
	 * @param prop - relative path of the property, e.g. `freq`
	 * @returns value of the property, or `undefined` without a binding context
	 */
	protected contextValue<T>(event: UI5Event, prop: string): T | undefined {
		const ctx = (event.getSource() as Control).getBindingContext("app");
		return ctx ? (ctx.getProperty(prop) as T) : undefined;
	}
}
