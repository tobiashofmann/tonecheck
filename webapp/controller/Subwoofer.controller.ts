import BaseController from "./BaseController";
import type { ToggleButton$PressEvent } from "sap/m/ToggleButton";
import type { Slider$LiveChangeEvent } from "sap/m/Slider";

/**
 * @namespace tonegen.controller
 */
export default class Subwoofer extends BaseController {
	onTile(event: ToggleButton$PressEvent): void {
		const freq = this.contextValue<number>(event, "freq");
		if (freq !== undefined) {
			this.state().toggleSubTile(freq);
		}
	}

	onSweep(): void {
		this.state().toggleSweep();
	}

	onVolume(event: Slider$LiveChangeEvent): void {
		this.state().setVolume(Number(event.getParameter("value")));
	}
}
