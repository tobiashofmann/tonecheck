// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import AppState from "./AppState";
import AudioEngine, { type RecFrame, type Recording } from "./AudioEngine";
import fmt from "./formatter";

const NOTES = "C,C♯,D,D♯,E,F,F♯,G,G♯,A,A♯,B";
const HEAR = [250, 500, 1000, 2000, 4000, 8000, 10000, 12000, 15000, 16000, 17000, 19000];
const SR = 48000;

/** Fake translation: the key followed by its arguments, e.g. `statusPlaying(440 Hz)`. */
const translate = (key: string, args?: unknown[]): string => {
	if (key === "noteNames") {
		return NOTES;
	}
	if (key === "centUnit") {
		return "cents";
	}
	return args ? `${key}(${args.join("|")})` : key;
};

const tone = (frequency: number, amplitude = 0.5, seconds = 1): Recording => ({
	sampleRate: SR,
	samples: Float32Array.from({ length: SR * seconds }, (_, i) => amplitude * Math.sin(2 * Math.PI * frequency * i / SR))
});

const frame = (elapsed: number, db = -20): RecFrame => ({ elapsed, db, samples: new Float32Array(2048).fill(0.1) });

/** Replaces everything of the audio engine that touches Web Audio. */
function fakeEngine() {
	const proto = AudioEngine.prototype;
	let onFrame: (f: RecFrame) => void = () => {};
	return {
		play: vi.spyOn(proto, "play").mockImplementation(() => {}),
		stop: vi.spyOn(proto, "stop").mockImplementation(() => {}),
		sweep: vi.spyOn(proto, "sweep").mockImplementation(() => {}),
		setFrequency: vi.spyOn(proto, "setFrequency").mockImplementation(() => {}),
		setGain: vi.spyOn(proto, "setGain").mockImplementation(() => {}),
		setType: vi.spyOn(proto, "setType").mockImplementation(() => {}),
		setPan: vi.spyOn(proto, "setPan").mockImplementation(() => {}),
		destroy: vi.spyOn(proto, "destroy").mockImplementation(() => {}),
		cancelRecording: vi.spyOn(proto, "cancelRecording").mockImplementation(() => {}),
		stopRecording: vi.spyOn(proto, "stopRecording").mockImplementation(() => tone(2000)),
		startRecording: vi.spyOn(proto, "startRecording").mockImplementation(async (callback) => {
			onFrame = callback;
			return true;
		}) as MockInstance<AudioEngine["startRecording"]>,
		/** Sends a live measurement as the engine would. */
		send: (f: RecFrame) => onFrame(f)
	};
}

let engine: ReturnType<typeof fakeEngine>;
let state: AppState;
const view = () => state.view.value;
/** Lets pending promise callbacks run. */
const settle = () => new Promise((resolve) => setTimeout(resolve));
const record = async (): Promise<void> => {
	state.toggleRec();
	await settle();
};

beforeEach(() => {
	window.localStorage.clear();
	fmt.configure({ locale: "en", noteNames: NOTES.split(","), cent: "cents" });
	engine = fakeEngine();
	state = new AppState("worklet.js", "1.2.3");
	state.setTexts(translate);
});

