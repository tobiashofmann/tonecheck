import JSONModel from "sap/ui/model/json/JSONModel";
import BindingMode from "sap/ui/model/BindingMode";
import type ResourceBundle from "sap/base/i18n/ResourceBundle";
import AudioEngine from "./AudioEngine";
import type { RecFrame, RecorderErrorCode } from "./AudioEngine";
import Analyzer from "./Analyzer";
import type { AnalysisResult } from "./Analyzer";
import CrossoverStore from "./CrossoverStore";
import type { Crossover, Ways, XoKey } from "./CrossoverStore";
import fmt from "./formatter";

export type Wave = "sine" | "square" | "sawtooth" | "triangle";
export type Channel = "L" | "B" | "R";
export type Ear = "L" | "R";
export type ToneSource = "gen" | "sub" | "sweep" | "hear" | "rec";
export type RecState = "idle" | "pending" | "rec" | "done";
export type StepKind = "-oct" | "+oct" | "-10" | "+10" | "-1" | "+1";
type ValueState = "None" | "Information" | "Success" | "Warning" | "Error";
type Translate = (key: string, args?: unknown[]) => string;

/** Rohzustand der App; alles Angezeigte wird daraus in update() abgeleitet. */
interface State {
	phone: boolean;
	version: string;
	tab: string;
	// Generator
	freq: number;
	draft: string | null;
	wave: Wave;
	vol: number;
	chan: Channel;
	fade: boolean;
	ways: Ways;
	xo: Crossover;
	xoDraft: Partial<Record<XoKey, string>>;
	// laufender Ton
	playing: ToneSource | null;
	subFreq: number | null;
	sweepPct: number;
	sweepHz: number | null;
	// Hörtest: results["L-1000"] = gehört?
	ear: Ear;
	hearIdx: number;
	results: Record<string, boolean>;
	// Aufnahme
	recState: RecState;
	recDur: number;
	recTone: boolean;
	recErr: string | null;
	recElapsed: number;
	liveDb: number;
	livePath: string;
	result: AnalysisResult | null;
}

const HEAR = [250, 500, 1000, 2000, 4000, 8000, 10000, 12000, 15000, 16000, 17000, 19000];
/**
 * Typische obere Hörgrenze je Altersgruppe (aufsteigend nach Frequenz).
 * Richtwerte, wie sie verbreitete Hörtests nutzen (Presbyakusis: Verlust beginnt bei den
 * höchsten Frequenzen); kein klinischer Normwert. Jede Grenze ist eine Testfrequenz in HEAR.
 */
const AGE_SCALE: [string, number][] = [
	["ageOver60", 8000], ["age50", 10000], ["age40", 12000], ["age30", 15000],
	["age25", 16000], ["age20", 17000], ["ageUnder20", 19000]
];
const SUB = [20, 25, 31.5, 40, 50, 63, 80, 100, 125, 160];
const PRESETS = [50, 100, 440, 1000, 10000, 15000];
const SWEEP = { from: 20, to: 200, seconds: 30 };
const PAN: Record<Channel, number> = { L: -1, B: 0, R: 1 };
const LEGEND: [string, number, number][] = [
	["legendSubBass", 20, 60], ["legendBass", 60, 250], ["legendLowMid", 250, 500], ["legendMid", 500, 2000],
	["legendHighMid", 2000, 4000], ["legendPresence", 4000, 6000], ["legendBrilliance", 6000, 20000]
];
const FREQ_TICKS: [number, string][] = [[20, "20"], [50, "50"], [100, "100"], [200, "200"], [500, "500"], [1000, "1k"],
	[2000, "2k"], [5000, "5k"], [10000, "10k"], [20000, "20k"]];
const FREQ_TICKS_SHORT: [number, string][] = [[20, "20"], [100, "100"], [1000, "1k"], [10000, "10k"], [20000, "20k"]];
const METER_TICKS = [-60, -48, -36, -24, -12, -6, 0];

const ticks = (list: [number, string][]) => list.map(([v, label]) => ({ label, pos: fmt.logPos(v) }));

