// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Central state of the app and derivation of the view model.
 *
 * @packageDocumentation
 */

import { shallowRef, type ShallowRef } from "vue";
import type { Translate } from "../i18n/index";
import AudioEngine from "./AudioEngine";
import type { RecFrame, RecorderErrorCode } from "./AudioEngine";
import Analyzer from "./Analyzer";
import type { AnalysisResult } from "./Analyzer";
import CrossoverStore from "./CrossoverStore";
import type { Crossover, Ways, XoKey } from "./CrossoverStore";
import fmt from "./formatter";

/** Waveform of the generator. */
export type Wave = "sine" | "square" | "sawtooth" | "triangle";
/** Channel of the generator: left, both (center), right. */
export type Channel = "L" | "B" | "R";
/** Ear in the hearing test. */
export type Ear = "L" | "R";
/** Who is currently playing a tone: generator, subwoofer single tone, sweep, hearing test or recording test tone. */
export type ToneSource = "gen" | "sub" | "sweep" | "hear" | "rec";
/** Phase of the recording: ready, waiting for microphone access, recording, result available. */
export type RecState = "idle" | "pending" | "rec" | "done";
/** Frequency step: one octave, 10 Hz or 1 Hz down or up. */
export type StepKind = "-oct" | "+oct" | "-10" | "+10" | "-1" | "+1";
/** Value state of status displays; matches the designs of the UI5 Web Components. */
type ValueState = "None" | "Information" | "Positive" | "Critical" | "Negative";
/** Design of a `ui5-tag`. */
type TagDesign = "Neutral" | "Information" | "Positive" | "Critical" | "Negative";

/** Raw state of the app; everything displayed is derived from it in {@link AppState.update}. */
interface State {
	/** Phone layout (width below 600 px) */
	phone: boolean;
	/** Version from package.json */
	version: string;
	/** Selected tab: `gen`, `sub`, `hear` or `rec` */
	tab: string;

	/** Generator: frequency in Hz */
	freq: number;
	/** Generator: text in the Hz field while it differs from the formatted value */
	draft: string | null;
	/** Generator: waveform */
	wave: Wave;
	/** Volume 0–100 */
	vol: number;
	/** Generator: channel */
	chan: Channel;
	/** Smooth fade-in and fade-out */
	fade: boolean;
	/** Speaker design */
	ways: Ways;
	/** Valid crossover frequencies */
	xo: Crossover;
	/** Entered crossover frequencies, including invalid ones */
	xoDraft: Partial<Record<XoKey, string>>;

	/** Source of the running tone, `null` = silence */
	playing: ToneSource | null;
	/** Frequency of the running single tone in the subwoofer test */
	subFreq: number | null;
	/** Sweep progress in percent */
	sweepPct: number;
	/** Current frequency of the sweep */
	sweepHz: number | null;

	/** Hearing test: selected ear */
	ear: Ear;
	/** Hearing test: index of the current test frequency in `HEAR` */
	hearIdx: number;
	/** Hearing test: ratings, key e.g. `L-1000`, value = heard */
	results: Record<string, boolean>;

	/** Recording: phase */
	recState: RecState;
	/** Recording: duration in seconds, 0 = unlimited */
	recDur: number;
	/** Recording: play the generator tone along */
	recTone: boolean;
	/** Recording: i18n key of the last error message */
	recErr: string | null;
	/** Recording: elapsed time in seconds */
	recElapsed: number;
	/** Recording: live level in dBFS */
	liveDb: number;
	/** Recording: SVG path of the live oscilloscope */
	livePath: string;
	/** Result of the last recording */
	result: AnalysisResult | null;
}

/** Test frequencies of the hearing test in Hz, ascending. */
const HEAR = [250, 500, 1000, 2000, 4000, 8000, 10000, 12000, 15000, 16000, 17000, 19000];
/**
 * Typical upper hearing limit per age group (ascending by frequency).
 * Guide values as used by common hearing tests (presbycusis: loss starts at the highest
 * frequencies); not a clinical standard. Each limit is a test frequency in `HEAR`.
 */
const AGE_SCALE: [string, number][] = [
	["ageOver60", 8000], ["age50", 10000], ["age40", 12000], ["age30", 15000],
	["age25", 16000], ["age20", 17000], ["ageUnder20", 19000]
];
/** Single tones of the subwoofer test in Hz (third-octave centers). */
const SUB = [20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160];
/** Quick-select frequencies in Hz. */
const PRESETS = [50, 100, 440, 1000, 10000, 15000];
/** Sweep: from, to (Hz) and duration (s). */
const SWEEP = { from: 20, to: 200, seconds: 30 };
/** Stereo position per channel. */
const PAN: Record<Channel, number> = { L: -1, B: 0, R: 1 };
/** Fine legend: i18n key, lower and upper limit in Hz. */
const LEGEND: [string, number, number][] = [
	["legendSubBass", 20, 60], ["legendBass", 60, 250], ["legendLowMid", 250, 500], ["legendMid", 500, 2000],
	["legendHighMid", 2000, 4000], ["legendPresence", 4000, 6000], ["legendBrilliance", 6000, 20000]
];
/** Labels of the frequency axis (desktop and tablet). */
const FREQ_TICKS: [number, string][] = [[20, "20"], [50, "50"], [100, "100"], [200, "200"], [500, "500"], [1000, "1k"],
	[2000, "2k"], [5000, "5k"], [10000, "10k"], [20000, "20k"]];
