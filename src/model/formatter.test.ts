// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

import { beforeEach, describe, expect, it } from "vitest";
import fmt from "./formatter";

const NOTES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

/** Grouping separator of a locale, taken from the runtime because ICU versions differ. */
const groupOf = (locale: string): string =>
	new Intl.NumberFormat(locale).formatToParts(10000).find((p) => p.type === "group")!.value;

beforeEach(() => {
	fmt.configure({ locale: "en", noteNames: NOTES, cent: "cents" });
});

describe("numbers", () => {
	it("formats in the configured language", () => {
		expect(fmt.num(12345.5)).toBe("12,345.5");
		fmt.configure({ locale: "de" });
		expect(fmt.num(12345.5)).toBe("12.345,5");
	});

	it("uses a typographic minus", () => {
		expect(fmt.num(-3)).toBe("−3");
	});

	it("always shows a sign with signed()", () => {
		expect(fmt.signed(2)).toBe("+2");
		expect(fmt.signed(0)).toBe("+0");
		expect(fmt.signed(-2.5)).toBe("−2.5");
	});
});

describe("frequencies", () => {
	it("switches to kHz from 1000 Hz", () => {
		expect(fmt.hz(440)).toBe("440 Hz");
		expect(fmt.hz(999.5)).toBe("999.5 Hz");
		expect(fmt.hz(1000)).toBe("1 kHz");
		expect(fmt.hz(1500)).toBe("1.5 kHz");
	});

	it("splits value and unit with selectable kHz digits", () => {
		expect(fmt.hzParts(1234.567)).toEqual({ value: "1.23", unit: "kHz" });
		expect(fmt.hzParts(1234.567, 3)).toEqual({ value: "1.235", unit: "kHz" });
		expect(fmt.hzParts(31.55)).toEqual({ value: "31.6", unit: "Hz" });
	});

	it.each([
		[5, 20], [20, 20], [30000, 20000], [20000, 20000],
		[55.57, 55.6], [99.96, 100], [440.4, 440], [440.5, 441]
	])("limits and rounds %s Hz to %s Hz", (input, expected) => {
		expect(fmt.clampFreq(input)).toBe(expected);
	});

	it("maps frequencies to the logarithmic axis and back", () => {
		expect(fmt.logPos(20)).toBe(0);
		expect(fmt.logPos(20000)).toBeCloseTo(1, 12);
		expect(fmt.logFreq(0.5)).toBeCloseTo(Math.sqrt(20 * 20000), 9);
		expect(fmt.logFreq(fmt.logPos(440))).toBeCloseTo(440, 9);
	});
});

describe("parsing", () => {
	it.each([
		["440", 440], ["440,5", 440.5], ["440.5", 440.5], [" 1 000 ", 1000]
	])("reads the decimal number %j", (input, expected) => {
		expect(fmt.parseDecimal(input)).toBe(expected);
	});

	it.each(["", "abc", "-5", "1.2.3", "5 Hz", null, undefined])("rejects %j as a decimal number", (input) => {
		expect(fmt.parseDecimal(input)).toBeNaN();
	});

	it.each(["en", "de", "fr", "pt-PT"])("reads integers with the grouping separator of %s", (locale) => {
		fmt.configure({ locale });
		expect(fmt.parseInteger(`19${groupOf(locale)}999`)).toBe(19999);
		expect(fmt.parseInteger("19 999")).toBe(19999);
		expect(fmt.parseInteger("19999")).toBe(19999);
	});

	it("rejects a decimal part as an integer", () => {
		expect(fmt.parseInteger("12.5")).toBeNaN();
		fmt.configure({ locale: "de" });
		expect(fmt.parseInteger("12,5")).toBeNaN();
		expect(fmt.parseInteger(null)).toBeNaN();
	});
});

describe("notes", () => {
	it("names concert pitch A4", () => {
		expect(fmt.note(440)).toEqual({ name: "A4", cents: "+0 cents" });
	});

	it("uses scientific octave numbers and sharps", () => {
		expect(fmt.note(466.16).name).toBe("A♯4");
		expect(fmt.note(261.63).name).toBe("C4");
		expect(fmt.note(20).name).toBe("D♯0");
	});

	it("shows a negative deviation with a typographic minus", () => {
		expect(fmt.note(435).cents).toBe("−20 cents");
	});

	it("takes note names and cent unit from the configuration", () => {
		fmt.configure({ noteNames: ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"], cent: "Cent" });
		expect(fmt.note(440)).toEqual({ name: "La4", cents: "+0 Cent" });
	});

	it("ignores an incomplete list of note names", () => {
		fmt.configure({ noteNames: ["X"] });
		expect(fmt.note(440).name).toBe("A4");
	});
});

describe("units", () => {
	it("shows the wavelength in m or cm", () => {
		expect(fmt.wavelength(100)).toBe("3.43 m");
		expect(fmt.wavelength(343)).toBe("1 m");
		expect(fmt.wavelength(440)).toBe("78 cm");
	});

	it("formats levels and shows silence as minus infinity", () => {
		expect(fmt.db(-12.34)).toBe("−12.3 dBFS");
		expect(fmt.db(0)).toBe("0.0 dBFS");
		expect(fmt.db(-99)).toBe("−∞ dBFS");
		expect(fmt.db(-100)).toBe("−∞ dBFS");
	});

	it("formats durations, from one minute as m:ss", () => {
		expect(fmt.seconds(5)).toBe("5 s");
		expect(fmt.seconds(1.23)).toBe("1.2 s");
		expect(fmt.seconds(60)).toBe("1:00 min");
		expect(fmt.seconds(65.9)).toBe("1:05 min");
	});
});
