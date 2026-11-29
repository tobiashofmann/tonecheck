// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Tone generation and recording with the Web Audio API (no UI5 dependency).
 *
 * @packageDocumentation
 */

/** Length of the recording ring buffer in seconds. */
const RING_SECONDS = 60;

/** Cause of a recording error. */
export type RecorderErrorCode = "unsupported" | "denied";

/** Error when starting a recording, see {@link AudioEngine.startRecording}. */
class RecorderError extends Error {
	/** Cause: `unsupported` (the browser cannot record) or `denied` (no microphone access). */
	readonly code: RecorderErrorCode;

	/**
	 * Creates the error.
	 *
	 * @param code - cause
	 */
	constructor(code: RecorderErrorCode) {
		super(code);
		this.code = code;
	}
}

/** Settings for a tone, see {@link AudioEngine.play}. */
export interface ToneOptions {
	/** Frequency in Hz */
	frequency: number;
	/** Waveform of the oscillator */
	type: OscillatorType;
	/** Gain 0…1, see {@link AudioEngine.gainFor} */
	gain: number;
	/** Stereo-Position: −1 links, 0 Mitte, 1 rechts */
	pan: number;
}

/** Live measurement during recording, about 20 times per second. */
export interface RecFrame {
	/** Seconds since the start of the recording */
	elapsed: number;
	/** RMS level of the current window in dBFS */
	db: number;
	/** Current window (2048 samples) for the live display; reused */
	samples: Float32Array;
}

/** Result of a finished recording. */
export interface Recording {
	/** Samples (mono), at most the last 60 s */
	samples: Float32Array;
	/** Sample rate in Hz */
	sampleRate: number;
}

/** Nodes of the running tone. */
interface Voice {
	/** Tone source */
	osc: OscillatorNode;
	/** Gain with fade ramp */
	gain: GainNode;
	/** Stereo-Position */
	panner: StereoPannerNode;
}

/** State of a running recording. */
interface RecSession {
	/** Microphone stream */
	stream: MediaStream;
	/** Source in the audio graph */
	src: MediaStreamAudioSourceNode;
	/** Live display (fftSize 2048) */
	analyser: AnalyserNode;
	/** AudioWorklet that collects the samples */
	node: AudioWorkletNode;
	/** Muted output so the graph keeps running */
	mute: GainNode;
	/** Collected blocks (ring buffer) */
	chunks: Float32Array[];
	/** Total number of samples in `chunks` */
	total: number;
	/** Size of the ring buffer in samples (60 s) */
	max: number;
	/** Sample rate in Hz */
	sampleRate: number;
	/** Start time (performance.now) */
	t0: number;
	/** ID of the pending requestAnimationFrame */
	raf: number;
}

/** Constructor of the AudioContext (including the older variant with the `webkit` prefix). */
type AudioContextCtor = typeof AudioContext;

/**
 * Tone generation and recording with the Web Audio API, without dependencies on UI5 controls.
 *
 * Tone:      OscillatorNode → GainNode → StereoPannerNode → destination (only one tone at a time)
 *
 * Recording: MediaStreamSource → AnalyserNode (live display)
 * → AudioWorkletNode (collects samples, 60 s ring buffer) → muted → destination
 */
export default class AudioEngine {
	/** Error class of the recording, for `instanceof` checks. */
	static readonly RecorderError = RecorderError;

	/** URL of the AudioWorklet module. */
	private readonly _workletUrl: string;
	/** AudioContext, created on first use. */
	private _ctx: AudioContext | null = null;
	/** Running tone or `null`. */
	private _voice: Voice | null = null;
	/** Running recording or `null`. */
	private _rec: RecSession | null = null;
	/** Counter to detect a recording that was cancelled while microphone access was being requested. */
	private _recToken = 0;
	/** Loading of the AudioWorklet module (once per AudioContext). */
	private _workletReady: Promise<void> | null = null;
	/** Smooth fade-in and fade-out: 150 ms ramp instead of 10 ms. */
	fade = true;

	/**
	 * Creates the engine; the AudioContext is created on first use.
	 *
	 * @param workletUrl - URL of the AudioWorklet module (`model/RecorderWorklet.js`)
	 */
	constructor(workletUrl: string) {
		this._workletUrl = workletUrl;
	}

	/**
	 * Gain from volume and waveform. Quadratic curve; waveforms rich in harmonics are turned down
	 * so that they sound about as loud.
	 *
	 * @param type - waveform
	 * @param vol - volume 0–100
	 * @returns gain 0…0.6
	 */
	static gainFor(type: OscillatorType, vol: number): number {
		const v = vol / 100;
		const k = type === "square" ? 0.35 : type === "sawtooth" ? 0.45 : 0.6;
		return v * v * k;
	}

