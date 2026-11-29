// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AudioEngine, { type RecFrame } from "./AudioEngine";

/** Audio parameter that remembers the calls made on it. */
const param = (value = 0) => ({
	value,
	setValueAtTime: vi.fn(),
	linearRampToValueAtTime: vi.fn(),
	exponentialRampToValueAtTime: vi.fn(),
	setTargetAtTime: vi.fn(),
	cancelScheduledValues: vi.fn(),
	cancelAndHoldAtTime: vi.fn() as ReturnType<typeof vi.fn> | undefined
});

/** Audio node whose `connect` returns the target, so chains work. */
const node = <T extends object>(extra: T) => Object.assign({ connect: vi.fn((target: unknown) => target), disconnect: vi.fn() }, extra);

const oscillator = () => node({ type: "sine", frequency: param(), start: vi.fn(), stop: vi.fn(), onended: null as null | (() => void) });
const gainNode = () => node({ gain: param(1) });
const pannerNode = () => node({ pan: param() });

/** Minimal AudioContext with the nodes the engine uses. */
class FakeContext {
	static instances: FakeContext[] = [];
	state = "running";
	currentTime = 10;
	sampleRate = 100; // the ring buffer holds 60 s = 6000 samples
	destination = {};
	oscillators: ReturnType<typeof oscillator>[] = [];
	gains: ReturnType<typeof gainNode>[] = [];
	panners: ReturnType<typeof pannerNode>[] = [];
	source = node({});
	analyser = node({ fftSize: 0, getFloatTimeDomainData: vi.fn((buf: Float32Array) => buf.fill(0.5)) });
	audioWorklet = { addModule: vi.fn(async () => {}) };
	resume = vi.fn(async () => {});
	close = vi.fn(async () => {});

	constructor() {
		FakeContext.instances.push(this);
	}

	createOscillator() {
		const osc = oscillator();
		this.oscillators.push(osc);
		return osc;
	}

	createGain() {
		const gain = gainNode();
		this.gains.push(gain);
		return gain;
	}

	createStereoPanner() {
		const panner = pannerNode();
		this.panners.push(panner);
		return panner;
	}

	createMediaStreamSource() {
		return this.source;
	}

	createAnalyser() {
		return this.analyser;
	}
}

class FakeWorkletNode {
	static last: FakeWorkletNode;
	port = { onmessage: null as null | ((e: { data: Float32Array }) => void), postMessage: vi.fn() };
	connect = vi.fn((target: unknown) => target);
	disconnect = vi.fn();

	constructor(public context: unknown, public name: string) {
		FakeWorkletNode.last = this;
	}
}

const track = { stop: vi.fn() };
const stream = { getTracks: () => [track] };
const getUserMedia = vi.fn<(constraints: MediaStreamConstraints) => Promise<typeof stream>>();
let animationFrames: ((now: number) => void)[] = [];
let engine: AudioEngine;
const context = () => FakeContext.instances[0];
/** Runs the pending animation frame callbacks at the given time. */
const tick = (now: number): void => animationFrames.splice(0).forEach((callback) => callback(now));

