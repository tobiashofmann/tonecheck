const LOCALE = "de-DE";
const MINUS = "−";
const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "H"];

export interface HzParts {
	value: string;
	unit: "Hz" | "kHz";
}

export interface Note {
	name: string;
	cents: string;
}

/**
 * Zahl- und Einheitenformate im deutschen Format, mit typografischem Minus.
 * Bewusst ohne Abhängigkeit zu UI5-Controls.
 */
const formatter = {
	MIN_HZ: 20,
	MAX_HZ: 20000,

	num(v: number, opts?: Intl.NumberFormatOptions): string {
		return v.toLocaleString(LOCALE, opts).replace("-", MINUS);
	},

	signed(v: number, opts?: Intl.NumberFormatOptions): string {
		const s = formatter.num(Math.abs(v), opts);
		return (v < 0 ? MINUS : "+") + s;
	},

	/** 440 → "440 Hz", 1500 → "1,5 kHz" */
	hz(f: number): string {
		const p = formatter.hzParts(f);
		return p.value + " " + p.unit;
	},

	/** Wert und Einheit getrennt, z. B. für die große Anzeige. */
	hzParts(f: number, kHzDigits?: number): HzParts {
		if (f >= 1000) {
			return { value: formatter.num(f / 1000, { maximumFractionDigits: kHzDigits || 2 }), unit: "kHz" };
		}
		return { value: formatter.num(f, { maximumFractionDigits: 1 }), unit: "Hz" };
	},

	/** Rundung: unter 100 Hz auf 0,1 Hz, darüber auf ganze Hz; Grenzen 20–20.000. */
	clampFreq(f: number): number {
		f = Math.min(formatter.MAX_HZ, Math.max(formatter.MIN_HZ, f));
		return f < 100 ? Math.round(f * 10) / 10 : Math.round(f);
	},

	/** Eingabe mit Komma als Dezimaltrenner lesen; NaN bei ungültigem Text. */
	parseDecimal(s: unknown): number {
		const t = String(s == null ? "" : s).trim().replace(/\s/g, "").replace(",", ".");
		return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
	},

	/** Ganzzahl, Tausenderpunkte erlaubt ("19.999"); NaN bei ungültigem Text. */
	parseInteger(s: unknown): number {
		const t = String(s == null ? "" : s).trim().replace(/\./g, "");
		return /^\d+$/.test(t) ? Number(t) : NaN;
	},

	/** Ton nach deutscher Notation, Bezug a¹ = 440 Hz. */
	note(f: number): Note {
		const n = 12 * Math.log2(f / 440) + 69;
		const nr = Math.round(n);
		const cents = Math.round((n - nr) * 100);
		return {
			name: NOTE_NAMES[((nr % 12) + 12) % 12] + (Math.floor(nr / 12) - 1),
			cents: (cents < 0 ? MINUS : "+") + Math.abs(cents) + " Cent"
		};
	},

	/** Wellenlänge in Luft (343 m/s), unter 1 m in cm. */
	wavelength(f: number): string {
		const l = 343 / f;
		return l >= 1
			? formatter.num(l, { maximumFractionDigits: 2 }) + " m"
			: formatter.num(l * 100, { maximumFractionDigits: 1 }) + " cm";
	},

	db(v: number): string {
		if (v <= -99) {
			return MINUS + "∞ dBFS";
		}
		return formatter.num(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " dBFS";
	},

	/** Sekunden: "5 s", "1,2 s", ab 60 s "1:05 min". */
	seconds(v: number): string {
		if (v >= 60) {
			return Math.floor(v / 60) + ":" + String(Math.floor(v % 60)).padStart(2, "0") + " min";
		}
		return formatter.num(v, { maximumFractionDigits: 1 }) + " s";
	},

	/** Position 0…1 auf der logarithmischen Achse 20 Hz – 20 kHz. */
	logPos(f: number): number {
		return Math.log(f / 20) / Math.log(1000);
	},

	/** Umkehrung von logPos. */
	logFreq(p: number): number {
		return 20 * Math.pow(1000, p);
	}
};

export default formatter;