/** Labels of the frequency axis on phones. */
const FREQ_TICKS_SHORT: [number, string][] = [[20, "20"], [100, "100"], [1000, "1k"], [10000, "10k"], [20000, "20k"]];
/** Labels of the level meter in dBFS. */
const METER_TICKS = [-60, -48, -36, -24, -12, -6, 0];

/**
 * Axis ticks with their position on the logarithmic frequency axis.
 *
 * @param list - pairs of frequency in Hz and label
 * @returns ticks for `tc-axis-ticks`
 */
const ticks = (list: [number, string][]) => list.map(([v, label]) => ({ label, pos: fmt.logPos(v) }));

/**
 * Central state of the app. Holds the raw state, controls the {@link model/AudioEngine!AudioEngine | AudioEngine}
 * and publishes all derived values in {@link AppState.view}, which the Vue views render.
 *
 * Data flows one way: event handlers of the views call methods of this class;
 * every change ends with {@link AppState.update}.
 */
export default class AppState {
	/** Tone generation and recording. */
	readonly engine: AudioEngine;
	/** Raw state. */
	private readonly s: State;
	/** View model; the views only read it, {@link AppState.update} writes it. */
	readonly view: ShallowRef<AppView>;
	/** UI texts, once loaded. */
	private _translate: Translate | null = null;
	/** Timer for the sweep progress. */
	private _sweepTimer: ReturnType<typeof setInterval> | null = null;

	/**
	 * Creates the state with the stored crossover frequencies and builds the view model.
	 *
	 * @param workletUrl - URL of the compiled recorder worklet
	 * @param version - version from package.json
	 */
	constructor(workletUrl: string, version: string) {
		this.engine = new AudioEngine(workletUrl);
		const saved = CrossoverStore.load();
		this.s = {
			phone: false,
			version: version,
			tab: "gen",
			// Generator
			freq: 440, draft: null, wave: "sine", vol: 30, chan: "B", fade: true,
			ways: saved.ways, xo: saved.xo, xoDraft: {},
			// running tone: null | "gen" | "sub" | "sweep" | "hear" | "rec"
			playing: null, subFreq: null, sweepPct: 0, sweepHz: null,
			// Hearing test
			ear: "L", hearIdx: 0, results: {},
			// Recording: "idle" | "pending" | "rec" | "done"
			recState: "idle", recDur: 5, recTone: true, recErr: null,
			recElapsed: 0, liveDb: -100, livePath: "", result: null
		};
		this.view = shallowRef(this._derive());
	}

	/**
	 * Takes over the UI texts, sets note names and cent unit and updates the view.
	 *
	 * @param translate - translation function of the loaded language
	 */
	setTexts(translate: Translate): void {
		this._translate = translate;
		fmt.configure({ noteNames: this.t("noteNames").split(","), cent: this.t("centUnit") });
		this.update();
	}

	/**
	 * Text of the current language.
	 *
	 * @param key - i18n key
	 * @param args - values for the placeholders `{0}`, `{1}` …
	 * @returns text, or the key while the texts are not loaded
	 */
	t(key: string, args?: unknown[]): string {
		return this._translate ? this._translate(key, args) : key;
	}

	/**
	 * Switches the phone layout (shorter axes and tab texts, one column).
	 *
	 * @param phone - `true` for a width below 600 px
	 */
	setPhone(phone: boolean): void {
		if (this.s.phone !== phone) {
			this.s.phone = phone;
			this.update();
		}
	}

	/** Releases timer and audio resources. */
	destroy(): void {
		this._clearSweep();
		this.engine.destroy();
	}

	/* ---------- Playback in general ---------- */

	/**
	 * Stereo position for a tone source: hearing test by ear, generator and recording by channel, otherwise center.
	 *
	 * @param src - tone source
	 * @returns −1 left, 0 center, 1 right
	 */
	private _pan(src: ToneSource): number {
		if (src === "hear") {
			return this.s.ear === "L" ? -1 : 1;
		}
		if (src === "gen" || src === "rec") {
			return PAN[this.s.chan];
		}
		return 0;
	}

	/**
	 * Starts a tone with the current volume and fade setting.
	 *
	 * @param src - tone source (determines the stereo position)
	 * @param frequency - frequency in Hz
	 * @param type - waveform
	 */
	private _startTone(src: ToneSource, frequency: number, type: Wave): void {
		this._clearSweep();
		this.engine.fade = this.s.fade;
		this.engine.play({ frequency, type, gain: AudioEngine.gainFor(type, this.s.vol), pan: this._pan(src) });
		this.s.playing = src;
	}

