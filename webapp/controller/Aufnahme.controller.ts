import BaseController from "./BaseController";
import type { SegmentedButton$SelectionChangeEvent } from "sap/m/SegmentedButton";
import type { Switch$ChangeEvent } from "sap/m/Switch";

/**
 * @namespace tonegen.controller
 */
export default class Aufnahme extends BaseController {
	onDuration(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setRecDuration(this.selectedKey(event));
	}

	onTone(event: Switch$ChangeEvent): void {
		this.state().setRecTone(!!event.getParameter("state"));
	}

	onToggleRec(): void {
		this.state().toggleRec();
	}

	onUseFreq(): void {
		this.state().useRecordedFreq();
	}
}
