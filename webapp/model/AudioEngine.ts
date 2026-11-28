const RING_SECONDS = 60;

export type RecorderErrorCode = "unsupported" | "denied";

/** Fehler bei der Aufnahme. */
class RecorderError extends Error {
	readonly code: RecorderErrorCode;

	constructor(code: RecorderErrorCode) {
		super(code);
		this.code = code;
	}
}

export interface ToneOptions {
	frequency: number;
	type: OscillatorType;
	gain: number;
	pan: number;
}

export interface RecFrame {
	elapsed: number;
	db: number;
	samples: Float32Array;
}

export interface Recording {
	samples: Float32Array;
	sampleRate: number;
}

interface Voice {
	osc: OscillatorNode;
	gain: GainNode;
	panner: StereoPannerNode;
}

interface RecSession {
	stream: MediaStream;
	src: MediaStreamAudioSourceNode;
	analyser: AnalyserNode;
	node: AudioWorkletNode;
	mute: GainNode;
	chunks: Float32Array[];
	total: number;
	max: number;
	sampleRate: number;
	t0: number;
	raf: number;
}

type AudioContextCtor = typeof AudioContext;

/**
 * Tonerzeugung und Aufnahme über die Web Audio API, ohne Abhängigkeit zu UI5-Controls.
 *
 * Ton:      OscillatorNode → GainNode → StereoPannerNode → destination (immer nur ein Ton)
 * Aufnahme: MediaStreamSource → AnalyserNode (Live-Anzeige)
 *                             → AudioWorkletNode (Samples sammeln, Ringpuffer 60 s) → stumm → destination
 */
export default class AudioEngine {
	static readonly RecorderError = RecorderError;

	private readonly _workletUrl: string;
	private _ctx: AudioContext | null = null;
	private _voice: Voice | null = null;
	private _rec: RecSession | null = null;
	private _recToken = 0;
	private _workletReady: Promise<void> | null = null;
	/** Sanft ein- und ausblenden: 150 ms statt 10 ms Rampe */
	fade = true;

	/**
	 * @param workletUrl URL des AudioWorklet-Moduls (RecorderWorklet.js)
	 */
	constructor(workletUrl: string) {
		this._workletUrl = workletUrl;
	}

	/** Pegel aus Lautstärke 0–100 und Wellenform. */
	static gainFor(type: OscillatorType, vol: number): number {
		const v = vol / 100;
		const k = type === "square" ? 0.35 : type === "sawtooth" ? 0.45 : 0.6;
		return v * v * k;
	}

	/** Ein AudioContext für die ganze App, erst bei der ersten Bedienung angelegt. */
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

	private _ramp(): number {
		return this.fade ? 0.15 : 0.01;
	}

	isPlaying(): boolean {
		return !!this._voice;
	}

	/** Startet einen Ton und stoppt einen laufenden. */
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

	/** Gain-Rampe auf 0, danach osc.stop(). */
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

	/** Frequenz gleitet sanft (τ = 10 ms). */
	setFrequency(f: number): void {
		if (this._voice && this._ctx) {
			this._voice.osc.frequency.setTargetAtTime(f, this._ctx.currentTime, 0.01);
		}
	}

	setType(type: OscillatorType, gain: number): void {
		if (this._voice) {
			this._voice.osc.type = type;
			this.setGain(gain);
		}
	}

	/** Pegel gleitet (τ = 20 ms). */
	setGain(gain: number): void {
		if (this._voice && this._ctx) {
			this._voice.gain.gain.setTargetAtTime(gain, this._ctx.currentTime, 0.02);
		}
	}

	setPan(pan: number): void {
		if (this._voice && this._ctx) {
			this._voice.panner.pan.setValueAtTime(pan, this._ctx.currentTime);
		}
	}

	/** Gleitton: Sinus exponentiell von `from` nach `to` in `seconds`. */
	sweep(from: number, to: number, seconds: number, gain: number): void {
		this.play({ frequency: from, type: "sine", gain, pan: 0 });
		const f = this._voice!.osc.frequency;
		const t = this._ctx!.currentTime;
		f.setValueAtTime(from, t);
		f.exponentialRampToValueAtTime(to, t + seconds);
	}

	isRecording(): boolean {
		return !!this._rec;
	}

	/**
	 * Startet die Mikrofonaufnahme.
	 * @param onFrame etwa 20-mal pro Sekunde
	 * @returns false, wenn die Aufnahme vor dem Start abgebrochen wurde
	 * @throws {RecorderError}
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
			// Während der Freigabe-Abfrage abgebrochen (Tabwechsel, „Alles stoppen“)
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
			// Ringpuffer: nur die letzten 60 s behalten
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

	/** Beendet die Aufnahme und liefert die Samples (höchstens die letzten 60 s). */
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

	/** Bricht eine laufende oder gerade startende Aufnahme ohne Ergebnis ab. */
	cancelRecording(): void {
		this._recToken++;
		this._teardown();
	}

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
			// bereits getrennt
		}
		rec.stream.getTracks().forEach((t) => t.stop());
		return rec;
	}

	destroy(): void {
		this.cancelRecording();
		this.stop();
		if (this._ctx) {
			void this._ctx.close();
			this._ctx = null;
		}
	}
}