	/** Stops the progress timer of the sweep. */
	private _clearSweep(): void {
		if (this._sweepTimer) {
			clearInterval(this._sweepTimer);
			this._sweepTimer = null;
		}
	}

	/** Stops the running tone (including the sweep) and updates the view. */
	stopTone(): void {
		this._clearSweep();
		this.engine.fade = this.s.fade;
		this.engine.stop();
		Object.assign(this.s, { playing: null, subFreq: null, sweepPct: 0, sweepHz: null });
		this.update();
	}

	/** “Stop all” and tab change: ends any playback and recording. */
	stopAll(): void {
		this._cancelRecording();
		this.stopTone();
	}

	/**
	 * Switches the tab and stops everything.
	 *
	 * @param key - tab: `gen`, `sub`, `hear` or `rec`
	 */
	selectTab(key: string): void {
		if (key === this.s.tab) {
			return;
		}
		this.stopAll();
		this.s.tab = key;
		this.update();
	}

	/* ---------- Generator ---------- */

	/**
	 * Sets the generator frequency (limited and rounded); a running tone glides along.
	 *
	 * @param f - frequency in Hz
	 * @param keepDraft - keep the text in the Hz field (while typing)
	 */
	setFreq(f: number, keepDraft?: boolean): void {
		const s = this.s;
		s.freq = fmt.clampFreq(f);
		if (!keepDraft) {
			s.draft = null;
		}
		if (s.playing === "gen") {
			this.engine.setFrequency(s.freq);
		}
		this.update();
	}

	/** Starts or stops the generator tone. */
	toggleGen(): void {
		if (this.s.playing === "gen") {
			this.stopTone();
			return;
		}
		this._startTone("gen", this.s.freq, this.s.wave);
		this.update();
	}

	/**
	 * Frequency from the slider position.
	 *
	 * @param pos - position 0–1000 on the logarithmic axis
	 */
	setSliderPos(pos: number): void {
		this.setFreq(fmt.logFreq(pos / 1000));
	}

	/**
	 * Changes the frequency step by step.
	 *
	 * @param kind - kind of step
	 */
	step(kind: StepKind): void {
		const f = this.s.freq;
		const next = ({ "-oct": f / 2, "+oct": f * 2, "-10": f - 10, "+10": f + 10, "-1": f - 1, "+1": f + 1 } as Record<string, number>)[kind];
		if (next !== undefined) {
			this.setFreq(next);
		}
	}

	/**
	 * Input in the Hz field. Valid values (20–20,000) apply immediately; invalid ones stay as a draft with error state.
	 *
	 * @param value - entered text
	 * @param commit - `true` on Enter or focus loss: show the valid value normalized
	 */
	freqInput(value: string, commit: boolean): void {
		const x = fmt.parseDecimal(value);
		if (x >= fmt.MIN_HZ && x <= fmt.MAX_HZ) {
			this.s.draft = commit ? null : value;
			this.setFreq(x, !commit);
		} else {
			this.s.draft = value;
			this.update();
		}
	}

	/**
	 * Sets a quick-select frequency.
	 *
	 * @param f - frequency in Hz
	 */
	setPreset(f: number): void {
		this.setFreq(f);
	}

	/**
	 * Sets the waveform; a running tone switches immediately and keeps the perceived loudness.
	 *
	 * @param wave - waveform
	 */
	setWave(wave: Wave): void {
		this.s.wave = wave;
		if (this.s.playing === "gen") {
			this.engine.setType(wave, AudioEngine.gainFor(wave, this.s.vol));
		}
		this.update();
	}

	/**
	 * Sets the volume; a running tone follows immediately.
	 *
	 * @param vol - volume 0–100
	 */
	setVolume(vol: number): void {
		const s = this.s;
		s.vol = vol;
		if (s.playing) {
			const type = s.playing === "gen" || s.playing === "rec" ? s.wave : "sine";
			this.engine.setGain(AudioEngine.gainFor(type, vol));
		}
		this.update();
	}

	/**
	 * Sets the channel; a running generator or recording test tone switches immediately.
	 *
	 * @param chan - channel
	 */
	setChannel(chan: Channel): void {
		this.s.chan = chan;
		if (this.s.playing === "gen" || this.s.playing === "rec") {
			this.engine.setPan(PAN[chan]);
		}
		this.update();
	}

	/**
	 * Switches smooth fade-in and fade-out on or off.
	 *
	 * @param on - `true` = 150 ms ramp, `false` = 10 ms
	 */
	setFade(on: boolean): void {
		this.s.fade = on;
		this.engine.fade = on;
		this.update();
	}

	/* ---------- Crossover frequencies ---------- */