/**
 * Zentraler Zustand der App. Hält den Rohzustand, steuert die AudioEngine
 * und schreibt alle abgeleiteten Werte in ein JSONModel (Modellname "app"),
 * an das die Views gebunden sind. Die Bindungen sind OneWay: Eingaben gehen
 * über die Event-Handler der Controller in die Methoden dieser Klasse.
 */
export default class AppState {
	readonly engine: AudioEngine;
	private readonly s: State;
	private readonly model: JSONModel;
	private _bundle: ResourceBundle | null = null;
	private _sweepTimer: ReturnType<typeof setInterval> | null = null;

	/**
	 * @param workletUrl URL von model/RecorderWorklet.js
	 * @param version Version aus manifest.json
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
			// laufender Ton: null | "gen" | "sub" | "sweep" | "hear" | "rec"
			playing: null, subFreq: null, sweepPct: 0, sweepHz: null,
			// Hörtest
			ear: "L", hearIdx: 0, results: {},
			// Aufnahme: "idle" | "pending" | "rec" | "done"
			recState: "idle", recDur: 5, recTone: true, recErr: null,
			recElapsed: 0, liveDb: -100, livePath: "", result: null
		};
		this.model = new JSONModel();
		this.model.setDefaultBindingMode(BindingMode.OneWay);
		this.update();
	}

	getModel(): JSONModel {
		return this.model;
	}

	setBundle(bundle: ResourceBundle): void {
		this._bundle = bundle;
		fmt.configure({ noteNames: this.t("noteNames").split(","), cent: this.t("centUnit") });
		this.update();
	}

	t(key: string, args?: unknown[]): string {
		return this._bundle ? this._bundle.getText(key, args) ?? key : key;
	}

	setPhone(phone: boolean): void {
		if (this.s.phone !== phone) {
			this.s.phone = phone;
			this.update();
		}
	}

	destroy(): void {
		this._clearSweep();
		this.engine.destroy();
		this.model.destroy();
	}

	/* ---------- Wiedergabe allgemein ---------- */

	private _pan(src: ToneSource): number {
		if (src === "hear") {
			return this.s.ear === "L" ? -1 : 1;
		}
		if (src === "gen" || src === "rec") {
			return PAN[this.s.chan];
		}
		return 0;
	}

	private _startTone(src: ToneSource, frequency: number, type: Wave): void {
		this._clearSweep();
		this.engine.fade = this.s.fade;
		this.engine.play({ frequency, type, gain: AudioEngine.gainFor(type, this.s.vol), pan: this._pan(src) });
		this.s.playing = src;
	}

	private _clearSweep(): void {
		if (this._sweepTimer) {
			clearInterval(this._sweepTimer);
			this._sweepTimer = null;
		}
	}

	stopTone(): void {
		this._clearSweep();
		this.engine.fade = this.s.fade;
		this.engine.stop();
		Object.assign(this.s, { playing: null, subFreq: null, sweepPct: 0, sweepHz: null });
		this.update();
	}

	/** „Alles stoppen“ und Tabwechsel: jede Wiedergabe und Aufnahme beenden. */
	stopAll(): void {
		this._cancelRecording();
		this.stopTone();
	}

	selectTab(key: string): void {
		if (key === this.s.tab) {
			return;
		}
		this.stopAll();
		this.s.tab = key;
		this.update();
	}

	/* ---------- Generator ---------- */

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

	toggleGen(): void {
		if (this.s.playing === "gen") {
			this.stopTone();
			return;
		}
		this._startTone("gen", this.s.freq, this.s.wave);
		this.update();
	}

	setSliderPos(pos: number): void {
		this.setFreq(fmt.logFreq(pos / 1000));
	}

	step(kind: StepKind): void {
		const f = this.s.freq;
		const next = ({ "-oct": f / 2, "+oct": f * 2, "-10": f - 10, "+10": f + 10, "-1": f - 1, "+1": f + 1 } as Record<string, number>)[kind];
		if (next !== undefined) {
			this.setFreq(next);
		}
	}

	/** Hz-Eingabefeld. commit = Enter/Fokusverlust: gültigen Wert normalisiert anzeigen. */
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

