/**
 * Controller des Tabs „Generator“.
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
 * Controller des Tabs „Generator“: Frequenz, Wellenform, Lautstärke, Kanal und Trennfrequenzen.
 *
 * @namespace de.itsfullofstars.tonecheck.controller
 */
export default class Generator extends BaseController {
	/** Startet oder stoppt den Ton des Generators. */
	onTogglePlay(): void {
		this.state().toggleGen();
	}

	/**
	 * Frequenzregler bewegt.
	 *
	 * @param event - liveChange-Event; Wert ist die Position 0–1000 auf der logarithmischen Achse
	 */
	onFreqSlider(event: Slider$LiveChangeEvent): void {
		this.state().setSliderPos(Number(event.getParameter("value")));
	}

	/**
	 * Frequenz schrittweise ändern (Oktave, ±10 Hz, ±1 Hz).
	 *
	 * @param kind - Art des Schritts
	 */
	onStep(kind: StepKind): void {
		this.state().step(kind);
	}

	/**
	 * Eingabe im Hz-Feld während des Tippens; gültige Werte gelten sofort.
	 *
	 * @param event - liveChange-Event des Eingabefelds
	 */
	onFreqLiveChange(event: Input$LiveChangeEvent): void {
		this.state().freqInput(event.getParameter("value") ?? "", false);
	}

	/**
	 * Eingabe im Hz-Feld abgeschlossen (Enter oder Fokusverlust); gültige Werte werden normalisiert.
	 *
	 * @param event - change-Event des Eingabefelds
	 */
	onFreqChange(event: InputBase$ChangeEvent): void {
		this.state().freqInput(event.getParameter("value") ?? "", true);
	}

	/**
	 * Bauart der Lautsprecher wählen (2- oder 3-Wege).
	 *
	 * @param event - selectionChange-Event; Schlüssel `2` oder `3`
	 */
	onWays(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setWays(this.selectedKey(event));
	}

	/**
	 * Eingabe einer Trennfrequenz.
	 *
	 * @param event - liveChange-Event des Eingabefelds
	 * @param key - welche Trennfrequenz geändert wird
	 */
	onXo(event: Input$LiveChangeEvent, key: XoKey): void {
		this.state().xoInput(key, event.getParameter("value") ?? "");
	}

	/** Setzt die Trennfrequenzen der aktuellen Bauart auf die Standardwerte. */
	onResetXo(): void {
		this.state().resetCrossover();
	}

	/**
	 * Wellenform wählen.
	 *
	 * @param event - selectionChange-Event; Schlüssel ist die Wellenform
	 */
	onWave(event: SegmentedButton$SelectionChangeEvent): void {
		this.state().setWave(this.selectedKey(event) as Wave);
	}

	/**
	 * Lautstärke ändern.
	 *
	 * @param event - liveChange-Event des Reglers (0–100)
	 */
	onVolume(event: Slider$LiveChangeEvent): void {
		this.state().setVolume(Number(event.getParameter("value")));
	}

	/**
	 * Kanal wählen (links, Mitte, rechts).
	 *
	 * @param event - change-Event des `ChannelPicker`
	 */
	onChannel(event: ChannelPicker$ChangeEvent): void {
		this.state().setChannel(event.getParameter("key") as Channel);
	}

	/**
	 * Sanftes Ein- und Ausblenden ein- oder ausschalten.
	 *
	 * @param event - change-Event des Switch
	 */
	onFade(event: Switch$ChangeEvent): void {
		this.state().setFade(!!event.getParameter("state"));
	}

	/**
	 * Schnellwahl: setzt die Frequenz der gedrückten Schaltfläche.
	 *
	 * @param event - press-Event; die Frequenz kommt aus dem Binding-Kontext
	 */
	onPreset(event: Button$PressEvent): void {
		const freq = this.contextValue<number>(event, "freq");
		if (freq !== undefined) {
			this.state().setPreset(freq);
		}
	}
}