	/**
	 * Switches the design and stores it.
	 *
	 * @param key - `2` or `3`; anything else counts as 3-way
	 */
	setWays(key: string): void {
		const ways: Ways = Number(key) === 2 ? 2 : 3;
		const xo = CrossoverStore.switchWays(ways, this.s.xo);
		CrossoverStore.save(ways, xo);
		Object.assign(this.s, { ways, xo, xoDraft: {} });
		this.update();
	}

	/**
	 * Input of a crossover frequency. Only valid values are applied and stored; invalid ones stay as a draft
	 * with error state. A valid value can make a previously invalid draft valid.
	 *
	 * @param key - crossover frequency
	 * @param value - entered text
	 */
	xoInput(key: XoKey, value: string): void {
		const s = this.s;
		const drafts = Object.assign({}, s.xoDraft, { [key]: value });
		let xo = Object.assign({}, s.xo);
		let changed = true;
		// A valid value can make another, previously invalid draft valid.
		while (changed) {
			changed = false;
			CrossoverStore.keys(s.ways).forEach((k) => {
				if (drafts[k] == null) {
					return;
				}
				const n = fmt.parseInteger(drafts[k]);
				const [lo, hi] = CrossoverStore.bounds(k, s.ways, xo);
				if (n >= lo && n <= hi && n !== xo[k]) {
					xo = Object.assign({}, xo, { [k]: n });
					changed = true;
				}
			});
		}
		if (CrossoverStore.isValid(s.ways, xo)) {
			CrossoverStore.save(s.ways, xo);
			s.xo = xo;
		}
		s.xoDraft = drafts;
		this.update();
	}

	/** Resets the crossover frequencies of the current design to the defaults and stores them. */
	resetCrossover(): void {
		const xo = CrossoverStore.defaults(this.s.ways);
		CrossoverStore.save(this.s.ways, xo);
		Object.assign(this.s, { xo, xoDraft: {} });
		this.update();
	}

	/* ---------- Subwoofer test ---------- */

	/**
	 * Starts a single tone in the subwoofer test, or stops it if it is already playing.
	 *
	 * @param f - frequency in Hz
	 */
	toggleSubTile(f: number): void {
		const s = this.s;
		if (s.playing === "sub" && s.subFreq === f) {
			this.stopTone();
			return;
		}
		this._startTone("sub", f, "sine");
		s.subFreq = f;
		this.update();
	}

	/** Starts or stops the 20–200 Hz sweep (30 s); the progress is updated every 200 ms. */
	toggleSweep(): void {
		const s = this.s;
		if (s.playing === "sweep") {
			this.stopTone();
			return;
		}
		this._clearSweep();
		this.engine.fade = s.fade;
		this.engine.sweep(SWEEP.from, SWEEP.to, SWEEP.seconds, AudioEngine.gainFor("sine", s.vol));
		Object.assign(s, { playing: "sweep", subFreq: null, sweepPct: 0, sweepHz: SWEEP.from });
		const t0 = Date.now();
		this._sweepTimer = setInterval(() => {
			const p = Math.min(1, (Date.now() - t0) / (SWEEP.seconds * 1000));
			s.sweepPct = p * 100;
			s.sweepHz = SWEEP.from * Math.pow(SWEEP.to / SWEEP.from, p);
			if (p >= 1) {
				this.stopTone();
			} else {
				this.update();
			}
		}, 200);
		this.update();
	}

	/* ---------- Hearing test ---------- */

	/**
	 * Selects the ear in the hearing test; the test restarts for this ear, existing results are kept.
	 *
	 * @param ear - ear
	 */
	setEar(ear: Ear): void {
		this.stopTone();
		Object.assign(this.s, { ear, hearIdx: 0 });
		this.update();
	}

	/** Plays or stops the current test frequency of the hearing test. */
	toggleHear(): void {
		const s = this.s;
		if (s.hearIdx >= HEAR.length) {
			return;
		}
		if (s.playing === "hear") {
			this.stopTone();
			return;
		}
		this._startTone("hear", HEAR[s.hearIdx], "sine");
		this.update();
	}

	/**
	 * Rates the current test frequency and moves to the next one.
	 *
	 * @param heard - `true` = heard
	 */
	markHeard(heard: boolean): void {
		const s = this.s;
		if (s.hearIdx >= HEAR.length) {
			return;
		}
		this.stopTone();
		s.results = Object.assign({}, s.results, { [s.ear + "-" + HEAR[s.hearIdx]]: heard });
		s.hearIdx++;
		this.update();
	}

	/** Resets the hearing test (both ears, left ear selected). */
	resetHear(): void {
		this.stopTone();
		Object.assign(this.s, { results: {}, hearIdx: 0, ear: "L" });
		this.update();
	}

	/* ---------- Recording ---------- */

	/**
	 * Sets the recording duration; no effect while recording.
	 *
	 * @param key - seconds as text, `0` = unlimited
	 */
	setRecDuration(key: string): void {
		if (this.s.recState !== "rec" && this.s.recState !== "pending") {
			this.s.recDur = Number(key);
			this.update();
		}
	}

