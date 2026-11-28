/*
 * AudioWorklet für die Aufnahme. Läuft im AudioWorkletGlobalScope,
 * daher kein sap.ui.define und keine import/export-Anweisungen (sonst würde
 * der Transpiler das Modul in sap.ui.define einpacken).
 * Schickt Blöcke zu 4096 Samples (Mono) an den Hauptthread.
 * Typprüfung separat über tsconfig.worklet.json (Typen aus @types/audioworklet).
 */

/**
 * AudioWorkletProcessor der Aufnahme: sammelt die Samples des ersten Kanals und schickt sie in
 * Blöcken zu 4096 Samples an den Hauptthread. Die Nachricht `stop` schickt den angefangenen Block und beendet
 * den Prozessor.
 */
class TgRecorderProcessor extends AudioWorkletProcessor {
	/** Blockgröße in Samples. */
	private readonly _size = 4096;
	/** aktueller Block. */
	private _buf = new Float32Array(this._size);
	/** Zahl der Samples im aktuellen Block. */
	private _n = 0;
	/** `false` nach `stop`; danach beendet sich der Prozessor. */
	private _alive = true;

	/** Erzeugt den Prozessor und wartet auf die Nachricht `stop`. */
	constructor() {
		super();
		this.port.onmessage = (e: MessageEvent) => {
			if (e.data === "stop") {
				if (this._n > 0) {
					this.port.postMessage(this._buf.slice(0, this._n));
				}
				this._alive = false;
			}
		};
	}

	/**
	 * Wird je Render-Quantum (128 Samples) aufgerufen und sammelt die Samples.
	 *
	 * @param inputs - Eingänge, je Eingang die Kanäle
	 * @returns `true`, solange der Prozessor weiterlaufen soll
	 */
	process(inputs: Float32Array[][]): boolean {
		const ch = inputs[0] && inputs[0][0];
		if (ch && this._alive) {
			let i = 0;
			while (i < ch.length) {
				const k = Math.min(ch.length - i, this._size - this._n);
				this._buf.set(ch.subarray(i, i + k), this._n);
				this._n += k;
				i += k;
				if (this._n === this._size) {
					this.port.postMessage(this._buf, [this._buf.buffer]);
					this._buf = new Float32Array(this._size);
					this._n = 0;
				}
			}
		}
		return this._alive;
	}
}

/** Registriert den Prozessor unter dem Namen, den die AudioEngine verwendet. */
registerProcessor("tg-recorder", TgRecorderProcessor);
