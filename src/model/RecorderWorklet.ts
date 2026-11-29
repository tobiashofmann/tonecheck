// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/*
 * AudioWorklet for recording. Runs in the AudioWorkletGlobalScope,
 * so no sap.ui.define and no import/export statements (otherwise the
 * transpiler would wrap the module in sap.ui.define).
 * Sends blocks of 4096 samples (mono) to the main thread.
 * Type-checked separately via tsconfig.worklet.json (types from @types/audioworklet).
 */

/**
 * AudioWorkletProcessor of the recording: collects the samples of the first channel and sends them
 * to the main thread in blocks of 4096 samples. The message `stop` sends the partial block and ends
 * the processor.
 */
class TgRecorderProcessor extends AudioWorkletProcessor {
	/** Block size in samples. */
	private readonly _size = 4096;
	/** Current block. */
	private _buf = new Float32Array(this._size);
	/** Number of samples in the current block. */
	private _n = 0;
	/** `false` after `stop`; the processor then ends. */
	private _alive = true;

	/** Creates the processor and waits for the message `stop`. */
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
	 * Called for each render quantum (128 samples); collects the samples.
	 *
	 * @param inputs - inputs, per input the channels
	 * @returns `true` as long as the processor should keep running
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

/** Registers the processor under the name used by the AudioEngine. */
registerProcessor("tg-recorder", TgRecorderProcessor);
