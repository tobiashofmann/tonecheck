/**
 * Trennfrequenzen der Lautsprecher: Prüfung und Speicherung im localStorage.
 *
 * @packageDocumentation
 */

/** Bauart der Lautsprecher: 2-Wege oder 3-Wege. */
export type Ways = 2 | 3;
/**
 * Trennfrequenz: `sub` = Obergrenze Subwoofer-Bereich, `mid` = Tief-/Mitteltöner (nur 3-Wege),
 * `high` = Übergang zum Hochtöner.
 */
export type XoKey = "sub" | "mid" | "high";
/** Trennfrequenzen in Hz, streng aufsteigend (`sub` kleiner als `mid` kleiner als `high`). */
export type Crossover = Record<XoKey, number>;

/** Schlüssel im localStorage. */
const KEY = "tg-crossover";
/** Standardwerte je Bauart. */
const DEFAULTS: Record<Ways, Crossover> = {
	2: { sub: 40, mid: 250, high: 2500 },
	3: { sub: 40, mid: 250, high: 3000 }
};
/** Kleinste erlaubte Trennfrequenz in Hz. */
const MIN = 20;
/** Größte erlaubte Trennfrequenz in Hz. */
const MAX = 19999;

/**
 * Trennfrequenzen (2-/3-Wege) prüfen und im localStorage halten.
 * Alle Zugriffe auf localStorage laufen in try/catch.
 */
const CrossoverStore = {
	/** Kleinste erlaubte Trennfrequenz in Hz. */
	MIN,
	/** Größte erlaubte Trennfrequenz in Hz. */
	MAX,

	/**
	 * Standardwerte einer Bauart.
	 *
	 * @param ways - Bauart
	 * @returns Kopie der Standardwerte
	 */
	defaults(ways: Ways): Crossover {
		return Object.assign({}, DEFAULTS[ways === 2 ? 2 : 3]);
	},

	/**
	 * Welche Trennfrequenzen bei der Bauart gelten.
	 *
	 * @param ways - Bauart
	 * @returns `sub` und `high`, bei 3-Wege zusätzlich `mid`
	 */
	keys(ways: Ways): XoKey[] {
		return ways === 3 ? ["sub", "mid", "high"] : ["sub", "high"];
	},

	/**
	 * Erlaubter Bereich für eine Trennfrequenz, abhängig von den Nachbarwerten (streng aufsteigend).
	 *
	 * @param key - Trennfrequenz
	 * @param ways - Bauart
	 * @param xo - aktuelle Werte
	 * @returns kleinster und größter erlaubter Wert in Hz
	 */
	bounds(key: XoKey, ways: Ways, xo: Crossover): [number, number] {
		if (key === "sub") {
			return [MIN, (ways === 3 ? xo.mid : xo.high) - 1];
		}
		if (key === "mid") {
			return [xo.sub + 1, xo.high - 1];
		}
		return [(ways === 3 ? xo.mid : xo.sub) + 1, MAX];
	},

	/**
	 * Prüft, ob alle Werte ganzzahlig, im erlaubten Bereich und streng aufsteigend sind.
	 *
	 * @param ways - Bauart
	 * @param xo - zu prüfende Werte
	 * @returns `true`, wenn die Werte gültig sind
	 */
	isValid(ways: Ways, xo: Crossover): boolean {
		const ok = (v: number) => Number.isInteger(v) && v >= MIN && v <= MAX;
		if (!ok(xo.sub) || !ok(xo.high)) {
			return false;
		}
		return ways === 3 ? ok(xo.mid) && xo.sub < xo.mid && xo.mid < xo.high : xo.sub < xo.high;
	},

	/**
	 * Wechsel der Bauart: bei 3-Wege muss der Mitteltöner zwischen den anderen Werten liegen,
	 * sonst gelten die Standardwerte.
	 *
	 * @param ways - neue Bauart
	 * @param xo - bisherige Werte
	 * @returns Werte für die neue Bauart
	 */
	switchWays(ways: Ways, xo: Crossover): Crossover {
		if (ways === 3 && !CrossoverStore.isValid(3, xo)) {
			return CrossoverStore.defaults(3);
		}
		return Object.assign({}, xo);
	},

	/**
	 * Liest Bauart und Trennfrequenzen aus dem localStorage.
	 *
	 * @returns gespeicherte Werte, oder 3-Wege mit Standardwerten, wenn nichts Gültiges gespeichert ist
	 */
	load(): { ways: Ways; xo: Crossover } {
		let saved: { ways?: unknown; xo?: Partial<Crossover> } | null = null;
		try {
			saved = JSON.parse(window.localStorage.getItem(KEY) || "null");
		} catch {
			saved = null;
		}
		if (saved && (saved.ways === 2 || saved.ways === 3) && saved.xo) {
			const xo = Object.assign(CrossoverStore.defaults(saved.ways), saved.xo);
			if (CrossoverStore.isValid(saved.ways, xo)) {
				return { ways: saved.ways, xo };
			}
		}
		return { ways: 3, xo: CrossoverStore.defaults(3) };
	},

	/**
	 * Speichert Bauart und Trennfrequenzen. Ohne verfügbaren Speicher (z. B. privater Modus) gelten
	 * die Werte nur für diese Sitzung.
	 *
	 * @param ways - Bauart
	 * @param xo - Trennfrequenzen
	 */
	save(ways: Ways, xo: Crossover): void {
		try {
			window.localStorage.setItem(KEY, JSON.stringify({ ways, xo: { sub: xo.sub, mid: xo.mid, high: xo.high } }));
		} catch {
			// Speicher nicht verfügbar (z. B. privater Modus): Werte gelten nur für diese Sitzung.
		}
	}
};

export default CrossoverStore;
