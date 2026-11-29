// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Analysis of a recording: level, fundamental frequency and SVG graphics.
 *
 * @packageDocumentation
 */

/** Width of the SVG drawing area (viewBox). */
const W = 600;
/** Center line of the waveform (viewBox height 160). */
const WAVE_MID = 80;
/** Waveform amplitude at full scale. */
const WAVE_AMP = 70;
/** Height of the spectrum area (viewBox), corresponds to 0 … −100 dB. */
const SPEC_H = 180;
/** Number of logarithmic bands in the spectrum. */
const BANDS = 150;

/**
 * Radix-2 FFT, computed in place.
 *
 * @param re - real part; the length must be a power of two
 * @param im - imaginary part, same length
 */
function fft(re: Float32Array, im: Float32Array): void {
	const n = re.length;
	for (let i = 1, j = 0; i < n; i++) {
		let bit = n >> 1;
		for (; j & bit; bit >>= 1) {
			j ^= bit;
		}
		j ^= bit;
		if (i < j) {
			let t = re[i]; re[i] = re[j]; re[j] = t;
			t = im[i]; im[i] = im[j]; im[j] = t;
		}
	}
	for (let len = 2; len <= n; len <<= 1) {
		const a = -2 * Math.PI / len;
		const wr = Math.cos(a);
		const wi = Math.sin(a);
		const h = len >> 1;
		for (let i = 0; i < n; i += len) {
			let cr = 1;
			let ci = 0;
			for (let j = 0; j < h; j++) {
				const p = i + j;
				const q = p + h;
				const br = re[q] * cr - im[q] * ci;
				const bi = re[q] * ci + im[q] * cr;
				re[q] = re[p] - br;
				im[q] = im[p] - bi;
				re[p] += br;
				im[p] += bi;
				const t = cr * wr - ci * wi;
				ci = cr * wi + ci * wr;
				cr = t;
			}
		}
	}
}

/**
 * Level in dBFS, lower limit 1e-5 (−100 dB).
 *
 * @param v - amplitude 0…1
 * @returns level in dBFS
 */
const dbfs = (v: number): number => 20 * Math.log10(Math.max(v, 1e-5));

/** Result of {@link Analyzer.analyze}. */
export interface AnalysisResult {
	/** Tone detected: a spectrum peak within 20 Hz – 20 kHz above −70 dB */
	found: boolean;
	/** Fundamental frequency in Hz (parabolic interpolation) */
	freq: number;
	/** RMS level of the whole recording in dBFS */
	rms: number;
	/** Peak level in dBFS */
	peak: number;
	/** Duration in seconds */
	duration: number;
	/** SVG path of the envelope (viewBox 600 × 160) */
	envPath: string;
	/** SVG path of the spectrum (viewBox 600 × 180) */
	specPath: string;
	/** x position of the fundamental frequency in the spectrum (0…600) */
	peakX: number;
}

/**
 * Analysis of a recording: level, fundamental frequency and graphics (SVG paths).
 * Without dependencies on UI5 controls.
 */
