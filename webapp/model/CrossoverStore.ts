export type Ways = 2 | 3;
export type XoKey = "sub" | "mid" | "high";
export type Crossover = Record<XoKey, number>;

const KEY = "tg-crossover";
const DEFAULTS: Record<Ways, Crossover> = {
	2: { sub: 40, mid: 250, high: 2500 },
	3: { sub: 40, mid: 250, high: 3000 }
};
const MIN = 20;
const MAX = 19999;

/**
 * Trennfrequenzen (2-/3-Wege) prüfen und im localStorage halten.
 * Alle Zugriffe auf localStorage laufen in try/catch.
 */
const CrossoverStore = {
	MIN,
	MAX,

	defaults(ways: Ways): Crossover {
		return Object.assign({}, DEFAULTS[ways === 2 ? 2 : 3]);
	},

	/** Welche Felder bei der Bauart aktiv sind. */
	keys(ways: Ways): XoKey[] {
		return ways === 3 ? ["sub", "mid", "high"] : ["sub", "high"];
	},

	/** Erlaubter Bereich für ein Feld, abhängig von den Nachbarwerten (streng aufsteigend). */
	bounds(key: XoKey, ways: Ways, xo: Crossover): [number, number] {
		if (key === "sub") {
			return [MIN, (ways === 3 ? xo.mid : xo.high) - 1];
		}
		if (key === "mid") {
			return [xo.sub + 1, xo.high - 1];
		}
		return [(ways === 3 ? xo.mid : xo.sub) + 1, MAX];
	},

	isValid(ways: Ways, xo: Crossover): boolean {
		const ok = (v: number) => Number.isInteger(v) && v >= MIN && v <= MAX;
		if (!ok(xo.sub) || !ok(xo.high)) {
			return false;
		}
		return ways === 3 ? ok(xo.mid) && xo.sub < xo.mid && xo.mid < xo.high : xo.sub < xo.high;
	},

	/** Wechsel der Bauart: bei 3-Wege muss der Mitteltöner zwischen den anderen liegen. */
	switchWays(ways: Ways, xo: Crossover): Crossover {
		if (ways === 3 && !CrossoverStore.isValid(3, xo)) {
			return CrossoverStore.defaults(3);
		}
		return Object.assign({}, xo);
	},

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

	save(ways: Ways, xo: Crossover): void {
		try {
			window.localStorage.setItem(KEY, JSON.stringify({ ways, xo: { sub: xo.sub, mid: xo.mid, high: xo.high } }));
		} catch {
			// Speicher nicht verfügbar (z. B. privater Modus): Werte gelten nur für diese Sitzung.
		}
	}
};

export default CrossoverStore;
