// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

import { describe, expect, it } from "vitest";
import Analyzer from "./Analyzer";

const SR = 48000;

/** Synthesizes a signal from sine parts `[frequency, amplitude]` plus a DC offset. */
const signal = (parts: [number, number][], seconds = 1, dc = 0): Float32Array =>
	Float32Array.from({ length: Math.round(SR * seconds) }, (_, i) =>
		dc + parts.reduce((sum, [f, a]) => sum + a * Math.sin(2 * Math.PI * f * i / SR), 0));

/** Points of an SVG path built from `M` and `L` commands. */
const points = (path: string): number[][] => path.replace(/^M|Z$/g, "").split("L").map((p) => p.split(" ").map(Number));

describe("fft", () => {
	it("matches the discrete Fourier transform", () => {
		const input = [1, 0.5, -0.25, 0, 0.75, -1, 0.25, 0.5];
		const re = Float32Array.from(input);
		const im = new Float32Array(input.length);
		Analyzer.fft(re, im);
		for (let k = 0; k < input.length; k++) {
			let r = 0;
			let j = 0;
			input.forEach((x, n) => {
				r += x * Math.cos(-2 * Math.PI * k * n / input.length);
				j += x * Math.sin(-2 * Math.PI * k * n / input.length);
			});
			expect(re[k]).toBeCloseTo(r, 5);
			expect(im[k]).toBeCloseTo(j, 5);
		}
	});
});

describe("linePath", () => {
	it("draws 301 points across the width, scaled to the peak", () => {
		const p = points(Analyzer.linePath(signal([[100, 0.2]], 0.05)));
		expect(p).toHaveLength(301);
		expect(p[0]).toEqual([0, 80]);
		expect(p[300][0]).toBe(600);
		const ys = p.map(([, y]) => y);
		expect(Math.min(...ys)).toBeCloseTo(80 - 70 * 0.9, 0);
		expect(Math.max(...ys)).toBeCloseTo(80 + 70 * 0.9, 0);
	});

	it("does not amplify near silence", () => {
		const p = points(Analyzer.linePath(signal([[100, 0.0001]], 0.05)));
		expect(p.every(([, y]) => y === 80)).toBe(true);
	});
});

describe("analyze", () => {
	it("needs at least 4096 samples", () => {
		expect(Analyzer.analyze(new Float32Array(Analyzer.MIN_SAMPLES - 1), SR)).toBeNull();
		expect(Analyzer.analyze(new Float32Array(Analyzer.MIN_SAMPLES), SR)).not.toBeNull();
	});

	it.each([440, 20, 25, 1000, 19000, 20000])("detects a %s Hz tone within 1 Hz", (frequency) => {
		const result = Analyzer.analyze(signal([[frequency, 0.5]]), SR)!;
		expect(result.found).toBe(true);
		expect(Math.abs(result.freq - frequency)).toBeLessThan(1);
	});

	it("measures level, peak and duration", () => {
		const result = Analyzer.analyze(signal([[440, 0.5]], 2), SR)!;
		expect(result.rms).toBeCloseTo(20 * Math.log10(0.5 / Math.SQRT2), 2);
		expect(result.peak).toBeCloseTo(20 * Math.log10(0.5), 2);
		expect(result.duration).toBe(2);
	});

	it("reports a peak near 0 dBFS for a clipped signal", () => {
		const clipped = signal([[440, 2]]).map((v) => Math.max(-1, Math.min(1, v)));
		expect(Analyzer.analyze(clipped, SR)!.peak).toBeCloseTo(0, 5);
	});

	it("finds no tone in silence", () => {
		const result = Analyzer.analyze(new Float32Array(SR), SR)!;
		expect(result.found).toBe(false);
		expect(result.rms).toBeCloseTo(-100, 5);
		expect(result.peak).toBeCloseTo(-100, 5);
	});

	it("builds the envelope and spectrum graphics", () => {
		const result = Analyzer.analyze(signal([[1000, 0.5]]), SR)!;
		expect(result.envPath).toMatch(/^M0 .*Z$/);
		expect(points(result.envPath)).toHaveLength(1200);
		const spectrum = points(result.specPath);
		expect(spectrum).toHaveLength(152);
		expect(spectrum[0]).toEqual([0, 180]);
		expect(spectrum[151]).toEqual([600, 180]);
		// the highest point of the spectrum sits at the marked fundamental frequency
		const top = spectrum.slice(1, 151).reduce((a, b) => (b[1] < a[1] ? b : a));
		expect(Math.abs(top[0] - result.peakX)).toBeLessThan(6);
		expect(result.peakX).toBeCloseTo(600 * Math.log(1000 / 20) / Math.log(1000), 0);
	});

	it.each([
		["an 18 Hz tone", signal([[18, 0.5]])],
		["a 15 Hz tone", signal([[15, 0.5]])],
		["a 5 Hz tone", signal([[5, 0.5]])],
		["a 21 kHz tone", signal([[21000, 0.5]])],
		["a DC offset", signal([], 1, 0.5)]
	])("finds no tone for %s outside the range", (_name, samples) => {
		// The strongest bin sits at the edge of the search range and the spectrum still rises beyond it.
		const result = Analyzer.analyze(samples, SR)!;
		expect(result.found).toBe(false);
		// no extrapolation: the frequency stays within the search range
		expect(result.freq).toBeGreaterThanOrEqual(20);
		expect(result.freq).toBeLessThanOrEqual(20000);
	});

	it("still finds a tone that is louder than content below 20 Hz", () => {
		const result = Analyzer.analyze(signal([[18, 0.01], [440, 0.5]]), SR)!;
		expect(result.found).toBe(true);
		expect(Math.abs(result.freq - 440)).toBeLessThan(1);
	});
});