const Analyzer = {
	/** Minimum length of an analyzable recording in samples. */
	MIN_SAMPLES: 4096,
	/** Radix-2 FFT (in place), see function `fft` in this module. */
	fft,

	/**
	 * Live oscilloscope: line across the buffer, automatically scaled to the peak.
	 *
	 * @param buf - samples of the current window
	 * @returns SVG path (viewBox 600 × 160)
	 */
	linePath(buf: ArrayLike<number>): string {
		let pk = 0;
		for (let i = 0; i < buf.length; i++) {
			pk = Math.max(pk, Math.abs(buf[i]));
		}
		const k = pk > 0.0005 ? 0.9 / pk : 1;
		const n = 300;
		let d = "";
		for (let i = 0; i <= n; i++) {
			const v = buf[Math.floor(i * (buf.length - 1) / n)] * k;
			d += (i ? "L" : "M") + (i * W / n) + " " + (WAVE_MID - WAVE_AMP * v).toFixed(1);
		}
		return d;
	},

	/**
	 * Analyzes a recording: RMS and peak, envelope, FFT (Hann window, excerpt from the middle),
	 * fundamental frequency and spectrum in 150 logarithmic bands.
	 *
	 * @param x - samples (mono)
	 * @param sr - sample rate in Hz
	 * @returns result, or `null` if the recording is too short
	 */
	analyze(x: Float32Array, sr: number): AnalysisResult | null {
		if (x.length < Analyzer.MIN_SAMPLES) {
			return null;
		}
		let sum = 0;
		let pk = 0;
		for (let i = 0; i < x.length; i++) {
			sum += x[i] * x[i];
			pk = Math.max(pk, Math.abs(x[i]));
		}

		// Envelope: 600 columns min/max, normalized to the peak
		const step = x.length / W;
		const k = pk > 0.0005 ? 0.9 / pk : 1;
		const top: string[] = [];
		const bot: string[] = [];
		for (let c = 0; c < W; c++) {
			let mn = 0;
			let mx = 0;
			const e = Math.min(x.length, Math.floor((c + 1) * step));
			for (let i = Math.floor(c * step); i < e; i++) {
				if (x[i] > mx) { mx = x[i]; }
				if (x[i] < mn) { mn = x[i]; }
			}
			top.push(c + " " + (WAVE_MID - WAVE_AMP * mx * k).toFixed(1));
			bot.unshift(c + " " + (WAVE_MID - WAVE_AMP * mn * k).toFixed(1));
		}
		const envPath = "M" + top.join("L") + "L" + bot.join("L") + "Z";

		// FFT over an excerpt from the middle, Hann window
		let N = 1;
		while (N * 2 <= Math.min(x.length, 32768)) {
			N *= 2;
		}
		const off = Math.floor((x.length - N) / 2);
		const re = new Float32Array(N);
		const im = new Float32Array(N);
		for (let i = 0; i < N; i++) {
			re[i] = x[off + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
		}
		fft(re, im);
		const mag = new Float32Array(N / 2);
		for (let i = 0; i < N / 2; i++) {
			mag[i] = 20 * Math.log10(Math.max(Math.hypot(re[i], im[i]) / (N / 4), 1e-6));
		}

		// Fundamental frequency: maximum within 20 Hz – 20 kHz, parabolic interpolation
		const kLo = Math.max(1, Math.ceil(20 * N / sr));
		const kHi = Math.min(N / 2 - 2, Math.floor(20000 * N / sr));
		let kp = kLo;
		for (let i = kLo; i <= kHi; i++) {
			if (mag[i] > mag[kp]) {
				kp = i;
			}
		}
		const a = mag[kp - 1];
		const b = mag[kp];
		const c = mag[kp + 1];
		const den = a - 2 * b + c;
		// At the edge of the search range a neighbor outside can be higher (content below 20 Hz or above
		// 20 kHz). That is no tone in range, and the parabola would extrapolate to a wrong frequency.
		const isPeak = b >= a && b >= c;
		const p = isPeak && den ? 0.5 * (a - c) / den : 0;
		const freq = (kp + p) * sr / N;
		const found = isPeak && b > -70;

		// Spectrum: 150 logarithmic bands, the maximum per band
		let sp = "M0 " + SPEC_H;
		for (let i = 0; i < BANDS; i++) {
			const f0 = 20 * Math.pow(1000, i / BANDS);
			const f1 = 20 * Math.pow(1000, (i + 1) / BANDS);
			const i0 = Math.max(1, Math.floor(f0 * N / sr));
			const i1 = Math.max(i0 + 1, Math.ceil(f1 * N / sr));
			let m = -120;
			for (let j = i0; j < i1 && j < mag.length; j++) {
				m = Math.max(m, mag[j]);
			}
			sp += "L" + (i * W / (BANDS - 1)).toFixed(1) + " " + (SPEC_H * Math.min(1, Math.max(0, -m / 100))).toFixed(1);
		}
		sp += "L" + W + " " + SPEC_H + "Z";

		return {
			found,
			freq,
			rms: dbfs(Math.sqrt(sum / x.length)),
			peak: dbfs(pk),
			duration: x.length / sr,
			envPath,
			specPath: sp,
			peakX: W * Math.log(Math.min(20000, Math.max(20, freq)) / 20) / Math.log(1000)
		};
	}
};

export default Analyzer;
