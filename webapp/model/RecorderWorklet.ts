/*
 * AudioWorklet für die Aufnahme. Läuft im AudioWorkletGlobalScope,
 * daher kein sap.ui.define und keine import/export-Anweisungen (sonst würde
 * der Transpiler das Modul in sap.ui.define einpacken).
 * Schickt Blöcke zu 4096 Samples (Mono) an den Hauptthread.
 * Typprüfung separat über tsconfig.worklet.json (Typen aus @types/audioworklet).
 */
class TgRecorderProcessor extends AudioWorkletProcessor {
	private readonly _size = 4096;
	private _buf = new Float32Array(this._size);
	private _n = 0;
	private _alive = true;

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

registerProcessor("tg-recorder", TgRecorderProcessor);
