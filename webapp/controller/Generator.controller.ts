/**
 * Controller of the “Generator” tab.
 *
 * @packageDocumentation
 */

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
 * Controller of the “Generator” tab: frequency, waveform, volume, channel and crossover frequencies.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class Generator extends BaseController {
	/** Starts or stops the generator tone. */
	onTogglePlay(): void {
		this.state().toggleGen();
	}

	/**
	 * Frequency slider moved.
	 *
	 * @param event - liveChange event; the value is the position 0–1000 on the logarithmic axis
	 */
	onFreqSlider(event: Slider$LiveChangeEvent): void {
		this.state().setSliderPos(Number(event.getParameter("value")));
	}

	/**
	 * Changes the frequency step by step (octave, ±10 Hz, ±1 Hz).
	 *
	 * @param kind - kind of step
	 */
	onStep(kind: StepKind): void {
		this.state().step(kind);
	}

	/**
	 * Input in the Hz field while typing; valid values apply immediately.
	 *
	 * @param event - liveChange event of the input field
	 */
	onFreqLiveChange(event: Input$LiveChangeEvent): void {
		this.state().freqInput(event.getParameter("value") ?? "", false);
	}

	/**
	 * Input in the Hz field finished (Enter or focus loss); valid values are normalized.
	 *
	 * @param event - change event of the input field
	 */
	onFreqChange(event: InputBase$ChangeEvent): void {
		this.state().freqInput(event.getParameter("value") ?? "", true);
	}

	/**
	 * Selects the speaker design (2-way or 3-way).
	 *
	 * @param event - selectionChange event; key `2` or `3`
	 */
	onWays(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setWays(this.selectedKey(event));
	}

	/**
	 * Input of a crossover frequency.
	 *
	 * @param event - liveChange event of the input field
	 * @param key - which crossover frequency changes
	 */
	onXo(event: Input$LiveChangeEvent, key: XoKey): void {
		this.state().xoInput(key, event.getParameter("value") ?? "");
	}

	/** Resets the crossover frequencies of the current design to the defaults. */
	onResetXo(): void {
		this.state().resetCrossover();
	}

	/**
	 * Selects the waveform.
	 *
	 * @param event - selectionChange event; the key is the waveform
	 */
	onWave(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setWave(this.selectedKey(event) as Wave);
	}

	/**
	 * Changes the volume.
	 *
	 * @param event - liveChange event of the slider (0–100)
	 */
	onVolume(event: Slider$LiveChangeEvent): void {
		this.state().setVolume(Number(event.getParameter("value")));
	}

	/**
	 * Selects the channel (left, center, right).
	 *
	 * @param event - change event of the `ChannelPicker`
	 */
	onChannel(event: ChannelPicker$ChangeEvent): void {
		this.state().setChannel(event.getParameter("key") as Channel);
	}

	/**
	 * Switches smooth fade-in and fade-out on or off.
	 *
	 * @param event - change event of the switch
	 */
	onFade(event: Switch$ChangeEvent): void {
		this.state().setFade(!!event.getParameter("state"));
	}

	/**
	 * Quick select: sets the frequency of the pressed button.
	 *
	 * @param event - press event; the frequency comes from the binding context
	 */
	onPreset(event: Button$PressEvent): void {
		const freq = this.contextValue<number>(event, "freq");
		if (freq !== undefined) {
			this.state().setPreset(freq);
		}
	}
}
