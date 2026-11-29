// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import store from "./CrossoverStore";

const KEY = "tg-crossover";
const stored = (value: unknown): void => window.localStorage.setItem(KEY, JSON.stringify(value));
const DEFAULT_STATE = { ways: 3, xo: { sub: 40, mid: 250, high: 3000 } };

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("defaults and fields", () => {
	it("returns a copy of the defaults", () => {
		const first = store.defaults(2);
		first.sub = 999;
		expect(store.defaults(2)).toEqual({ sub: 40, mid: 250, high: 2500 });
		expect(store.defaults(3)).toEqual({ sub: 40, mid: 250, high: 3000 });
	});

	it("uses the midrange frequency only for 3-way speakers", () => {
		expect(store.keys(2)).toEqual(["sub", "high"]);
		expect(store.keys(3)).toEqual(["sub", "mid", "high"]);
	});
});

describe("bounds", () => {
	const xo = { sub: 50, mid: 300, high: 3000 };

	it("keeps 3-way values strictly ascending", () => {
		expect(store.bounds("sub", 3, xo)).toEqual([20, 299]);
		expect(store.bounds("mid", 3, xo)).toEqual([51, 2999]);
		expect(store.bounds("high", 3, xo)).toEqual([301, 19999]);
	});

	it("ignores the midrange value for 2-way speakers", () => {
		expect(store.bounds("sub", 2, xo)).toEqual([20, 2999]);
		expect(store.bounds("high", 2, xo)).toEqual([51, 19999]);
	});
});

describe("isValid", () => {
	it("accepts ascending integers within the range", () => {
		expect(store.isValid(3, { sub: 20, mid: 21, high: 19999 })).toBe(true);
		expect(store.isValid(2, { sub: 40, mid: 0, high: 2500 })).toBe(true);
	});

	it.each([
		["not an integer", { sub: 40.5, mid: 250, high: 3000 }],
		["below 20 Hz", { sub: 19, mid: 250, high: 3000 }],
		["above 19999 Hz", { sub: 40, mid: 250, high: 20000 }],
		["midrange not above sub", { sub: 250, mid: 250, high: 3000 }],
		["high not above midrange", { sub: 40, mid: 3000, high: 3000 }],
		["midrange not an integer", { sub: 40, mid: NaN, high: 3000 }]
	])("rejects values that are %s", (_name, xo) => {
		expect(store.isValid(3, xo)).toBe(false);
	});

	it("requires high above sub for 2-way speakers", () => {
		expect(store.isValid(2, { sub: 100, mid: 0, high: 100 })).toBe(false);
	});
});

describe("switchWays", () => {
	it("keeps the values if they fit the new design", () => {
		const xo = { sub: 40, mid: 250, high: 2500 };
		const result = store.switchWays(3, xo);
		expect(result).toEqual(xo);
		expect(result).not.toBe(xo);
	});

	it("falls back to the defaults if the midrange value does not fit", () => {
		expect(store.switchWays(3, { sub: 300, mid: 250, high: 2500 })).toEqual(store.defaults(3));
	});

	it("never changes values when switching to 2-way", () => {
		expect(store.switchWays(2, { sub: 300, mid: 250, high: 2500 })).toEqual({ sub: 300, mid: 250, high: 2500 });
	});
});

describe("persistence", () => {
	it("returns the 3-way defaults if nothing is stored", () => {
		expect(store.load()).toEqual(DEFAULT_STATE);
	});

	it("loads what was saved", () => {
		store.save(2, { sub: 60, mid: 250, high: 1800 });
		expect(JSON.parse(window.localStorage.getItem(KEY)!)).toEqual({ ways: 2, xo: { sub: 60, mid: 250, high: 1800 } });
		expect(store.load()).toEqual({ ways: 2, xo: { sub: 60, mid: 250, high: 1800 } });
	});

	it("completes missing values with the defaults", () => {
		stored({ ways: 2, xo: { sub: 80 } });
		expect(store.load()).toEqual({ ways: 2, xo: { sub: 80, mid: 250, high: 2500 } });
	});

	it.each([
		["an unknown design", { ways: 4, xo: { sub: 40 } }],
		["no frequencies", { ways: 3 }],
		["invalid frequencies", { ways: 3, xo: { sub: 5000 } }],
		["null", null]
	])("ignores stored data with %s", (_name, value) => {
		stored(value);
		expect(store.load()).toEqual(DEFAULT_STATE);
	});

	it("ignores corrupt JSON", () => {
		window.localStorage.setItem(KEY, "{oops");
		expect(store.load()).toEqual(DEFAULT_STATE);
	});

	it("keeps working if the storage cannot be written", () => {
		const setItem = vi.spyOn(window.localStorage, "setItem").mockImplementation(() => {
			throw new Error("quota");
		});
		expect(() => store.save(3, store.defaults(3))).not.toThrow();
		expect(setItem).toHaveBeenCalled();
	});
});