	/**
	 * Returns the app’s AudioContext; creates it on the first call and resumes it if the browser
	 * suspended it (autoplay rules).
	 *
	 * @returns the AudioContext
	 */
	context(): AudioContext {
		if (!this._ctx) {
			const AC = window.AudioContext || (window as unknown as { webkitAudioContext: AudioContextCtor }).webkitAudioContext;
			this._ctx = new AC();
		}
		if (this._ctx.state === "suspended") {
			void this._ctx.resume();
		}
		return this._ctx;
	}

	/**
	 * Duration of the fade ramp.
	 *
	 * @returns seconds: 0.15 with {@link AudioEngine.fade}, otherwise 0.01
	 */
	private _ramp(): number {
		return this.fade ? 0.15 : 0.01;
	}

	/**
	 * Tells whether a tone is playing.
	 *
	 * @returns `true` if a tone is playing
	 */
	isPlaying(): boolean {
		return !!this._voice;
	}

	/**
	 * Starts a tone and stops a running one (only one tone plays at a time).
	 *
	 * @param o - frequency, waveform, gain and stereo position
	 */
	play(o: ToneOptions): void {
		this.stop();
		const ctx = this.context();
		const osc = ctx.createOscillator();
		osc.type = o.type;
		osc.frequency.value = o.frequency;
		const gain = ctx.createGain();
		const panner = ctx.createStereoPanner();
		panner.pan.value = o.pan;
		const t = ctx.currentTime;
		gain.gain.setValueAtTime(0, t);
		gain.gain.linearRampToValueAtTime(o.gain, t + this._ramp());
		osc.connect(gain).connect(panner).connect(ctx.destination);
		osc.start(t);
		this._voice = { osc, gain, panner };
	}

	/** Stops the tone: gain ramp to 0, then `osc.stop()` and disconnecting the nodes. */
	stop(): void {
		const v = this._voice;
		if (!v || !this._ctx) {
			return;
		}
		this._voice = null;
		const t = this._ctx.currentTime;
		const d = this._ramp();
		const g = v.gain.gain;
		if (g.cancelAndHoldAtTime) {
			g.cancelAndHoldAtTime(t);
		} else {
			g.cancelScheduledValues(t);
			g.setValueAtTime(g.value, t);
		}
		g.linearRampToValueAtTime(0, t + d);
		v.osc.onended = () => {
			v.osc.disconnect();
			v.gain.disconnect();
			v.panner.disconnect();
		};
		v.osc.stop(t + d + 0.02);
	}

	/**
	 * Changes the frequency of the running tone; it glides smoothly (τ = 10 ms).
	 *
	 * @param f - new frequency in Hz
	 */
	setFrequency(f: number): void {
		if (this._voice && this._ctx) {
			this._voice.osc.frequency.setTargetAtTime(f, this._ctx.currentTime, 0.01);
		}
	}

	/**
	 * Changes the waveform of the running tone and adjusts the gain.
	 *
	 * @param type - new waveform
	 * @param gain - gain for the new waveform, see {@link AudioEngine.gainFor}
	 */
	setType(type: OscillatorType, gain: number): void {
		if (this._voice) {
			this._voice.osc.type = type;
			this.setGain(gain);
		}
	}

	/**
	 * Changes the gain of the running tone; it glides smoothly (τ = 20 ms).
	 *
	 * @param gain - new gain 0…1
	 */
	setGain(gain: number): void {
		if (this._voice && this._ctx) {
			this._voice.gain.gain.setTargetAtTime(gain, this._ctx.currentTime, 0.02);
		}
	}

	/**
	 * Changes the stereo position of the running tone.
	 *
	 * @param pan - −1 left, 0 center, 1 right
	 */
	setPan(pan: number): void {
		if (this._voice && this._ctx) {
			this._voice.panner.pan.setValueAtTime(pan, this._ctx.currentTime);
		}
	}

	/**
	 * Sweep: sine that rises exponentially from `from` to `to`.
	 *
	 * @param from - start frequency in Hz
	 * @param to - end frequency in Hz
	 * @param seconds - duration in seconds
	 * @param gain - gain 0…1
	 */
	sweep(from: number, to: number, seconds: number, gain: number): void {
		this.play({ frequency: from, type: "sine", gain, pan: 0 });
		const f = this._voice!.osc.frequency;
		const t = this._ctx!.currentTime;
		f.setValueAtTime(from, t);
		f.exponentialRampToValueAtTime(to, t + seconds);
	}

	/**
	 * Tells whether a recording is running.
	 *
	 * @returns `true` during a recording
	 */
	isRecording(): boolean {
		return !!this._rec;
	}