beforeEach(() => {
	FakeContext.instances = [];
	animationFrames = [];
	track.stop.mockClear();
	getUserMedia.mockReset();
	getUserMedia.mockResolvedValue(stream);
	vi.stubGlobal("AudioContext", FakeContext);
	vi.stubGlobal("AudioWorkletNode", FakeWorkletNode);
	vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
	vi.stubGlobal("requestAnimationFrame", (callback: (now: number) => void) => animationFrames.push(callback));
	vi.stubGlobal("cancelAnimationFrame", vi.fn());
	vi.spyOn(performance, "now").mockReturnValue(1000);
	engine = new AudioEngine("worklet.js");
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe("gain", () => {
	it("follows a quadratic curve per waveform", () => {
		expect(AudioEngine.gainFor("sine", 100)).toBeCloseTo(0.6);
		expect(AudioEngine.gainFor("triangle", 50)).toBeCloseTo(0.15);
		expect(AudioEngine.gainFor("square", 100)).toBeCloseTo(0.35);
		expect(AudioEngine.gainFor("sawtooth", 100)).toBeCloseTo(0.45);
		expect(AudioEngine.gainFor("sine", 0)).toBe(0);
	});
});

describe("context", () => {
	it("is created on first use only", () => {
		expect(FakeContext.instances).toHaveLength(0);
		expect(engine.context()).toBe(engine.context());
		expect(FakeContext.instances).toHaveLength(1);
	});

	it("is resumed if the browser suspended it", () => {
		engine.context();
		context().state = "suspended";
		engine.context();
		expect(context().resume).toHaveBeenCalled();
	});

	it("falls back to the prefixed constructor", () => {
		vi.stubGlobal("AudioContext", undefined);
		vi.stubGlobal("webkitAudioContext", FakeContext);
		engine.context();
		expect(FakeContext.instances).toHaveLength(1);
	});
});

describe("tone", () => {
	const options = { frequency: 440, type: "square" as const, gain: 0.2, pan: -1 };

	it("fades in with the chosen waveform and position", () => {
		engine.play(options);
		const [osc] = context().oscillators;
		expect(osc.type).toBe("square");
		expect(osc.frequency.value).toBe(440);
		expect(context().panners[0].pan.value).toBe(-1);
		expect(context().gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.2, 10.15);
		expect(osc.start).toHaveBeenCalledWith(10);
		expect(engine.isPlaying()).toBe(true);
	});

	it("uses a short ramp without fading", () => {
		engine.fade = false;
		engine.play(options);
		expect(context().gains[0].gain.linearRampToValueAtTime).toHaveBeenCalledWith(0.2, 10.01);
	});

	it("plays only one tone at a time", () => {
		engine.play(options);
		engine.play(options);
		expect(context().oscillators[0].stop).toHaveBeenCalled();
		expect(context().oscillators[1].stop).not.toHaveBeenCalled();
	});

	it("fades out, stops and disconnects", () => {
		engine.play(options);
		const [osc] = context().oscillators;
		const gain = context().gains[0];
		engine.stop();
		expect(gain.gain.cancelAndHoldAtTime).toHaveBeenCalledWith(10);
		expect(gain.gain.linearRampToValueAtTime).toHaveBeenLastCalledWith(0, 10.15);
		expect(osc.stop).toHaveBeenCalledWith(10.15 + 0.02);
		osc.onended!();
		for (const n of [osc, gain, context().panners[0]]) {
			expect(n.disconnect).toHaveBeenCalled();
		}
		expect(engine.isPlaying()).toBe(false);
		engine.stop();
		expect(osc.stop).toHaveBeenCalledTimes(1);
	});

	it("fades out without cancelAndHoldAtTime", () => {
		engine.play(options);
		const gain = context().gains[0].gain;
		gain.cancelAndHoldAtTime = undefined;
		engine.stop();
		expect(gain.cancelScheduledValues).toHaveBeenCalledWith(10);
		expect(gain.setValueAtTime).toHaveBeenLastCalledWith(1, 10);
	});

	it("changes the running tone", () => {
		engine.play(options);
		const [osc] = context().oscillators;
		const gain = context().gains[0].gain;
		engine.setFrequency(1000);
		expect(osc.frequency.setTargetAtTime).toHaveBeenCalledWith(1000, 10, 0.01);
		engine.setType("sine", 0.5);
		expect(osc.type).toBe("sine");
		expect(gain.setTargetAtTime).toHaveBeenCalledWith(0.5, 10, 0.02);
		engine.setPan(1);
		expect(context().panners[0].pan.setValueAtTime).toHaveBeenCalledWith(1, 10);
	});

	it("ignores changes while silent", () => {
		engine.setFrequency(1000);
		engine.setType("sine", 0.5);
		engine.setGain(0.5);
		engine.setPan(1);
		engine.stop();
		expect(FakeContext.instances).toHaveLength(0);
	});

	it("sweeps exponentially in the center", () => {
		engine.sweep(20, 200, 30, 0.3);
		const [osc] = context().oscillators;
		expect(osc.type).toBe("sine");
		expect(context().panners[0].pan.value).toBe(0);
		expect(osc.frequency.setValueAtTime).toHaveBeenCalledWith(20, 10);
		expect(osc.frequency.exponentialRampToValueAtTime).toHaveBeenCalledWith(200, 40);
	});
});

describe("recording", () => {
	const block = (length: number, value: number) => ({ data: new Float32Array(length).fill(value) });

	it("asks for the unprocessed microphone signal", async () => {
		await expect(engine.startRecording(() => {})).resolves.toBe(true);
		expect(getUserMedia).toHaveBeenCalledWith({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
		expect(context().audioWorklet.addModule).toHaveBeenCalledWith("worklet.js");
		expect(FakeWorkletNode.last.name).toBe("tg-recorder");
		expect(engine.isRecording()).toBe(true);
	});

	it("loads the worklet only once", async () => {
		await engine.startRecording(() => {});
		await engine.startRecording(() => {});
		expect(context().audioWorklet.addModule).toHaveBeenCalledTimes(1);
	});

	it("returns the collected samples in order and releases the microphone", async () => {
		await engine.startRecording(() => {});
		const worklet = FakeWorkletNode.last;
		worklet.port.onmessage!(block(2, 0.25));
		worklet.port.onmessage!(block(3, 0.5));
		const result = engine.stopRecording()!;
		expect([...result.samples]).toEqual([0.25, 0.25, 0.5, 0.5, 0.5]);
		expect(result.sampleRate).toBe(100);
		expect(worklet.port.postMessage).toHaveBeenCalledWith("stop");
		expect(worklet.port.onmessage).toBeNull();
		expect(worklet.disconnect).toHaveBeenCalled();
		expect(track.stop).toHaveBeenCalled();
		expect(engine.isRecording()).toBe(false);
		expect(engine.stopRecording()).toBeNull();
	});

	it("keeps only the last 60 seconds", async () => {
		await engine.startRecording(() => {});
		const send = FakeWorkletNode.last.port.onmessage!;
		send(block(2000, 1));
		send(block(3000, 2));
		send(block(3000, 3));
		const { samples } = engine.stopRecording()!;
		expect(samples).toHaveLength(6000);
		expect(samples[0]).toBe(2);
	});

	it("tolerates nodes that are already disconnected", async () => {
		await engine.startRecording(() => {});
		context().source.disconnect.mockImplementation(() => {
			throw new Error("not connected");
		});
		expect(() => engine.cancelRecording()).not.toThrow();
		expect(track.stop).toHaveBeenCalled();
	});

	it("reports level and elapsed time about 20 times per second", async () => {
		const frames: RecFrame[] = [];
		await engine.startRecording((f) => frames.push({ ...f }));
		tick(1100);
		tick(1120); // less than 50 ms later: skipped
		tick(1200);
		expect(frames.map((f) => f.elapsed)).toEqual([0.1, 0.2]);
		expect(frames[0].db).toBeCloseTo(20 * Math.log10(0.5), 4);
		expect(frames[0].samples).toHaveLength(2048);
		engine.stopRecording();
		tick(1300);
		expect(frames).toHaveLength(2);
		expect(animationFrames).toHaveLength(0);
	});

	it.each([
		["no media devices", () => vi.stubGlobal("navigator", {})],
		["no getUserMedia", () => vi.stubGlobal("navigator", { mediaDevices: {} })],
		["no AudioWorklet", () => vi.stubGlobal("AudioWorkletNode", undefined)]
	])("is unsupported with %s", async (_name, remove) => {
		remove();
		await expect(engine.startRecording(() => {})).rejects.toMatchObject({ code: "unsupported" });
	});

	it("reports refused microphone access", async () => {
		getUserMedia.mockRejectedValue(new Error("NotAllowedError"));
		const error = await engine.startRecording(() => {}).catch((e: unknown) => e);
		expect(error).toBeInstanceOf(AudioEngine.RecorderError);
		expect(error).toMatchObject({ code: "denied" });
	});

	it("releases the microphone if the worklet cannot be loaded, and tries again later", async () => {
		engine.context();
		context().audioWorklet.addModule.mockRejectedValueOnce(new Error("load"));
		await expect(engine.startRecording(() => {})).rejects.toMatchObject({ code: "unsupported" });
		expect(track.stop).toHaveBeenCalled();
		await expect(engine.startRecording(() => {})).resolves.toBe(true);
		expect(context().audioWorklet.addModule).toHaveBeenCalledTimes(2);
	});

	it("does not start if cancelled while waiting for access", async () => {
		const started = engine.startRecording(() => {});
		engine.cancelRecording();
		await expect(started).resolves.toBe(false);
		expect(engine.isRecording()).toBe(false);
		expect(track.stop).toHaveBeenCalled();
	});
});

describe("destroy", () => {
	it("ends tone and recording and closes the context", async () => {
		await engine.startRecording(() => {});
		engine.play({ frequency: 440, type: "sine", gain: 0.1, pan: 0 });
		engine.destroy();
		expect(engine.isPlaying()).toBe(false);
		expect(engine.isRecording()).toBe(false);
		expect(context().close).toHaveBeenCalled();
	});

	it("does nothing if audio was never used", () => {
		expect(() => engine.destroy()).not.toThrow();
		expect(FakeContext.instances).toHaveLength(0);
	});
});
