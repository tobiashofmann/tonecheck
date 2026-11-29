// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Takes the screenshots of the project page (public/about/img/) from the built app.
 *
 * Usage: `npm run screenshots` (builds the app first). Needs an installed Google Chrome or Chromium;
 * set CHROME_PATH if it is not in the default location.
 */

import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { preview } from "vite";

/** Target directory of the images. */
const OUT = fileURLToPath(new URL("../public/about/img/", import.meta.url));

/** Usual install locations of Chrome per platform. */
const CHROME_PATHS = {
	darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
	linux: ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"],
	win32: [
		"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
		"C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
	]
};

/** Waits the given milliseconds, e.g. for animations to finish. */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Path of the browser to use: CHROME_PATH, or the first default location that exists. */
function chromePath() {
	const path = process.env.CHROME_PATH ?? CHROME_PATHS[process.platform]?.find((p) => existsSync(p));
	if (!path) {
		throw new Error("Chrome not found. Install it or set CHROME_PATH.");
	}
	return path;
}

/**
 * Replaces the microphone with a 440 Hz sine at about −10 dBFS, so the recording has a clean signal to show.
 * Runs in the page.
 */
function fakeMicrophone() {
	navigator.mediaDevices.getUserMedia = async () => {
		const ctx = new AudioContext();
		const osc = ctx.createOscillator();
		osc.frequency.value = 440;
		const gain = ctx.createGain();
		gain.gain.value = 0.32;
		const destination = ctx.createMediaStreamDestination();
		osc.connect(gain).connect(destination);
		osc.start();
		await ctx.resume();
		return destination.stream;
	};
}

/**
 * Opens the app in English at the given window size.
 *
 * @param browser - puppeteer browser
 * @param url - address of the app
 * @param size - viewport width, height and device scale factor
 * @param errors - collects errors of the page
 * @returns the page
 */
async function openApp(browser, url, size, errors) {
	const page = await browser.newPage();
	page.on("pageerror", (error) => errors.push(error.message));
	await page.setViewport(size);
	await page.evaluateOnNewDocument(fakeMicrophone);
	await page.goto(url + "?sap-ui-language=en", { waitUntil: "networkidle0" });
	await page.waitForSelector("pierce/.tgChannels");
	await sleep(800);
	return page;
}

/**
 * Clicks an element of the app, also inside shadow roots.
 * `$eval` is puppeteer's method: it runs the given function in the page, no code is evaluated from a string.
 */
async function click(page, selector) {
	await page.$eval("pierce/" + selector, (element) => element.click());
	await sleep(150);
}

/** Selects a tab by its position (0 = generator). The tab strip needs a real mouse click. */
async function selectTab(page, index) {
	await page.evaluate(() => scrollTo(0, 0));
	const [x, y] = await page.evaluate((i) => {
		const tab = [...document.querySelector("ui5-tabcontainer").shadowRoot.querySelectorAll("[role='tab']")][i];
		const r = tab.getBoundingClientRect();
		return [r.x + r.width / 2, r.y + r.height / 2];
	}, index);
	await page.mouse.click(x, y);
	await sleep(600);
}

/** Rates all twelve frequencies of the selected ear: the first `heard` as heard, the rest as not heard. */
async function rateEar(page, heard) {
	for (let i = 0; i < 12; i++) {
		await click(page, i < heard ? "#heard" : "#notHeard");
	}
}

/** Saves the visible part of the page as WebP image, without focus marks or hover effects. */
async function capture(page, name) {
	await page.evaluate(() => {
		document.activeElement?.blur();
		scrollTo(0, 0);
	});
	await page.mouse.move(0, 0);
	await sleep(400);
	await page.screenshot({ path: `${OUT}${name}.webp`, type: "webp", quality: 86 });
	console.log(`  ${name}.webp`);
}

/**
 * Takes all screenshots. The sizes must match the `width` and `height` of the images in
 * public/about/index.html (viewport × scale factor).
 */
async function takeScreenshots(browser, url, errors) {
	// Desktop
	const desktop = await openApp(browser, url, { width: 1280, height: 860, deviceScaleFactor: 1.5 }, errors);
	await click(desktop, "#genPlay");
	await capture(desktop, "generator");
	await click(desktop, "#stopAll");
	await selectTab(desktop, 1);
	await click(desktop, "[data-freq='40']");
	await capture(desktop, "subwoofer");
	await selectTab(desktop, 2);
	await click(desktop, "#ear ui5-segmented-button-item[data-key='L']");
	await rateEar(desktop, 10);
	await click(desktop, "#ear ui5-segmented-button-item[data-key='R']");
	await rateEar(desktop, 9);
	await capture(desktop, "hearing-test");
	await selectTab(desktop, 3);
	await click(desktop, "#duration ui5-segmented-button-item[data-key='2']");
	await click(desktop, "#recButton");
	await sleep(3800);
	const result = await desktop.evaluate(() => {
		const { resFreq, resUnit, tag } = window.tonecheckView.rec;
		return `${resFreq} ${resUnit}, ${tag.text}`;
	});
	// The page describes this image as the analysis of a 440 Hz test signal.
	if (result !== "440.0 Hz, Level OK") {
		throw new Error(`Unexpected recording result: ${result}`);
	}
	await capture(desktop, "recording");
	await desktop.close();

	// Tablet
	const tablet = await openApp(browser, url, { width: 768, height: 1024, deviceScaleFactor: 1.25 }, errors);
	await selectTab(tablet, 2);
	await rateEar(tablet, 10);
	await capture(tablet, "tablet");
	await tablet.close();

	// Smartphone
	const phone = await openApp(browser, url, { width: 390, height: 780, deviceScaleFactor: 2 }, errors);
	await capture(phone, "phone");
	await phone.close();
}

const executablePath = chromePath();
const server = await preview({ preview: { port: 4180, strictPort: false, open: false } });
let browser;
try {
	browser = await puppeteer.launch({
		executablePath,
		headless: true,
		args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--hide-scrollbars"]
	});
	const errors = [];
	await takeScreenshots(browser, server.resolvedUrls.local[0], errors);
	if (errors.length) {
		throw new Error("Errors in the app:\n" + errors.join("\n"));
	}
} finally {
	await browser?.close();
	await server.close();
}
