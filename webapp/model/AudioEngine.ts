/**
 * Tonerzeugung und Aufnahme über die Web Audio API (ohne UI5-Abhängigkeit).
 *
 * @packageDocumentation
 */

/** Länge des Ringpuffers der Aufnahme in Sekunden. */
const RING_SECONDS = 60;

/** Ursache eines Aufnahmefehlers. */
export type RecorderErrorCode = "unsupported" | "denied";

/** Fehler beim Start der Aufnahme, siehe {@link AudioEngine.startRecording}. */
class RecorderError extends Error {
	/** Ursache: `unsupported` (Browser kann nicht aufnehmen) oder `denied` (kein Mikrofonzugriff) */
	readonly code: RecorderErrorCode;

	/**
	 * Erzeugt den Fehler.
	 *
	 * @param code - Ursache
	 */
	constructor(code: RecorderErrorCode) {
		super(code);
		this.code = code;
	}
}

/** Einstellungen für einen Ton, siehe {@link AudioEngine.play}. */
export interface ToneOptions {
	/** Frequenz in Hz */
	frequency: number;
	/** Wellenform des Oszillators */
	type: OscillatorType;
	/** Pegel 0…1, siehe {@link AudioEngine.gainFor} */
	gain: number;
	/** Stereo-Position: −1 links, 0 Mitte, 1 rechts */
	pan: number;
}

/** Live-Messwert während der Aufnahme, etwa 20-mal pro Sekunde. */
export interface RecFrame {
	/** Sekunden seit Beginn der Aufnahme */
	elapsed: number;
	/** RMS-Pegel des aktuellen Fensters in dBFS */
	db: number;
	/** aktuelles Fenster (2048 Samples) für die Live-Anzeige; wird wiederverwendet */
	samples: Float32Array;
}

/** Ergebnis einer beendeten Aufnahme. */
export interface Recording {
	/** Samples (Mono), höchstens die letzten 60 s */
	samples: Float32Array;
	/** Abtastrate in Hz */
	sampleRate: number;
}

/** Knoten des laufenden Tons. */
interface Voice {
	/** Tonquelle */
	osc: OscillatorNode;
	/** Pegel mit Ein- und Ausblend-Rampe */
	gain: GainNode;
	/** Stereo-Position */
	panner: StereoPannerNode;
}

/** Zustand einer laufenden Aufnahme. */
interface RecSession {
	/** Mikrofon-Stream */
	stream: MediaStream;
	/** Quelle im Audio-Graphen */
	src: MediaStreamAudioSourceNode;
	/** Live-Anzeige (fftSize 2048) */
	analyser: AnalyserNode;
	/** AudioWorklet, das die Samples sammelt */
	node: AudioWorkletNode;
	/** stummer Ausgang, damit der Graph läuft */
	mute: GainNode;
	/** gesammelte Blöcke (Ringpuffer) */
	chunks: Float32Array[];
	/** Summe der Samples in `chunks` */
	total: number;
	/** Größe des Ringpuffers in Samples (60 s) */
	max: number;
	/** Abtastrate in Hz */
	sampleRate: number;
	/** Startzeitpunkt (performance.now) */
	t0: number;
	/** ID des laufenden requestAnimationFrame */
	raf: number;
}

/** Konstruktor des AudioContext (auch die ältere Variante mit Präfix `webkit`). */
type AudioContextCtor = typeof AudioContext;

/**
 * Tonerzeugung und Aufnahme über die Web Audio API, ohne Abhängigkeit zu UI5-Controls.
 *
 * Ton:      OscillatorNode → GainNode → StereoPannerNode → destination (immer nur ein Ton)
 * Aufnahme: MediaStreamSource → AnalyserNode (Live-Anzeige)
 *                             → AudioWorkletNode (Samples sammeln, Ringpuffer 60 s) → stumm → destination
 */
export default class AudioEngine {
	/** Fehlerklasse der Aufnahme, für `instanceof`-Prüfungen. */
	static readonly RecorderError = RecorderError;

	/** URL des AudioWorklet-Moduls. */
	private readonly _workletUrl: string;
	/** AudioContext, erst bei der ersten Bedienung angelegt. */
	private _ctx: AudioContext | null = null;
	/** laufender Ton oder `null`. */
	private _voice: Voice | null = null;
	/** laufende Aufnahme oder `null`. */
	private _rec: RecSession | null = null;
	/** Zähler, um eine während der Mikrofon-Freigabe abgebrochene Aufnahme zu erkennen. */
	private _recToken = 0;
	/** Laden des AudioWorklet-Moduls (nur einmal je AudioContext). */
	private _workletReady: Promise<void> | null = null;
	/** Sanft ein- und ausblenden: Rampe 150 ms statt 10 ms. */
	fade = true;

	/**
	 * Erzeugt die Engine; der AudioContext entsteht erst bei der ersten Bedienung.
	 *
	 * @param workletUrl - URL des AudioWorklet-Moduls (`model/RecorderWorklet.js`)
	 */
	constructor(workletUrl: string) {
		this._workletUrl = workletUrl;
	}

