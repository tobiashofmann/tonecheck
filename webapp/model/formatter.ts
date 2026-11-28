/**
 * Zahl- und Einheitenformate in der Sprache der Oberfläche (ohne UI5-Abhängigkeit).
 *
 * @packageDocumentation
 */

/** Typografisches Minuszeichen (U+2212). */
const MINUS = "−";

/** Sprachabhängige Einstellungen, gesetzt über {@link formatter.configure}. */
const cfg = {
	locale: "en",
	noteNames: ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"],
	cent: "cents",
	group: ","
};

/** Einstellungen für {@link formatter.configure}; fehlende Felder bleiben unverändert. */
export interface FormatterConfig {
	/** BCP-47-Sprachcode, z. B. `de` oder `pt-BR` */
	locale?: string;
	/** zwölf Notennamen ab C */
	noteNames?: string[];
	/** Einheit der Tonhöhenabweichung, z. B. "Cent" */
	cent?: string;
}

/** Frequenz getrennt nach Wert und Einheit. */
export interface HzParts {
	/** formatierter Zahlenwert */
	value: string;
	/** Einheit */
	unit: "Hz" | "kHz";
}

/** Ton zu einer Frequenz. */
export interface Note {
	/** Notenname mit Oktave, z. B. „A4“ */
	name: string;
	/** Abweichung, z. B. „+3 Cent“ */
	cents: string;
}

/**
 * Zahl- und Einheitenformate in der Sprache der Oberfläche, mit typografischem Minus.
 * Bewusst ohne Abhängigkeit zu UI5; die Sprache kommt über {@link formatter.configure}.
 */
const formatter = {
	/** Untere Grenze des Frequenzbereichs in Hz. */
	MIN_HZ: 20,
	/** Obere Grenze des Frequenzbereichs in Hz. */
	MAX_HZ: 20000,

	/**
	 * Stellt Sprache, Notennamen und Cent-Einheit ein.
	 *
	 * @param c - neue Einstellungen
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
	 * Formatiert eine Zahl in der eingestellten Sprache, mit typografischem Minus.
	 *
	 * @param v - Zahl
	 * @param opts - Optionen von `Intl.NumberFormat`, z. B. Nachkommastellen
	 * @returns formatierte Zahl
	 */
	num(v: number, opts?: Intl.NumberFormatOptions): string {
		return v.toLocaleString(cfg.locale, opts).replace("-", MINUS);
	},

	/**
	 * Formatiert eine Zahl immer mit Vorzeichen (+ oder −).
	 *
	 * @param v - Zahl
	 * @param opts - Optionen von `Intl.NumberFormat`
	 * @returns formatierte Zahl mit Vorzeichen
	 */
	signed(v: number, opts?: Intl.NumberFormatOptions): string {
		const s = formatter.num(Math.abs(v), opts);
		return (v < 0 ? MINUS : "+") + s;
	},

	/**
	 * Frequenz mit Einheit, z. B. 440 → „440 Hz“, 1500 → „1,5 kHz“.
	 *
	 * @param f - Frequenz in Hz
	 * @returns formatierte Frequenz
	 */
	hz(f: number): string {
		const p = formatter.hzParts(f);
		return p.value + " " + p.unit;
	},

	/**
	 * Frequenz getrennt nach Wert und Einheit, z. B. für die große Anzeige.
	 *
	 * @param f - Frequenz in Hz
	 * @param kHzDigits - Nachkommastellen in kHz (Standard 2)
	 * @returns Wert und Einheit
	 */
	hzParts(f: number, kHzDigits?: number): HzParts {
		if (f >= 1000) {
			return { value: formatter.num(f / 1000, { maximumFractionDigits: kHzDigits || 2 }), unit: "kHz" };
		}
		return { value: formatter.num(f, { maximumFractionDigits: 1 }), unit: "Hz" };
	},

	/**
	 * Begrenzt auf 20 Hz – 20 kHz und rundet: unter 100 Hz auf 0,1 Hz, darüber auf ganze Hz.
	 *
	 * @param f - Frequenz in Hz
	 * @returns begrenzte und gerundete Frequenz
	 */
	clampFreq(f: number): number {
		f = Math.min(formatter.MAX_HZ, Math.max(formatter.MIN_HZ, f));
		return f < 100 ? Math.round(f * 10) / 10 : Math.round(f);
	},

	/**
	 * Liest eine Dezimalzahl; Komma und Punkt gelten als Dezimaltrennzeichen.
	 *
	 * @param s - Eingabe
	 * @returns Zahl, oder `NaN` bei ungültigem Text
	 */
	parseDecimal(s: unknown): number {
		const t = String(s == null ? "" : s).trim().replace(/\s/g, "").replace(",", ".");
		return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
	},

	/**
	 * Liest eine Ganzzahl; das Tausendertrennzeichen der Sprache und Leerzeichen sind erlaubt
	 * („19.999“, „19,999“, „19 999“).
	 *
	 * @param s - Eingabe
	 * @returns Zahl, oder `NaN` bei ungültigem Text
	 */
	parseInteger(s: unknown): number {
		let t = String(s == null ? "" : s).replace(/[\s\u00a0\u202f]/g, "");
		if (cfg.group.trim()) {
			t = t.split(cfg.group).join("");
		}
		return /^\d+$/.test(t) ? Number(t) : NaN;
	},

	/**
	 * Ton zu einer Frequenz, mit Notennamen der Sprache und wissenschaftlicher Oktavzählung (A4 = 440 Hz).
	 *
	 * @param f - Frequenz in Hz
	 * @returns Notenname mit Oktave und Abweichung in Cent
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
	 * Wellenlänge in Luft (343 m/s); unter 1 m in cm.
	 *
	 * @param f - Frequenz in Hz
	 * @returns formatierte Wellenlänge
	 */
	wavelength(f: number): string {
		const l = 343 / f;
		return l >= 1
			? formatter.num(l, { maximumFractionDigits: 2 }) + " m"
			: formatter.num(l * 100, { maximumFractionDigits: 1 }) + " cm";
	},

	/**
	 * Pegel in dBFS mit einer Nachkommastelle; ab −99 dB „−∞ dBFS“.
	 *
	 * @param v - Pegel in dBFS
	 * @returns formatierter Pegel
	 */
	db(v: number): string {
		if (v <= -99) {
			return MINUS + "∞ dBFS";
		}
		return formatter.num(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " dBFS";
	},

	/**
	 * Dauer: „5 s“, „1,2 s“, ab 60 s „1:05 min“.
	 *
	 * @param v - Dauer in Sekunden
	 * @returns formatierte Dauer
	 */
	seconds(v: number): string {
		if (v >= 60) {
			return Math.floor(v / 60) + ":" + String(Math.floor(v % 60)).padStart(2, "0") + " min";
		}
		return formatter.num(v, { maximumFractionDigits: 1 }) + " s";
	},

	/**
	 * Position auf der logarithmischen Achse 20 Hz – 20 kHz.
	 *
	 * @param f - Frequenz in Hz
	 * @returns Position 0…1
	 */
	logPos(f: number): number {
		return Math.log(f / 20) / Math.log(1000);
	},

	/**
	 * Umkehrung von {@link formatter.logPos}.
	 *
	 * @param p - Position 0…1
	 * @returns Frequenz in Hz
	 */
	logFreq(p: number): number {
		return 20 * Math.pow(1000, p);
	}
};

export default formatter;
