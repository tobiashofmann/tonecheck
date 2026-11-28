/* global AudioWorkletProcessor, registerProcessor */
/*
 * AudioWorklet für die Aufnahme. Läuft im AudioWorkletGlobalScope,
 * daher kein sap.ui.define. Schickt Blöcke zu 4096 Samples (Mono) an den Hauptthread.
 */
class TgRecorderProcessor extends AudioWorkletProcessor {
	constructor() {
		super();
		this._size = 4096;
		this._buf = new Float32Array(this._size);
		this._n = 0;
		this._alive = true;
		this.port.onmessage = (e) => {
			if (e.data === "stop") {
				if (this._n > 0) {
					this.port.postMessage(this._buf.slice(0, this._n));
				}
				this._alive = false;
			}
		};
	}

	process(inputs) {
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