afterEach(() => {
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe("basics", () => {
	it("starts with the generator at 440 Hz", () => {
		expect(view()).toMatchObject({ tab: "gen", version: "1.2.3", busy: false, status: { text: "statusReady", state: "Neutral" } });
		expect(view().gen).toMatchObject({ freq: 440, display: "440", unit: "Hz", input: "440", inputState: "None", playing: false, wave: "sine", vol: 30, chan: "B", fade: true });
		expect(view().gen.info).toBe("genInfo(A4|+0 cents|78 cm)");
	});

	it("shows the keys while no texts are loaded", () => {
		const untranslated = new AppState("worklet.js", "0");
		expect(untranslated.view.value.status.text).toBe("statusReady");
		expect(untranslated.t("anything", [1])).toBe("anything");
	});

	it("uses shorter axes and one column on phones", () => {
		const before = view();
		state.setPhone(false);
		expect(view()).toBe(before);
		state.setPhone(true);
		expect(view().phone).toBe(true);
		expect(view().scale.freqTicks.map((tick) => tick.label)).toEqual(["20", "100", "1k", "10k", "20k"]);
		expect(view().xo.columns).toBe("repeat(1, minmax(0, 1fr))");
		state.setPhone(false);
		expect(view().scale.freqTicks).toHaveLength(10);
		expect(view().xo.columns).toBe("repeat(3, minmax(0, 1fr))");
	});

	it("releases the audio engine", () => {
		state.destroy();
		expect(engine.destroy).toHaveBeenCalled();
	});
});

describe("generator", () => {
	it("starts and stops the tone with volume, fade and channel", () => {
		state.setChannel("L");
		state.setFade(false);
		state.toggleGen();
		expect(engine.play).toHaveBeenLastCalledWith({ frequency: 440, type: "sine", gain: AudioEngine.gainFor("sine", 30), pan: -1 });
		expect(state.engine.fade).toBe(false);
		expect(view()).toMatchObject({ busy: true, status: { text: "statusPlaying(440 Hz)", state: "Positive" } });
		expect(view().gen).toMatchObject({ playing: true, playText: "stop", playType: "Negative" });
		state.toggleGen();
		expect(engine.stop).toHaveBeenCalled();
		expect(view().busy).toBe(false);
	});

	it("applies changes to the running tone", () => {
		state.toggleGen();
		state.setFreq(1000);
		expect(engine.setFrequency).toHaveBeenLastCalledWith(1000);
		state.setWave("square");
		expect(engine.setType).toHaveBeenLastCalledWith("square", AudioEngine.gainFor("square", 30));
		state.setVolume(80);
		expect(engine.setGain).toHaveBeenLastCalledWith(AudioEngine.gainFor("square", 80));
		state.setChannel("R");
		expect(engine.setPan).toHaveBeenLastCalledWith(1);
		expect(view().gen).toMatchObject({ vol: 80, volText: "80 %", chan: "R", wave: "square" });
	});

	it("does not touch the engine while silent", () => {
		state.setFreq(1000);
		state.setWave("triangle");
		state.setVolume(10);
		state.setChannel("L");
		for (const spy of [engine.setFrequency, engine.setType, engine.setGain, engine.setPan]) {
			expect(spy).not.toHaveBeenCalled();
		}
	});

	it("maps the slider logarithmically", () => {
		state.setSliderPos(0);
		expect(view().gen.freq).toBe(20);
		state.setSliderPos(1000);
		expect(view().gen.freq).toBe(20000);
		state.setSliderPos(500);
		expect(view().gen).toMatchObject({ freq: 632, sliderPos: 500 });
	});

	it.each([["-oct", 220], ["+oct", 880], ["-10", 430], ["+10", 450], ["-1", 439], ["+1", 441]] as const)("steps %s to %s Hz", (kind, expected) => {
		state.step(kind);
		expect(view().gen.freq).toBe(expected);
	});

	it("ignores an unknown step", () => {
		state.step("x" as never);
		expect(view().gen.freq).toBe(440);
	});

	it("applies valid input while typing and normalizes it on commit", () => {
		state.freqInput("1000,0", false);
		expect(view().gen).toMatchObject({ freq: 1000, input: "1000,0", inputState: "None" });
		state.freqInput("1000,0", true);
		expect(view().gen.input).toBe("1000");
	});

	it("keeps invalid input as a draft with an error", () => {
		state.freqInput("5", true);
		expect(view().gen).toMatchObject({ freq: 440, input: "5", inputState: "Negative" });
		state.freqInput("abc", false);
		expect(view().gen.inputState).toBe("Negative");
		state.setPreset(100);
		expect(view().gen).toMatchObject({ freq: 100, input: "100", inputState: "None" });
		expect(view().gen.presets.find((p) => p.freq === 100)!.type).toBe("Emphasized");
	});

	it("marks the responsible driver, including the upper end", () => {
		const active = () => view().gen.drivers.filter((d) => d.active).map((d) => d.label);
		expect(active()).toEqual(["driverMid"]);
		state.setFreq(40);
		expect(active()).toEqual(["driverBass"]);
		state.setFreq(20000);
		expect(active()).toEqual(["driverHigh"]);
		expect(view().gen.legendText).toBe("genBandsText3(40 Hz|250 Hz|3 kHz)");
	});
});

describe("crossover frequencies", () => {
	it("switches to 2-way and stores the choice", () => {
		state.setWays("2");
		expect(view().xo).toMatchObject({ ways: "2", three: false, columns: "repeat(2, minmax(0, 1fr))", hint: "xoHint2" });
		expect(view().gen.drivers.map((d) => d.label)).toEqual(["driverSub", "driverBassMid", "driverHigh"]);
		expect(view().gen.legendText).toBe("genBandsText2(40 Hz|3 kHz)");
		expect(new AppState("w", "0").view.value.xo.ways).toBe("2");
		state.setWays("anything");
		expect(view().xo.ways).toBe("3");
	});

	it("applies and stores valid values", () => {
		state.xoInput("sub", "60");
		expect(view().xo.sub).toMatchObject({ value: "60", state: "None" });
		expect(view().gen.xoSummary).toBe("60 Hz · 250 Hz · 3 kHz");
		expect(new AppState("w", "0").view.value.xo.sub.value).toBe("60");
	});

	it("keeps invalid values as drafts without applying them", () => {
		state.xoInput("sub", "5");
		expect(view().xo.sub).toMatchObject({ value: "5", state: "Negative", message: "xoRange(20|249)" });
		expect(view().gen.xoSummary).toBe("40 Hz · 250 Hz · 3 kHz");
	});

	it("applies an earlier draft once another value makes it valid", () => {
		state.xoInput("sub", "300"); // above the midrange value 250
		expect(view().xo.sub.state).toBe("Negative");
		state.xoInput("mid", "500");
		expect(view().xo.sub.state).toBe("None");
		expect(view().gen.xoSummary).toBe("300 Hz · 500 Hz · 3 kHz");
	});

	it("restores the defaults", () => {
		state.xoInput("sub", "60");
		state.xoInput("high", "1");
		state.resetCrossover();
		expect(view().xo.sub.value).toBe("40");
		expect(view().xo.high.state).toBe("None");
		expect(new AppState("w", "0").view.value.xo.sub.value).toBe("40");
	});
});

describe("subwoofer test", () => {
	it("toggles a single tone in the center", () => {
		state.setChannel("L");
		state.toggleSubTile(40);
		expect(engine.play).toHaveBeenLastCalledWith(expect.objectContaining({ frequency: 40, type: "sine", pan: 0 }));
		expect(view().sub.tiles.filter((t) => t.pressed).map((t) => t.freq)).toEqual([40]);
		expect(view().status.text).toBe("statusPlaying(40 Hz)");
		state.toggleSubTile(50);
		expect(view().sub.tiles.filter((t) => t.pressed).map((t) => t.freq)).toEqual([50]);
		state.toggleSubTile(50);
		expect(view().busy).toBe(false);
	});

	it("uses the sine level for the volume of a single tone", () => {
		state.setWave("square");
		state.toggleSubTile(40);
		state.setVolume(50);
		expect(engine.setGain).toHaveBeenLastCalledWith(AudioEngine.gainFor("sine", 50));
	});

	it("runs the sweep for 30 seconds and stops it automatically", () => {
		vi.useFakeTimers();
		state.toggleSweep();
		expect(engine.sweep).toHaveBeenCalledWith(20, 200, 30, AudioEngine.gainFor("sine", 30));
		expect(view().sub).toMatchObject({ sweepOn: true, sweepPct: 0, sweepHz: "20 Hz", sweepText: "sweepStop", sweepType: "Negative" });
		expect(view().status.text).toBe("statusSweep");
		vi.advanceTimersByTime(15000);
		expect(view().sub.sweepPct).toBeCloseTo(50, 0);
		expect(view().sub.sweepHz).toBe("63 Hz");
		vi.advanceTimersByTime(15000);
		expect(view().sub).toMatchObject({ sweepOn: false, sweepPct: 0, sweepHz: "–" });
		expect(vi.getTimerCount()).toBe(0);
	});

	it("stops the sweep on request, on another tone and on destroy", () => {
		vi.useFakeTimers();
		state.toggleSweep();
		state.toggleSweep();
		expect(vi.getTimerCount()).toBe(0);
		state.toggleSweep();
		state.toggleSubTile(40);
		expect(vi.getTimerCount()).toBe(0);
		state.toggleSweep();
		state.destroy();
		expect(vi.getTimerCount()).toBe(0);
	});
});

describe("tabs and stop", () => {
	it("stops everything when the tab changes", () => {
		state.toggleGen();
		state.selectTab("sub");
		expect(view()).toMatchObject({ tab: "sub", busy: false });
		expect(engine.cancelRecording).toHaveBeenCalled();
	});

	it("does nothing when the same tab is selected", () => {
		state.toggleGen();
		state.selectTab("gen");
		expect(view().busy).toBe(true);
	});

	it("stops playback with “stop all”", () => {
		state.toggleSubTile(40);
		state.stopAll();
		expect(view().busy).toBe(false);
	});
});

describe("hearing test", () => {
	/** Rates all frequencies of an ear; `heard` decides per frequency. */
	const rate = (ear: "L" | "R", heard: (frequency: number) => boolean): void => {
		state.setEar(ear);
		HEAR.forEach((f) => state.markHeard(heard(f)));
	};

	it("plays the current frequency on the selected ear", () => {
		state.toggleHear();
		expect(engine.play).toHaveBeenLastCalledWith(expect.objectContaining({ frequency: 250, pan: -1 }));
		expect(view().status.text).toBe("statusHear(250 Hz)");
		expect(view().hear).toMatchObject({ playing: true, playType: "Default", subtitle: "hearStep(1|12)" });
		state.setVolume(70);
		expect(engine.setGain).toHaveBeenLastCalledWith(AudioEngine.gainFor("sine", 70));
		state.toggleHear();
		expect(view().hear.playing).toBe(false);
		state.setEar("R");
		state.toggleHear();
		expect(engine.play).toHaveBeenLastCalledWith(expect.objectContaining({ pan: 1 }));
	});

	it("records ratings and moves to the next frequency", () => {
		state.markHeard(true);
		state.markHeard(false);
		expect(view().hear.freqText).toBe("1 kHz");
		expect(view().hear.steps.slice(0, 4).map((s) => s.state)).toEqual(["yes", "no", "current", "open"]);
		expect(view().hear.progressText).toBe("hearProgress(1|1|12)");
		expect(view().hear.rows[0].left).toEqual({ text: "heard", state: "Positive" });
		expect(view().hear.rows[1].left).toEqual({ text: "notHeard", state: "Negative" });
		expect(view().hear.rows[0].right).toEqual({ text: "open", state: "Neutral" });
		expect(view().hear.summary).toBe("hearSummary(250 Hz|–)");
	});

	it("keeps the results of each ear when switching ears", () => {
		state.markHeard(true);
		state.setEar("R");
		expect(view().hear.freqText).toBe("250 Hz");
		state.markHeard(false);
		expect(view().hear.rows[0].left.text).toBe("heard");
		expect(view().hear.rows[0].right.text).toBe("notHeard");
	});

	it("ends after the last frequency", () => {
		rate("L", () => true);
		expect(view().hear).toMatchObject({ done: true, subtitle: "hearDone", freqText: "hearFinished", hint: "hearHintDone" });
		engine.play.mockClear();
		state.toggleHear();
		state.markHeard(false);
		expect(engine.play).not.toHaveBeenCalled();
		expect(view().hear.rows.every((r) => !r.current && r.left.text === "heard")).toBe(true);
	});

	it("resets both ears", () => {
		rate("R", () => true);
		state.resetHear();
		expect(view().hear).toMatchObject({ ear: "L", done: false });
		expect(view().hear.age.visible).toBe(false);
		expect(view().hear.progressText).toBe("hearProgress(0|0|12)");
	});

	it("shows the age comparison once an ear is complete", () => {
		expect(view().hear.age.visible).toBe(false);
		rate("L", (f) => f <= 12000);
		const age = view().hear.age;
		expect(age.visible).toBe(true);
		expect(age.items.filter((i) => i.active).map((i) => [i.label, i.mark])).toEqual([["age40", "ageMarkLeft"]]);
		expect(age.summary).toBe("ageResult(ageEarLeft|12 kHz|age40)\nageResultOpen(ageEarRight)");
		expect(age.items.find((i) => i.active)!.aria).toBe("ageItemAria(age40|12 kHz), ageReachedAria(ageMarkLeft)");
		expect(age.items[0].aria).toBe("ageItemAria(ageOver60|8 kHz)");
	});

	it("marks one group for both ears", () => {
		rate("L", () => true);
		rate("R", () => true);
		expect(view().hear.age.items.at(-1)).toMatchObject({ label: "ageUnder20", mark: "ageMarkBoth", active: true });
	});

	it("handles ears below the scale and without any tone", () => {
		rate("L", (f) => f <= 4000);
		rate("R", () => false);
		expect(view().hear.age.summary).toBe("ageResultBelow(ageEarLeft|4 kHz)\nageResultNone(ageEarRight)");
		expect(view().hear.age.items.some((i) => i.active)).toBe(false);
	});

	it("marks the right ear separately", () => {
		rate("R", (f) => f <= 8000);
		expect(view().hear.age.items[0].mark).toBe("ageMarkRight");
	});
});

describe("recording", () => {
	it("sets duration and test tone only while idle", async () => {
		state.setRecDuration("10");
		expect(view().rec).toMatchObject({ dur: "10", durHint: "recDurHint(10 s)", axisEnd: "10 s", axisMid: "5 s" });
		state.setRecDuration("0");
		expect(view().rec).toMatchObject({ durHint: "recDurHintUnlimited", axisEnd: "–", axisMid: "" });
		state.setRecTone(false);
		expect(view().rec.tone).toBe(false);
		await record();
		state.setRecDuration("2");
		expect(view().rec.dur).toBe("0");
	});

	it("plays the generator tone and shows live values", async () => {
		state.setChannel("R");
		await record();
		expect(engine.play).toHaveBeenLastCalledWith(expect.objectContaining({ frequency: 440, pan: 1 }));
		expect(view().status.state).toBe("Information");
		engine.send(frame(1.5, -20));
		expect(view().rec).toMatchObject({ recording: true, busy: true, buttonText: "recStop", buttonType: "Negative", levelText: "−20.0 dBFS", levelState: "Positive", waveVariant: "line", hasWave: true, timeText: "recTimeOf(1.5 s|5 s)" });
		expect(view().rec.levelPct).toBeCloseTo(66.7, 0);
		engine.send(frame(2, -6));
		expect(view().rec.levelState).toBe("Critical");
		engine.send(frame(3, -1));
		expect(view().rec.levelState).toBe("Negative");
		state.setVolume(60);
		expect(engine.setGain).toHaveBeenLastCalledWith(AudioEngine.gainFor("sine", 60));
		state.setChannel("L");
		expect(engine.setPan).toHaveBeenLastCalledWith(-1);
	});

	it("records without a time limit", async () => {
		state.setRecDuration("0");
		state.setRecTone(false);
		await record();
		expect(engine.play).not.toHaveBeenCalled();
		engine.send(frame(75));
		expect(view().rec).toMatchObject({ recording: true, timeText: "recTimeUnlimited(1:15 min)", axisEnd: "1:15 min" });
	});

	it("ends after the chosen duration and analyzes the result", async () => {
		await record();
		engine.send(frame(5));
		expect(view().rec).toMatchObject({ recording: false, hasResult: true, resFreq: "2", resUnit: "kHz", buttonText: "recAgain", canUse: true, waveVariant: "envelope", tag: { text: "recTagOk", state: "Positive" } });
		expect(view().rec.resNote).toMatch(/^resNote\(B6\|/);
		expect(view().rec.resDev).toMatch(/^\+1,5(59|60)\.\d Hz$/);
		expect(view().rec.levelText).toMatch(/^recRms\(/);
		expect(view().rec.timeText).toBe("1 s");
		expect(engine.stop).toHaveBeenCalled();
		expect(view().busy).toBe(false);
	});

	it("is ended by the record button", async () => {
		await record();
		state.toggleRec();
		expect(view().rec.hasResult).toBe(true);
	});

	it("shows frequencies below 1 kHz in Hz", async () => {
		engine.stopRecording.mockReturnValue(tone(440));
		await record();
		state.toggleRec();
		expect(view().rec).toMatchObject({ resFreq: "440.0", resUnit: "Hz" });
	});

	it.each([
		["recTagClipped", "Negative", tone(440, 1)],
		["recTagNoTone", "Critical", tone(440, 0)],
		["recTagQuiet", "Critical", tone(440, 0.002)]
	])("tags a result as %s", async (text, color, recording) => {
		engine.stopRecording.mockReturnValue(recording);
		await record();
		state.toggleRec();
		expect(view().rec.tag).toEqual({ text, state: color });
	});

	it("offers no frequency if no tone was found", async () => {
		engine.stopRecording.mockReturnValue(tone(440, 0));
		await record();
		state.toggleRec();
		expect(view().rec).toMatchObject({ canUse: false, resFreq: "–", resDev: "–", resNote: "resNoteEmpty", peakX: -1 });
		state.useRecordedFreq();
		expect(view().gen.freq).toBe(440);
	});

	it.each([["too short", tone(440, 0.5, 0)], ["empty", null]])("reports a recording that is %s", async (_name, data) => {
		engine.stopRecording.mockReturnValue(data);
		await record();
		state.toggleRec();
		expect(view().rec).toMatchObject({ hasResult: false, hasError: true, error: "recErrShort" });
	});

	it("takes the detected frequency over to the generator", async () => {
		state.selectTab("rec");
		await record();
		state.toggleRec();
		state.useRecordedFreq();
		expect(view()).toMatchObject({ tab: "gen" });
		expect(view().gen.freq).toBe(2000);
	});

	it.each([
		["denied", "recErrDenied"],
		["unsupported", "recErrUnsupported"]
	] as const)("shows an error if the microphone is %s", async (code, key) => {
		engine.startRecording.mockRejectedValue(new AudioEngine.RecorderError(code));
		await record();
		expect(view().rec).toMatchObject({ busy: false, hasError: true, error: key, buttonEnabled: true });
	});

	it("treats unknown errors as unsupported and keeps an earlier result", async () => {
		await record();
		state.toggleRec();
		engine.startRecording.mockRejectedValue(new Error("boom"));
		await record();
		expect(view().rec).toMatchObject({ hasResult: true, error: "recErrUnsupported" });
	});

	it("waits for microphone access with a disabled button", async () => {
		let grant!: (started: boolean) => void;
		engine.startRecording.mockImplementation(() => new Promise((resolve) => { grant = resolve; }));
		state.toggleRec();
		expect(view().rec).toMatchObject({ busy: true, recording: false, buttonEnabled: false });
		state.toggleRec();
		expect(engine.startRecording).toHaveBeenCalledTimes(1);
		grant(false);
		await settle();
		expect(view().rec.recording).toBe(false);
	});

	it("does not start if it was cancelled while waiting", async () => {
		let grant!: (started: boolean) => void;
		engine.startRecording.mockImplementation(() => new Promise((resolve) => { grant = resolve; }));
		state.toggleRec();
		state.selectTab("gen");
		state.selectTab("sub");
		grant(true);
		await settle();
		expect(view()).toMatchObject({ busy: false });
		expect(view().rec.recording).toBe(false);
		expect(engine.play).not.toHaveBeenCalled();
	});

	it("keeps an earlier result when a running recording is cancelled", async () => {
		await record();
		state.toggleRec();
		await record();
		engine.send(frame(1));
		state.stopAll();
		expect(view().rec).toMatchObject({ recording: false, busy: false });
		await record();
		state.stopAll();
		expect(view().rec.recording).toBe(false);
	});
});
