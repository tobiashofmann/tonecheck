import BaseController from "./BaseController";
import type { SegmentedButton$SelectionChangeEvent } from "sap/m/SegmentedButton";
import type { Ear } from "../model/AppState";

/**
 * @namespace tonegen.controller
 */
export default class Hoertest extends BaseController {
	onEar(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setEar(this.selectedKey(event) as Ear);
	}

	onPlay(): void {
		this.state().toggleHear();
	}

	onMark(heard: boolean): void {
		this.state().markHeard(heard);
	}

	onReset(): void {
		this.state().resetHear();
	}
}