	/**
	 * Pegel aus Lautstärke und Wellenform. Quadratische Kennlinie; obertonreiche Wellenformen
	 * werden leiser gestellt, damit sie ähnlich laut klingen.
	 *
	 * @param type - Wellenform
	 * @param vol - Lautstärke 0–100
	 * @returns Pegel 0…0,6
	 */
	static gainFor(type: OscillatorType, vol: number): number {
		const v = vol / 100;
		const k = type === "square" ? 0.35 : type === "sawtooth" ? 0.45 : 0.6;
		return v * v * k;
	}

	/**
	 * Liefert den AudioContext der App; legt ihn beim ersten Aufruf an und setzt ihn fort,
	 * falls der Browser ihn angehalten hat (Autoplay-Regeln).
	 *
	 * @returns der AudioContext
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
	 * Dauer der Ein- und Ausblend-Rampe.
	 *
	 * @returns Sekunden: 0,15 mit {@link AudioEngine.fade}, sonst 0,01
	 */
	private _ramp(): number {
		return this.fade ? 0.15 : 0.01;
	}

	/**
	 * Gibt an, ob gerade ein Ton läuft.
	 *
	 * @returns `true`, wenn ein Ton läuft
	 */
	isPlaying(): boolean {
		return !!this._voice;
	}

	/**
	 * Startet einen Ton und stoppt einen laufenden (es spielt immer nur ein Ton).
	 *
	 * @param o - Frequenz, Wellenform, Pegel und Stereo-Position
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

	/** Stoppt den Ton: Pegel-Rampe auf 0, danach `osc.stop()` und Trennen der Knoten. */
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
	 * Ändert die Frequenz des laufenden Tons; sie gleitet sanft (τ = 10 ms).
	 *
	 * @param f - neue Frequenz in Hz
	 */
	setFrequency(f: number): void {
		if (this._voice && this._ctx) {
			this._voice.osc.frequency.setTargetAtTime(f, this._ctx.currentTime, 0.01);
		}
	}

	/**
	 * Ändert die Wellenform des laufenden Tons und passt den Pegel an.
	 *
	 * @param type - neue Wellenform
	 * @param gain - Pegel für die neue Wellenform, siehe {@link AudioEngine.gainFor}
	 */
	setType(type: OscillatorType, gain: number): void {
		if (this._voice) {
			this._voice.osc.type = type;
			this.setGain(gain);
		}
	}

	/**
	 * Ändert den Pegel des laufenden Tons; er gleitet sanft (τ = 20 ms).
	 *
	 * @param gain - neuer Pegel 0…1
	 */
	setGain(gain: number): void {
		if (this._voice && this._ctx) {
			this._voice.gain.gain.setTargetAtTime(gain, this._ctx.currentTime, 0.02);
		}
	}

	/**
	 * Ändert die Stereo-Position des laufenden Tons.
	 *
	 * @param pan - −1 links, 0 Mitte, 1 rechts
	 */
	setPan(pan: number): void {
		if (this._voice && this._ctx) {
			this._voice.panner.pan.setValueAtTime(pan, this._ctx.currentTime);
		}
	}

	/**
	 * Gleitton: Sinus, der exponentiell von `from` nach `to` steigt.
	 *
	 * @param from - Startfrequenz in Hz
	 * @param to - Endfrequenz in Hz
	 * @param seconds - Dauer in Sekunden
	 * @param gain - Pegel 0…1
	 */
	sweep(from: number, to: number, seconds: number, gain: number): void {
		this.play({ frequency: from, type: "sine", gain, pan: 0 });
		const f = this._voice!.osc.frequency;
		const t = this._ctx!.currentTime;
		f.setValueAtTime(from, t);
		f.exponentialRampToValueAtTime(to, t + seconds);
	}

	/**
	 * Gibt an, ob gerade aufgenommen wird.
	 *
	 * @returns `true` während einer Aufnahme
	 */
	isRecording(): boolean {
		return !!this._rec;
	}

	/**
	 * Startet die Mikrofonaufnahme (ohne Echo-Unterdrückung, Rauschfilter und Pegelautomatik).
	 *
	 * @param onFrame - wird etwa 20-mal pro Sekunde mit Live-Pegel und Wellenform aufgerufen
	 * @returns `false`, wenn die Aufnahme vor dem Start abgebrochen wurde, sonst `true`
	 * @throws {@link RecorderError} mit `unsupported` oder `denied`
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

	/**
	 * Beendet die Aufnahme und liefert die Samples.
	 *
	 * @returns Samples (höchstens die letzten 60 s) und Abtastrate, oder `null` ohne laufende Aufnahme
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

	/** Bricht eine laufende oder gerade startende Aufnahme ohne Ergebnis ab. */
	cancelRecording(): void {
		this._recToken++;
		this._teardown();
	}

	/**
	 * Trennt den Aufnahme-Graphen und beendet die Mikrofon-Spuren.
	 *
	 * @returns die beendete Aufnahme oder `null`, wenn keine lief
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
			// bereits getrennt
		}
		rec.stream.getTracks().forEach((t) => t.stop());
		return rec;
	}

	/** Beendet Ton und Aufnahme und schließt den AudioContext. */
	destroy(): void {
		this.cancelRecording();
		this.stop();
		if (this._ctx) {
			void this._ctx.close();
			this._ctx = null;
		}
	}
}