	setPreset(f: number): void {
		this.setFreq(f);
	}

	setWave(wave: Wave): void {
		this.s.wave = wave;
		if (this.s.playing === "gen") {
			this.engine.setType(wave, AudioEngine.gainFor(wave, this.s.vol));
		}
		this.update();
	}

	setVolume(vol: number): void {
		const s = this.s;
		s.vol = vol;
		if (s.playing) {
			const type = s.playing === "gen" || s.playing === "rec" ? s.wave : "sine";
			this.engine.setGain(AudioEngine.gainFor(type, vol));
		}
		this.update();
	}

	setChannel(chan: Channel): void {
		this.s.chan = chan;
		if (this.s.playing === "gen" || this.s.playing === "rec") {
			this.engine.setPan(PAN[chan]);
		}
		this.update();
	}

	setFade(on: boolean): void {
		this.s.fade = on;
		this.engine.fade = on;
		this.update();
	}

	/* ---------- Trennfrequenzen ---------- */

	setWays(key: string): void {
		const ways: Ways = Number(key) === 2 ? 2 : 3;
		const xo = CrossoverStore.switchWays(ways, this.s.xo);
		CrossoverStore.save(ways, xo);
		Object.assign(this.s, { ways, xo, xoDraft: {} });
		this.update();
	}

	/** Nur gültige Werte werden übernommen; ungültige bleiben als Entwurf mit Fehlerstatus stehen. */
	xoInput(key: XoKey, value: string): void {
		const s = this.s;
		const drafts = Object.assign({}, s.xoDraft, { [key]: value });
		let xo = Object.assign({}, s.xo);
		let changed = true;
		// Ein gültiger Wert kann einen anderen, eben noch ungültigen Entwurf gültig machen.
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

	resetCrossover(): void {
		const xo = CrossoverStore.defaults(this.s.ways);
		CrossoverStore.save(this.s.ways, xo);
		Object.assign(this.s, { xo, xoDraft: {} });
		this.update();
	}

	/* ---------- Subwoofer-Test ---------- */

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

	/* ---------- Hörtest ---------- */

	setEar(ear: Ear): void {
		this.stopTone();
		Object.assign(this.s, { ear, hearIdx: 0 });
		this.update();
	}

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

	resetHear(): void {
		this.stopTone();
		Object.assign(this.s, { results: {}, hearIdx: 0, ear: "L" });
		this.update();
	}

	/* ---------- Aufnahme ---------- */

	setRecDuration(key: string): void {
		if (this.s.recState !== "rec" && this.s.recState !== "pending") {
			this.s.recDur = Number(key);
			this.update();
		}
	}

	setRecTone(on: boolean): void {
		this.s.recTone = on;
		this.update();
	}

	toggleRec(): void {
		const st = this.s.recState;
		if (st === "rec") {
			this._finishRec();
		} else if (st !== "pending") {
			void this._startRec();
		}
	}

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
		// recState kann sich während des await geändert haben (Abbruch)
		if (!started || (s.recState as RecState) !== "pending") {
			return; // inzwischen abgebrochen
		}
		if (s.recTone) {
			this._startTone("rec", s.freq, s.wave);
		}
		Object.assign(s, { recState: "rec", result: null, recElapsed: 0, liveDb: -100, livePath: "" });
		this.update();
	}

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

	private _cancelRecording(): void {
		const s = this.s;
		this.engine.cancelRecording();
		if (s.recState === "rec" || s.recState === "pending") {
			s.recState = s.result ? "done" : "idle";
			s.livePath = "";
		}
	}

	/** Erkannte Frequenz in den Generator übernehmen und dorthin wechseln. */
	useRecordedFreq(): void {
		const r = this.s.result;
		if (this.s.recState === "done" && r && r.found) {
			this.selectTab("gen");
			this.setFreq(r.freq);
		}
	}

	/* ---------- Ableitung des Modells ---------- */