	/**
	 * Switches the test tone during recording on or off.
	 *
	 * @param on - `true` = play the generator tone along
	 */
	setRecTone(on: boolean): void {
		this.s.recTone = on;
		this.update();
	}

	/** Starts the recording or ends a running one; no effect while waiting for microphone access. */
	toggleRec(): void {
		const st = this.s.recState;
		if (st === "rec") {
			this._finishRec();
		} else if (st !== "pending") {
			void this._startRec();
		}
	}

	/**
	 * Starts the recording: microphone access, then optionally the test tone.
	 * Errors end up as a message in the view.
	 *
	 * @returns promise that resolves after the start (or an error)
	 */
	private async _startRec(): Promise<void> {
		const s = this.s;
		this.stopTone();
		s.recState = "pending";
		s.recErr = null;
		this.update();
		let started: boolean;
		try {
			started = await this.engine.startRecording((frame) => this._onRecFrame(frame));
		} catch (e) {
			s.recState = s.result ? "done" : "idle";
			const code: RecorderErrorCode | undefined = e instanceof AudioEngine.RecorderError ? e.code : undefined;
			s.recErr = code === "denied" ? "recErrDenied" : "recErrUnsupported";
			this.update();
			return;
		}
		// recState may have changed during the await (cancelled)
		if (!started || (s.recState as RecState) !== "pending") {
			return; // cancelled in the meantime
		}
		if (s.recTone) {
			this._startTone("rec", s.freq, s.wave);
		}
		Object.assign(s, { recState: "rec", result: null, recElapsed: 0, liveDb: -100, livePath: "" });
		this.update();
	}

	/**
	 * Live measurement of the recording: updates level and oscilloscope, ends after the duration has elapsed.
	 *
	 * @param frame - measurement from the {@link model/AudioEngine!AudioEngine | AudioEngine}
	 */
	private _onRecFrame(frame: RecFrame): void {
		const s = this.s;
		s.liveDb = frame.db;
		s.livePath = Analyzer.linePath(frame.samples);
		s.recElapsed = frame.elapsed;
		if (s.recDur > 0 && frame.elapsed >= s.recDur) {
			this._finishRec();
		} else {
			this.update();
		}
	}

	/** Ends the recording, stops the test tone and analyzes the samples. */
	private _finishRec(): void {
		const s = this.s;
		const data = this.engine.stopRecording();
		if (s.playing === "rec") {
			this.engine.fade = s.fade;
			this.engine.stop();
			s.playing = null;
		}
		const result = data ? Analyzer.analyze(data.samples, data.sampleRate) : null;
		if (result) {
			Object.assign(s, { recState: "done", result, livePath: "" });
		} else {
			Object.assign(s, { recState: "idle", result: null, livePath: "", recErr: "recErrShort" });
		}
		this.update();
	}

	/** Cancels a recording without analysis; a previous result stays visible. */
	private _cancelRecording(): void {
		const s = this.s;
		this.engine.cancelRecording();
		if (s.recState === "rec" || s.recState === "pending") {
			s.recState = s.result ? "done" : "idle";
			s.livePath = "";
		}
	}

	/** Copies the detected frequency to the generator and switches to it. */
	useRecordedFreq(): void {
		const r = this.s.result;
		if (this.s.recState === "done" && r && r.found) {
			this.selectTab("gen");
			this.setFreq(r.freq);
		}
	}

	/* ---------- Model derivation ---------- */

	/** Derives all displayed values from the raw state and publishes them in {@link AppState.view}. */
	update(): void {
		this.view.value = this._derive();
	}

