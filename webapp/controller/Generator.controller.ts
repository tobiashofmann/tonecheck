import BaseController from "./BaseController";
import type { Button$PressEvent } from "sap/m/Button";
import type { InputBase$ChangeEvent } from "sap/m/InputBase";
import type { Input$LiveChangeEvent } from "sap/m/Input";
import type { SegmentedButton$SelectionChangeEvent } from "sap/m/SegmentedButton";
import type { Slider$LiveChangeEvent } from "sap/m/Slider";
import type { Switch$ChangeEvent } from "sap/m/Switch";
import type { ChannelPicker$ChangeEvent } from "../control/ChannelPicker";
import type { Channel, StepKind, Wave } from "../model/AppState";
import type { XoKey } from "../model/CrossoverStore";

/**
 * @namespace tonegen.controller
 */
export default class Generator extends BaseController {
	onTogglePlay(): void {
		this.state().toggleGen();
	}

	onFreqSlider(event: Slider$LiveChangeEvent): void {
		this.state().setSliderPos(Number(event.getParameter("value")));
	}

	onStep(kind: StepKind): void {
		this.state().step(kind);
	}

	onFreqLiveChange(event: Input$LiveChangeEvent): void {
		this.state().freqInput(event.getParameter("value") ?? "", false);
	}

	onFreqChange(event: InputBase$ChangeEvent): void {
		this.state().freqInput(event.getParameter("value") ?? "", true);
	}

	onWays(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setWays(this.selectedKey(event));
	}

	onXo(event: Input$LiveChangeEvent, key: XoKey): void {
		this.state().xoInput(key, event.getParameter("value") ?? "");
	}

	onResetXo(): void {
		this.state().resetCrossover();
	}

	onWave(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setWave(this.selectedKey(event) as Wave);
	}

	onVolume(event: Slider$LiveChangeEvent): void {
		this.state().setVolume(Number(event.getParameter("value")));
	}

	onChannel(event: ChannelPicker$ChangeEvent): void {
		this.state().setChannel(event.getParameter("key") as Channel);
	}

	onFade(event: Switch$ChangeEvent): void {
		this.state().setFade(!!event.getParameter("state"));
	}

	onPreset(event: Button$PressEvent): void {
		const freq = this.contextValue<number>(event, "freq");
		if (freq !== undefined) {
			this.state().setPreset(freq);
		}
	}
}