	update(): void {
		const s = this.s;
		const t = this.t.bind(this);
		const f = s.freq;
		const three = s.ways === 3;
		const xo = s.xo;
		const recOn = s.recState === "rec";
		const recBusy = recOn || s.recState === "pending";
		const hearDone = s.hearIdx >= HEAR.length;
		const hearF = HEAR[s.hearIdx];

		// Status im Kopfbereich
		let status: { text: string; state: ValueState } = { text: t("statusReady"), state: "None" };
		if (recBusy) {
			status = { text: t("statusRecording"), state: "Information" };
		} else if (s.playing === "gen") {
			status = { text: t("statusPlaying", [fmt.hz(f)]), state: "Success" };
		} else if (s.playing === "sub") {
			status = { text: t("statusPlaying", [fmt.hz(s.subFreq ?? 0)]), state: "Success" };
		} else if (s.playing === "sweep") {
			status = { text: t("statusSweep"), state: "Success" };
		} else if (s.playing === "hear") {
			status = { text: t("statusHear", [fmt.hz(hearF)]), state: "Success" };
		}

		this.model.setData({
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
				sweepType: s.playing === "sweep" ? "Reject" : "Emphasized",
				sweepPct: s.sweepPct,
				sweepHz: s.sweepHz == null ? "–" : fmt.num(Math.round(s.sweepHz)) + " Hz"
			},
			hear: this._hearData(t, hearDone, hearF),
			rec: this._recData(t, recOn, recBusy)
		});
	}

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
			playType: on ? "Reject" : "Emphasized",
			sliderPos: Math.round(fmt.logPos(f) * 1000),
			input,
			inputState: inputOk ? "None" : "Error",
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
				state: bad ? "Error" : "None",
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

	private _hearData(t: Translate, done: boolean, hearF: number) {
		const s = this.s;
		const on = s.playing === "hear";
		const tag = (r: boolean | undefined): { text: string; state: ValueState } => r === true
			? { text: t("heard"), state: "Success" }
			: r === false ? { text: t("notHeard"), state: "Error" } : { text: t("open"), state: "None" };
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

	/** Vergleich mit Altersgruppen, sobald ein Ohr vollständig getestet ist. */
	private _ageData(t: Translate) {
		const s = this.s;
		const complete = (ear: Ear) => HEAR.every((v) => s.results[ear + "-" + v] !== undefined);
		const highest = (ear: Ear): number | null => {
			const h = HEAR.filter((v) => s.results[ear + "-" + v] === true);
			return h.length ? Math.max(...h) : null;
		};
		// Index der erreichten Altersgruppe: höchste Gruppe, deren Grenze gehört wurde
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

	private _recData(t: Translate, recOn: boolean, recBusy: boolean) {
		const s = this.s;
		// Ergebnisfelder werden nur gelesen, wenn done (bzw. found) gilt.
		const res = (s.result ?? {}) as AnalysisResult;
		const done = s.recState === "done" && !!s.result;
		const found = done && res.found;
		const meterDb = recOn ? s.liveDb : done ? res.rms : -100;
		const waveNames: Record<Wave, string> = { sine: t("waveSine"), square: t("waveSquare"), sawtooth: t("waveSawtooth"), triangle: t("waveTriangle") };
		const axisEnd = recOn ? (s.recDur || Math.max(1, Math.ceil(s.recElapsed))) : done ? res.duration : s.recDur;
		const note = found ? fmt.note(res.freq) : null;
		const dev = found ? res.freq - s.freq : 0;

		let tag: { text: string; state: ValueState } = { text: t("recTagNone"), state: "None" };
		if (done) {
			if (res.peak > -1) {
				tag = { text: t("recTagClipped"), state: "Error" };
			} else if (!res.found) {
				tag = { text: t("recTagNoTone"), state: "Warning" };
			} else if (res.rms < -50) {
				tag = { text: t("recTagQuiet"), state: "Warning" };
			} else {
				tag = { text: t("recTagOk"), state: "Success" };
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

		let levelState: ValueState = "Success";
		if (meterDb > -3) {
			levelState = "Error";
		} else if (meterDb > -12) {
			levelState = "Warning";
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
			buttonType: recOn ? "Reject" : "Emphasized",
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