	/**
	 * Builds the view model from the raw state.
	 *
	 * @returns all displayed values
	 */
	private _derive() {
		const s = this.s;
		const t = this.t.bind(this);
		const f = s.freq;
		const three = s.ways === 3;
		const xo = s.xo;
		const recOn = s.recState === "rec";
		const recBusy = recOn || s.recState === "pending";
		const hearDone = s.hearIdx >= HEAR.length;
		const hearF = HEAR[s.hearIdx];

		// Status in the header
		let status: { text: string; state: TagDesign } = { text: t("statusReady"), state: "Neutral" };
		if (recBusy) {
			status = { text: t("statusRecording"), state: "Information" };
		} else if (s.playing === "gen") {
			status = { text: t("statusPlaying", [fmt.hz(f)]), state: "Positive" };
		} else if (s.playing === "sub") {
			status = { text: t("statusPlaying", [fmt.hz(s.subFreq ?? 0)]), state: "Positive" };
		} else if (s.playing === "sweep") {
			status = { text: t("statusSweep"), state: "Positive" };
		} else if (s.playing === "hear") {
			status = { text: t("statusHear", [fmt.hz(hearF)]), state: "Positive" };
		}

		return {
			phone: s.phone,
			version: s.version,
			tab: s.tab,
			busy: !!s.playing || recBusy,
			status,
			scale: {
				freqTicks: ticks(s.phone ? FREQ_TICKS_SHORT : FREQ_TICKS),
				legend: LEGEND.map(([key, lo, hi]) => ({
					label: t(key),
					title: t("legendTooltip", [t(key), fmt.hz(lo), fmt.hz(hi)]),
					from: fmt.logPos(lo),
					to: fmt.logPos(hi)
				})),
				meterTicks: METER_TICKS.map((v) => ({ label: fmt.num(v), pos: (v + 60) / 60 }))
			},
			gen: this._genData(t, three, xo),
			xo: this._xoData(t, three, xo),
			sub: {
				tiles: SUB.map((v) => ({ label: fmt.num(v), freq: v, pressed: s.playing === "sub" && s.subFreq === v })),
				sweepOn: s.playing === "sweep",
				sweepText: t(s.playing === "sweep" ? "sweepStop" : "sweepStart"),
				sweepType: s.playing === "sweep" ? "Negative" : "Emphasized",
				sweepPct: s.sweepPct,
				sweepHz: s.sweepHz == null ? "–" : fmt.num(Math.round(s.sweepHz)) + " Hz"
			},
			hear: this._hearData(t, hearDone, hearF),
			rec: this._recData(t, recOn, recBusy)
		};
	}

	/**
	 * Model data of the generator.
	 *
	 * @param t - translation function ({@link AppState.t})
	 * @param three - 3-way design
	 * @param xo - crossover frequencies
	 * @returns data of `view.gen`
	 */
	private _genData(t: Translate, three: boolean, xo: Crossover) {
		const s = this.s;
		const f = s.freq;
		const parts = fmt.hzParts(f);
		const note = fmt.note(f);
		const on = s.playing === "gen";
		const segs: [string, number, number][] = three
			? [["driverSub", 20, xo.sub], ["driverBass", xo.sub, xo.mid], ["driverMid", xo.mid, xo.high], ["driverHigh", xo.high, 20000]]
			: [["driverSub", 20, xo.sub], ["driverBassMid", xo.sub, xo.high], ["driverHigh", xo.high, 20000]];
		const input = s.draft != null ? s.draft : fmt.num(f, { maximumFractionDigits: 1, useGrouping: false });
		const inputOk = s.draft == null || (fmt.parseDecimal(s.draft) >= fmt.MIN_HZ && fmt.parseDecimal(s.draft) <= fmt.MAX_HZ);
		return {
			freq: f,
			display: parts.value,
			unit: parts.unit,
			info: t("genInfo", [note.name, note.cents, fmt.wavelength(f)]),
			playing: on,
			playText: t(on ? "stop" : "playTone"),
			playType: on ? "Negative" : "Emphasized",
			sliderPos: Math.round(fmt.logPos(f) * 1000),
			input,
			inputState: inputOk ? "None" : "Negative",
			drivers: segs.map(([key, lo, hi]) => ({
				label: t(key),
				title: t(key + "Tooltip") + " (" + fmt.hz(lo) + " – " + fmt.hz(hi) + ")",
				weight: Math.log(hi / lo),
				active: f >= lo && (f < hi || hi === 20000)
			})),
			xoSummary: CrossoverStore.keys(s.ways).map((k) => fmt.hz(xo[k])).join(" · "),
			legendText: three
				? t("genBandsText3", [fmt.hz(xo.sub), fmt.hz(xo.mid), fmt.hz(xo.high)])
				: t("genBandsText2", [fmt.hz(xo.sub), fmt.hz(xo.high)]),
			wave: s.wave,
			vol: s.vol,
			volText: s.vol + " %",
			chan: s.chan,
			channels: [
				{ key: "L", label: t("chanLeft"), aria: t("chanLeftAria") },
				{ key: "B", label: t("chanCenter"), aria: t("chanCenterAria") },
				{ key: "R", label: t("chanRight"), aria: t("chanRightAria") }
			],
			fade: s.fade,
			presets: PRESETS.map((p) => ({ label: fmt.hz(p), freq: p, type: f === p ? "Emphasized" : "Default" }))
		};
	}

	/**
	 * Model data of the crossover input.
	 *
	 * @param t - translation function ({@link AppState.t})
	 * @param three - 3-way design
	 * @param xo - crossover frequencies
	 * @returns data of `view.xo`
	 */
	private _xoData(t: Translate, three: boolean, xo: Crossover) {
		const s = this.s;
		const field = (key: XoKey, label: string) => {
			const d = s.xoDraft[key];
			const [lo, hi] = CrossoverStore.bounds(key, s.ways, xo);
			const n = d != null ? fmt.parseInteger(d) : xo[key];
			const bad = d != null && !(n >= lo && n <= hi);
			return {
				label,
				value: d != null ? String(d) : String(xo[key]),
				state: bad ? "Negative" : "None",
				message: t("xoRange", [fmt.num(lo), fmt.num(hi)])
			};
		};
		const cols = s.phone ? 1 : three ? 3 : 2;
		return {
			ways: String(s.ways),
			three,
			columns: "repeat(" + cols + ", minmax(0, 1fr))",
			sub: field("sub", t("xoSub")),
			mid: field("mid", t("xoMid")),
			high: field("high", t(three ? "xoHigh3" : "xoHigh2")),
			hint: t(three ? "xoHint3" : "xoHint2")
		};
	}

