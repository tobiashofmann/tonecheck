// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Number and unit formats in the UI language (no UI5 dependency).
 *
 * @packageDocumentation
 */

/** Typographic minus sign (U+2212). */
const MINUS = "−";

/** Language-dependent settings, set via {@link formatter.configure}. */
const cfg = {
	locale: "en",
	noteNames: ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"],
	cent: "cents",
	group: ","
};

/** Settings for {@link formatter.configure}; missing fields stay unchanged. */
export interface FormatterConfig {
	/** BCP 47 language tag, e.g. `de` or `pt-BR` */
	locale?: string;
	/** Twelve note names starting at C */
	noteNames?: string[];
	/** Unit of the pitch deviation, e.g. “cents” */
	cent?: string;
}

/** Frequency split into value and unit. */
export interface HzParts {
	/** Formatted value */
	value: string;
	/** Unit */
	unit: "Hz" | "kHz";
}

/** Note of a frequency. */
export interface Note {
	/** Note name with octave, e.g. “A4” */
	name: string;
	/** Deviation, e.g. “+3 cents” */
	cents: string;
}

/**
 * Number and unit formats in the UI language, with a typographic minus.
 * Deliberately without UI5 dependencies; the language is set via {@link formatter.configure}.
 */
const formatter = {
	/** Lower limit of the frequency range in Hz. */
	MIN_HZ: 20,
	/** Upper limit of the frequency range in Hz. */
	MAX_HZ: 20000,

	/**
	 * Sets language, note names and cent unit.
	 *
	 * @param c - new settings
	 */
	configure(c: FormatterConfig): void {
		if (c.locale) {
			cfg.locale = c.locale;
			const parts = new Intl.NumberFormat(c.locale).formatToParts(10000);
			cfg.group = parts.find((p) => p.type === "group")?.value ?? "";
		}
		if (c.noteNames && c.noteNames.length === 12) {
			cfg.noteNames = c.noteNames;
		}
		if (c.cent) {
			cfg.cent = c.cent;
		}
	},

	/**
	 * Formats a number in the configured language, with a typographic minus.
	 *
	 * @param v - number
	 * @param opts - options of `Intl.NumberFormat`, e.g. fraction digits
	 * @returns formatted number
	 */
	num(v: number, opts?: Intl.NumberFormatOptions): string {
		return v.toLocaleString(cfg.locale, opts).replace("-", MINUS);
	},

	/**
	 * Formats a number always with a sign (+ or −).
	 *
	 * @param v - number
	 * @param opts - options of `Intl.NumberFormat`
	 * @returns formatted number with sign
	 */
	signed(v: number, opts?: Intl.NumberFormatOptions): string {
		const s = formatter.num(Math.abs(v), opts);
		return (v < 0 ? MINUS : "+") + s;
	},

	/**
	 * Frequency with unit, e.g. 440 → “440 Hz”, 1500 → “1.5 kHz” (in English).
	 *
	 * @param f - frequency in Hz
	 * @returns formatted frequency
	 */
	hz(f: number): string {
		const p = formatter.hzParts(f);
		return p.value + " " + p.unit;
	},

	/**
	 * Frequency split into value and unit, e.g. for the large display.
	 *
	 * @param f - frequency in Hz
	 * @param kHzDigits - fraction digits in kHz (default 2)
	 * @returns value and unit
	 */
	hzParts(f: number, kHzDigits?: number): HzParts {
		if (f >= 1000) {
			return { value: formatter.num(f / 1000, { maximumFractionDigits: kHzDigits || 2 }), unit: "kHz" };
		}
		return { value: formatter.num(f, { maximumFractionDigits: 1 }), unit: "Hz" };
	},

	/**
	 * Limits to 20 Hz – 20 kHz and rounds: below 100 Hz to 0.1 Hz, above to whole Hz.
	 *
	 * @param f - frequency in Hz
	 * @returns limited and rounded frequency
	 */
	clampFreq(f: number): number {
		f = Math.min(formatter.MAX_HZ, Math.max(formatter.MIN_HZ, f));
		return f < 100 ? Math.round(f * 10) / 10 : Math.round(f);
	},

	/**
	 * Parses a decimal number; both comma and period are accepted as decimal separator.
	 *
	 * @param s - input
	 * @returns number, or `NaN` for invalid text
	 */
	parseDecimal(s: unknown): number {
		const t = String(s == null ? "" : s).trim().replace(/\s/g, "").replace(",", ".");
		return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
	},

	/**
	 * Parses an integer; the language’s grouping separator and spaces are allowed
	 * (“19.999”, “19,999”, “19 999”).
	 *
	 * @param s - input
	 * @returns number, or `NaN` for invalid text
	 */
	parseInteger(s: unknown): number {
		let t = String(s == null ? "" : s).replace(/[\s\u00a0\u202f]/g, "");
		if (cfg.group.trim()) {
			t = t.split(cfg.group).join("");
		}
		return /^\d+$/.test(t) ? Number(t) : NaN;
	},

	/**
	 * Note of a frequency, with note names of the language and scientific octave numbering (A4 = 440 Hz).
	 *
	 * @param f - frequency in Hz
	 * @returns note name with octave and deviation in cents
	 */
	note(f: number): Note {
		const n = 12 * Math.log2(f / 440) + 69;
		const nr = Math.round(n);
		const cents = Math.round((n - nr) * 100);
		return {
			name: cfg.noteNames[((nr % 12) + 12) % 12] + (Math.floor(nr / 12) - 1),
			cents: (cents < 0 ? MINUS : "+") + Math.abs(cents) + " " + cfg.cent
		};
	},

	/**
	 * Wavelength in air (343 m/s); below 1 m in cm.
	 *
	 * @param f - frequency in Hz
	 * @returns formatted wavelength
	 */
	wavelength(f: number): string {
		const l = 343 / f;
		return l >= 1
			? formatter.num(l, { maximumFractionDigits: 2 }) + " m"
			: formatter.num(l * 100, { maximumFractionDigits: 1 }) + " cm";
	},

	/**
	 * Level in dBFS with one fraction digit; from −99 dB “−∞ dBFS”.
	 *
	 * @param v - level in dBFS
	 * @returns formatted level
	 */
	db(v: number): string {
		if (v <= -99) {
			return MINUS + "∞ dBFS";
		}
		return formatter.num(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " dBFS";
	},

	/**
	 * Duration: “5 s”, “1.2 s”, from 60 s “1:05 min”.
	 *
	 * @param v - duration in seconds
	 * @returns formatted duration
	 */
	seconds(v: number): string {
		if (v >= 60) {
			return Math.floor(v / 60) + ":" + String(Math.floor(v % 60)).padStart(2, "0") + " min";
		}
		return formatter.num(v, { maximumFractionDigits: 1 }) + " s";
	},

	/**
	 * Position on the logarithmic axis 20 Hz – 20 kHz.
	 *
	 * @param f - frequency in Hz
	 * @returns position 0…1
	 */
	logPos(f: number): number {
		return Math.log(f / 20) / Math.log(1000);
	},

	/**
	 * Inverse of {@link formatter.logPos}.
	 *
	 * @param p - position 0…1
	 * @returns frequency in Hz
	 */
	logFreq(p: number): number {
		return 20 * Math.pow(1000, p);
	}
};

export default formatter;