	/**
	 * Starts the microphone recording (without echo cancellation, noise suppression and automatic gain control).
	 *
	 * @param onFrame - called about 20 times per second with live level and waveform
	 * @returns `false` if the recording was cancelled before it started, otherwise `true`
	 * @throws {@link RecorderError} with `unsupported` or `denied`
	 */
	async startRecording(onFrame: (frame: RecFrame) => void): Promise<boolean> {
		this.cancelRecording();
		const md = navigator.mediaDevices as MediaDevices | undefined;
		if (!md || !md.getUserMedia || !window.AudioWorkletNode) {
			throw new RecorderError("unsupported");
		}
		const token = ++this._recToken;
		const ctx = this.context();
		let stream: MediaStream;
		try {
			stream = await md.getUserMedia({
				audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
			});
		} catch {
			throw new RecorderError("denied");
		}
		try {
			if (!this._workletReady) {
				this._workletReady = ctx.audioWorklet.addModule(this._workletUrl);
			}
			await this._workletReady;
		} catch {
			this._workletReady = null;
			stream.getTracks().forEach((t) => t.stop());
			throw new RecorderError("unsupported");
		}
		if (token !== this._recToken) {
			// Cancelled while asking for microphone access (tab change, “Stop all”)
			stream.getTracks().forEach((t) => t.stop());
			return false;
		}

		const src = ctx.createMediaStreamSource(stream);
		const analyser = ctx.createAnalyser();
		analyser.fftSize = 2048;
		const node = new AudioWorkletNode(ctx, "tg-recorder", {
			numberOfInputs: 1,
			numberOfOutputs: 1,
			outputChannelCount: [1],
			channelCount: 1,
			channelCountMode: "explicit"
		});
		const mute = ctx.createGain();
		mute.gain.value = 0;
		src.connect(analyser);
		src.connect(node).connect(mute).connect(ctx.destination);

		const rec: RecSession = {
			stream, src, analyser, node, mute,
			chunks: [], total: 0,
			max: Math.round(ctx.sampleRate * RING_SECONDS),
			sampleRate: ctx.sampleRate,
			t0: performance.now(),
			raf: 0
		};
		node.port.onmessage = (e: MessageEvent<Float32Array>) => {
			rec.chunks.push(e.data);
			rec.total += e.data.length;
			// Ring buffer: keep only the last 60 s
			while (rec.chunks.length > 1 && rec.total - rec.chunks[0].length >= rec.max) {
				rec.total -= rec.chunks.shift()!.length;
			}
		};
		this._rec = rec;

		const buf = new Float32Array(analyser.fftSize);
		let last = 0;
		const loop = (now: number): void => {
			if (this._rec !== rec) {
				return;
			}
			rec.raf = requestAnimationFrame(loop);
			if (now - last < 50) {
				return;
			}
			last = now;
			analyser.getFloatTimeDomainData(buf);
			let s2 = 0;
			for (let i = 0; i < buf.length; i++) {
				s2 += buf[i] * buf[i];
			}
			onFrame({
				elapsed: (now - rec.t0) / 1000,
				db: 20 * Math.log10(Math.max(Math.sqrt(s2 / buf.length), 1e-5)),
				samples: buf
			});
		};
		rec.raf = requestAnimationFrame(loop);
		return true;
	}

	/**
	 * Ends the recording and returns the samples.
	 *
	 * @returns samples (at most the last 60 s) and sample rate, or `null` without a running recording
	 */
	stopRecording(): Recording | null {
		const rec = this._teardown();
		if (!rec) {
			return null;
		}
		const x = new Float32Array(rec.total);
		let o = 0;
		rec.chunks.forEach((c) => {
			x.set(c, o);
			o += c.length;
		});
		return { samples: x, sampleRate: rec.sampleRate };
	}

	/** Cancels a running or starting recording without a result. */
	cancelRecording(): void {
		this._recToken++;
		this._teardown();
	}

	/**
	 * Disconnects the recording graph and stops the microphone tracks.
	 *
	 * @returns the ended recording, or `null` if none was running
	 */
	private _teardown(): RecSession | null {
		const rec = this._rec;
		if (!rec) {
			return null;
		}
		this._rec = null;
		cancelAnimationFrame(rec.raf);
		rec.node.port.onmessage = null;
		rec.node.port.postMessage("stop");
		try {
			rec.src.disconnect();
			rec.node.disconnect();
			rec.mute.disconnect();
		} catch {
			// already disconnected
		}
		rec.stream.getTracks().forEach((t) => t.stop());
		return rec;
	}

	/** Ends tone and recording and closes the AudioContext. */
	destroy(): void {
		this.cancelRecording();
		this.stop();
		if (this._ctx) {
			void this._ctx.close();
			this._ctx = null;
		}
	}
}