	/**
	 * Model data of the hearing test.
	 *
	 * @param t - translation function ({@link AppState.t})
	 * @param done - all test frequencies of the ear rated
	 * @param hearF - current test frequency in Hz
	 * @returns data of `view.hear`
	 */
	private _hearData(t: Translate, done: boolean, hearF: number) {
		const s = this.s;
		const on = s.playing === "hear";
		const tag = (r: boolean | undefined): { text: string; state: TagDesign } => r === true
			? { text: t("heard"), state: "Positive" }
			: r === false ? { text: t("notHeard"), state: "Negative" } : { text: t("open"), state: "Neutral" };
		const best = (ear: Ear) => {
			const h = HEAR.filter((v) => s.results[ear + "-" + v] === true);
			return h.length ? fmt.hz(Math.max(...h)) : "–";
		};
		return {
			ear: s.ear,
			subtitle: done ? t("hearDone") : t("hearStep", [s.hearIdx + 1, HEAR.length]),
			freqText: done ? t("hearFinished") : fmt.hz(hearF),
			hint: t(done ? "hearHintDone" : "hearHint"),
			done,
			playing: on,
			playText: t(on ? "stop" : "playTone"),
			playType: on ? "Default" : "Emphasized",
			steps: HEAR.map((v, i) => {
				const r = s.results[s.ear + "-" + v];
				return { state: r === true ? "yes" : r === false ? "no" : i === s.hearIdx ? "current" : "open" };
			}),
			progressText: t("hearProgress", [
				HEAR.filter((v) => s.results[s.ear + "-" + v] === true).length,
				HEAR.filter((v) => s.results[s.ear + "-" + v] === false).length,
				HEAR.length
			]),
			rows: HEAR.map((v, i) => ({
				label: fmt.hz(v),
				left: tag(s.results["L-" + v]),
				right: tag(s.results["R-" + v]),
				current: !done && i === s.hearIdx
			})),
			summary: t("hearSummary", [best("L"), best("R")]),
			age: this._ageData(t)
		};
	}

	/**
	 * Comparison with age groups once an ear has been tested completely.
	 *
	 * @param t - translation function ({@link AppState.t})
	 * @returns data of `view.hear.age`
	 */
	private _ageData(t: Translate) {
		const s = this.s;
		const complete = (ear: Ear) => HEAR.every((v) => s.results[ear + "-" + v] !== undefined);
		const highest = (ear: Ear): number | null => {
			const h = HEAR.filter((v) => s.results[ear + "-" + v] === true);
			return h.length ? Math.max(...h) : null;
		};
		// Index of the reached age group: highest group whose limit was heard
		const groupOf = (f: number | null) => {
			let idx = -1;
			AGE_SCALE.forEach(([, limit], i) => {
				if (f != null && f >= limit) {
					idx = i;
				}
			});
			return idx;
		};
		const earNames: [Ear, string][] = [["L", t("ageEarLeft")], ["R", t("ageEarRight")]];
		const ears = earNames.map(([ear, name]) => {
			const done = complete(ear);
			const f = highest(ear);
			const idx = done ? groupOf(f) : -1;
			let text: string;
			if (!done) {
				text = t("ageResultOpen", [name]);
			} else if (f == null) {
				text = t("ageResultNone", [name]);
			} else if (idx < 0) {
				text = t("ageResultBelow", [name, fmt.hz(f)]);
			} else {
				text = t("ageResult", [name, fmt.hz(f), t(AGE_SCALE[idx][0])]);
			}
			return { ear, done, idx, text };
		});
		const [l, r] = ears;
		return {
			visible: l.done || r.done,
			items: AGE_SCALE.map(([key, limit], i) => {
				const marks: string[] = [];
				if (l.idx === i) {
					marks.push(t("ageMarkLeft"));
				}
				if (r.idx === i) {
					marks.push(t("ageMarkRight"));
				}
				const mark = marks.length === 2 ? t("ageMarkBoth") : marks.join("");
				return {
					label: t(key),
					freq: fmt.hz(limit),
					mark,
					active: marks.length > 0,
					aria: t("ageItemAria", [t(key), fmt.hz(limit)]) + (marks.length ? ", " + t("ageReachedAria", [mark]) : "")
				};
			}),
			summary: ears.map((e) => e.text).join("\n")
		};
	}

