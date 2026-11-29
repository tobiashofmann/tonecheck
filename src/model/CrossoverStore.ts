// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Crossover frequencies of the speakers: validation and storage in localStorage.
 *
 * @packageDocumentation
 */

/** Speaker design: 2-way or 3-way. */
export type Ways = 2 | 3;
/**
 * Crossover frequency: `sub` = upper limit of the subwoofer range, `mid` = woofer/midrange (3-way only),
 * `high` = transition to the tweeter.
 */
export type XoKey = "sub" | "mid" | "high";
/** Crossover frequencies in Hz, strictly ascending (`sub` below `mid` below `high`). */
export type Crossover = Record<XoKey, number>;

/** Key in localStorage. */
const KEY = "tg-crossover";
/** Default values per design. */
const DEFAULTS: Record<Ways, Crossover> = {
	2: { sub: 40, mid: 250, high: 2500 },
	3: { sub: 40, mid: 250, high: 3000 }
};
/** Smallest allowed crossover frequency in Hz. */
const MIN = 20;
/** Largest allowed crossover frequency in Hz. */
const MAX = 19999;

/**
 * Validates crossover frequencies (2-/3-way) and keeps them in localStorage.
 * All localStorage access is wrapped in try/catch.
 */
const CrossoverStore = {
	/** Smallest allowed crossover frequency in Hz. */
	MIN,
	/** Largest allowed crossover frequency in Hz. */
	MAX,

	/**
	 * Default values of a design.
	 *
	 * @param ways - design
	 * @returns copy of the default values
	 */
	defaults(ways: Ways): Crossover {
		return Object.assign({}, DEFAULTS[ways === 2 ? 2 : 3]);
	},

	/**
	 * Which crossover frequencies apply to the design.
	 *
	 * @param ways - design
	 * @returns `sub` and `high`, plus `mid` for 3-way
	 */
	keys(ways: Ways): XoKey[] {
		return ways === 3 ? ["sub", "mid", "high"] : ["sub", "high"];
	},

	/**
	 * Allowed range for a crossover frequency, depending on the neighboring values (strictly ascending).
	 *
	 * @param key - crossover frequency
	 * @param ways - design
	 * @param xo - current values
	 * @returns smallest and largest allowed value in Hz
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
	 * Checks that all values are integers, within the allowed range and strictly ascending.
	 *
	 * @param ways - design
	 * @param xo - values to check
	 * @returns `true` if the values are valid
	 */
	isValid(ways: Ways, xo: Crossover): boolean {
		const ok = (v: number) => Number.isInteger(v) && v >= MIN && v <= MAX;
		if (!ok(xo.sub) || !ok(xo.high)) {
			return false;
		}
		return ways === 3 ? ok(xo.mid) && xo.sub < xo.mid && xo.mid < xo.high : xo.sub < xo.high;
	},

	/**
	 * Change of design: for 3-way the midrange value must lie between the others,
	 * otherwise the defaults apply.
	 *
	 * @param ways - new design
	 * @param xo - previous values
	 * @returns values for the new design
	 */
	switchWays(ways: Ways, xo: Crossover): Crossover {
		if (ways === 3 && !CrossoverStore.isValid(3, xo)) {
			return CrossoverStore.defaults(3);
		}
		return Object.assign({}, xo);
	},

	/**
	 * Reads design and crossover frequencies from localStorage.
	 *
	 * @returns stored values, or 3-way with defaults if nothing valid is stored
	 */
	load(): { ways: Ways; xo: Crossover } {
		let saved: { ways?: unknown; xo?: Partial<Crossover> } | null;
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
	 * Stores design and crossover frequencies. Without available storage (e.g. private mode) the values
	 * only apply to the current session.
	 *
	 * @param ways - design
	 * @param xo - crossover frequencies
	 */
	save(ways: Ways, xo: Crossover): void {
		try {
			window.localStorage.setItem(KEY, JSON.stringify({ ways, xo: { sub: xo.sub, mid: xo.mid, high: xo.high } }));
		} catch {
			// Storage not available (e.g. private mode): values only apply to this session.
		}
	}
};

export default CrossoverStore;
