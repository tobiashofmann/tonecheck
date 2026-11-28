import Controller from "sap/ui/core/mvc/Controller";
import type Control from "sap/ui/core/Control";
import type SegmentedButton from "sap/m/SegmentedButton";
import type { SegmentedButton$SelectionChangeEvent } from "sap/m/SegmentedButton";
import type UI5Event from "sap/ui/base/Event";
import type Component from "../Component";
import type AppState from "../model/AppState";

/**
 * @namespace tonegen.controller
 */
export default class BaseController extends Controller {
	/** zentraler Zustand der App */
	protected state(): AppState {
		return (this.getOwnerComponent() as Component).getAppState();
	}

	/** Schlüssel des gewählten Eintrags eines SegmentedButton. */
	protected selectedKey(event: SegmentedButton$SelectionChangeEvent): string {
		const item = event.getParameter("item");
		return item ? item.getKey() : (event.getSource() as SegmentedButton).getSelectedKey();
	}

	/** Wert aus dem Binding-Kontext des auslösenden Controls ("app"-Modell). */
	protected contextValue<T>(event: UI5Event, prop: string): T | undefined {
		const ctx = (event.getSource() as Control).getBindingContext("app");
		return ctx ? (ctx.getProperty(prop) as T) : undefined;
	}
}