	/**
	 * Model data of the recording.
	 *
	 * @param t - translation function ({@link AppState.t})
	 * @param recOn - recording is running
	 * @param recBusy - recording is running or waiting for microphone access
	 * @returns data of `view.rec`
	 */
	private _recData(t: Translate, recOn: boolean, recBusy: boolean) {
		const s = this.s;
		// Result fields are only read when done (or found) is true.
		const res = (s.result ?? {}) as AnalysisResult;
		const done = s.recState === "done" && !!s.result;
		const found = done && res.found;
		const meterDb = recOn ? s.liveDb : done ? res.rms : -100;
		const waveNames: Record<Wave, string> = { sine: t("waveSine"), square: t("waveSquare"), sawtooth: t("waveSawtooth"), triangle: t("waveTriangle") };
		const axisEnd = recOn ? (s.recDur || Math.max(1, Math.ceil(s.recElapsed))) : done ? res.duration : s.recDur;
		const note = found ? fmt.note(res.freq) : null;
		const dev = found ? res.freq - s.freq : 0;

		let tag: { text: string; state: TagDesign } = { text: t("recTagNone"), state: "Neutral" };
		if (done) {
			if (res.peak > -1) {
				tag = { text: t("recTagClipped"), state: "Negative" };
			} else if (!res.found) {
				tag = { text: t("recTagNoTone"), state: "Critical" };
			} else if (res.rms < -50) {
				tag = { text: t("recTagQuiet"), state: "Critical" };
			} else {
				tag = { text: t("recTagOk"), state: "Positive" };
			}
		}

		let buttonText = t("recStart");
		if (recOn) {
			buttonText = t("recStop");
		} else if (done) {
			buttonText = t("recAgain");
		}

		let timeText = "";
		if (recOn) {
			timeText = s.recDur
				? t("recTimeOf", [fmt.seconds(s.recElapsed), fmt.seconds(s.recDur)])
				: t("recTimeUnlimited", [fmt.seconds(s.recElapsed)]);
		} else if (done) {
			timeText = fmt.seconds(res.duration);
		}

		let resFreq = "–";
		let resUnit = "";
		if (found) {
			const p = res.freq >= 1000
				? { value: fmt.num(res.freq / 1000, { maximumFractionDigits: 3 }), unit: "kHz" }
				: { value: fmt.num(res.freq, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), unit: "Hz" };
			resFreq = p.value;
			resUnit = p.unit;
		}

		let levelState: ValueState = "Positive";
		if (meterDb > -3) {
			levelState = "Negative";
		} else if (meterDb > -12) {
			levelState = "Critical";
		}

		let levelText = "–";
		if (recOn) {
			levelText = fmt.db(s.liveDb);
		} else if (done) {
			levelText = t("recRms", [fmt.db(res.rms)]);
		}

		return {
			busy: recBusy,
			recording: recOn,
			subtitle: t(recOn ? "recSubtitleRunning" : done ? "recSubtitleDone" : "recSubtitleIdle"),
			dur: String(s.recDur),
			durHint: s.recDur ? t("recDurHint", [fmt.seconds(s.recDur)]) : t("recDurHintUnlimited"),
			tone: s.recTone,
			toneHint: t("recToneHint", [fmt.hz(s.freq), waveNames[s.wave], s.vol]),
			buttonText,
			buttonType: recOn ? "Negative" : "Emphasized",
			buttonEnabled: s.recState !== "pending",
			levelText,
			levelPct: Math.min(100, Math.max(0, (meterDb + 60) / 60 * 100)),
			levelState,
			levelValue: fmt.db(meterDb),
			waveTitle: t(recOn ? "recWaveLive" : "recWaveDone"),
			timeText,
			hasWave: recOn ? !!s.livePath : done,
			wavePath: recOn ? s.livePath : done ? res.envPath : "",
			waveVariant: recOn ? "line" : "envelope",
			axisMid: axisEnd ? fmt.seconds(axisEnd / 2) : "",
			axisEnd: axisEnd ? fmt.seconds(axisEnd) : "–",
			hasResult: done,
			specPath: done ? res.specPath : "",
			peakX: found ? res.peakX : -1,
			analysisSub: t(done ? "analysisSubDone" : "analysisSubIdle"),
			resFreq,
			resUnit,
			resNote: note ? t("resNote", [note.name, note.cents]) : t("resNoteEmpty"),
			resRms: done ? fmt.db(res.rms) : "–",
			resPeak: done ? fmt.db(res.peak) : "–",
			resDur: done ? fmt.seconds(res.duration) : "–",
			resDevLabel: t("resDevLabel", [fmt.hz(s.freq)]),
			resDev: found ? fmt.signed(dev, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " Hz" : "–",
			tag,
			canUse: !!found,
			error: s.recErr ? t(s.recErr) : "",
			hasError: !!s.recErr
		};
	}
}

/** All displayed values, derived from the raw state. */
export type AppView = ReturnType<AppState["_derive"]>;
