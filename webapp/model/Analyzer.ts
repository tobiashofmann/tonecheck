/**
 * Auswertung einer Aufnahme: Pegel, Grundfrequenz und SVG-Grafiken.
 *
 * @packageDocumentation
 */

/** Breite der SVG-Zeichenfläche (viewBox). */
const W = 600;
/** Mittellinie der Wellenform (viewBox-Höhe 160). */
const WAVE_MID = 80;
/** Ausschlag der Wellenform bei Vollaussteuerung. */
const WAVE_AMP = 70;
/** Höhe der Spektrum-Fläche (viewBox), entspricht 0 … −100 dB. */
const SPEC_H = 180;
/** Zahl der logarithmischen Bänder im Spektrum. */
const BANDS = 150;

/**
 * Radix-2-FFT, rechnet in place.
 *
 * @param re - Realteil; Länge muss eine Zweierpotenz sein
 * @param im - Imaginärteil, gleiche Länge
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
 * Pegel in dBFS, Untergrenze 1e-5 (−100 dB).
 *
 * @param v - Amplitude 0…1
 * @returns Pegel in dBFS
 */
const dbfs = (v: number): number => 20 * Math.log10(Math.max(v, 1e-5));

/** Ergebnis von {@link Analyzer.analyze}. */
export interface AnalysisResult {
	/** Ton erkannt (Spitze im Spektrum über −70 dB) */
	found: boolean;
	/** Grundfrequenz in Hz (parabolisch interpoliert) */
	freq: number;
	/** RMS-Pegel der ganzen Aufnahme in dBFS */
	rms: number;
	/** Spitzenpegel in dBFS */
	peak: number;
	/** Dauer in Sekunden */
	duration: number;
	/** SVG-Pfad der Hüllkurve (viewBox 600 × 160) */
	envPath: string;
	/** SVG-Pfad des Spektrums (viewBox 600 × 180) */
	specPath: string;
	/** x-Position der Grundfrequenz im Spektrum (0…600) */
	peakX: number;
}

/**
 * Auswertung einer Aufnahme: Pegel, Grundfrequenz und Grafiken (SVG-Pfade).
 * Ohne Abhängigkeit zu UI5-Controls.
 */
const Analyzer = {
	/** Mindestlänge einer auswertbaren Aufnahme in Samples. */
	MIN_SAMPLES: 4096,
	/** Radix-2-FFT (in place), siehe Funktion `fft` in diesem Modul. */
	fft,

	/**
	 * Live-Oszilloskop: Linie über den Puffer, automatisch auf die Spitze skaliert.
	 *
	 * @param buf - Samples des aktuellen Fensters
	 * @returns SVG-Pfad (viewBox 600 × 160)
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
	 * Wertet eine Aufnahme aus: RMS und Spitze, Hüllkurve, FFT (Hann-Fenster, Ausschnitt aus der Mitte),
	 * Grundfrequenz und Spektrum in 150 logarithmischen Bändern.
	 *
	 * @param x - Samples (Mono)
	 * @param sr - Abtastrate in Hz
	 * @returns Ergebnis, oder `null`, wenn die Aufnahme zu kurz ist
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

		// Hüllkurve: 600 Spalten Min/Max, auf die Spitze normalisiert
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

		// FFT über einen Ausschnitt aus der Mitte, Hann-Fenster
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

		// Grundfrequenz: Maximum 20 Hz – 20 kHz, parabolische Interpolation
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
		const p = den ? 0.5 * (a - c) / den : 0;
		const freq = (kp + p) * sr / N;
		const found = b > -70;

		// Spektrum: 150 logarithmische Bänder, je Band der Höchstwert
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
