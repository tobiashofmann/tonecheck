// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Puts the quality reports next to the "Code QA" page in the build output (dist/about/qa/).
 *
 * Part of `npm run qa`, which first creates the reports. Needs the results of `npm test` and the output of
 * `npm run build`; the API documentation is written to dist/about/qa/api/ by TypeDoc before this script runs.
 */

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** Absolute path of a file in the project. */
const root = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

/** Directory of the Code QA page in the build output. */
const QA = root("dist/about/qa");

/** Reports to publish: source in the project, target below the QA directory, and the command that creates it. */
const ARTIFACTS = [
	{ from: "coverage", to: "coverage", command: "npm test" },
	{ from: "reports/junit/junit.xml", to: "junit.xml", command: "npm test" },
	{ from: "reports/ctrf-report.json", to: "ctrf-report.json", command: "npm run ctrf" },
	{ from: "reports/allure", to: "allure", command: "npm run allure" },
	{ from: "sbom.cdx.json", to: "sbom/sbom.cdx.json", command: "npm run sbom" }
];

/** Tracking code that must never be published (the app and its pages load nothing from third parties). */
const TRACKING = /googletagmanager|google-analytics|gtag\(/;

/** Escapes text for use in HTML; package metadata comes from third parties. */
const escapeHtml = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** All files below a directory. */
function files(directory) {
	return readdirSync(directory).flatMap((name) => {
		const path = join(directory, name);
		return statSync(path).isDirectory() ? files(path) : [path];
	});
}

/** Name of a component including its npm scope. */
const componentName = (component) => (component.group ? `${component.group}/` : "") + component.name;

/**
 * Creates a readable page for the software bill of materials.
 *
 * @param bom - CycloneDX document
 * @returns the HTML page
 */
function sbomPage(bom) {
	const components = [...(bom.components ?? [])].sort((a, b) => componentName(a).localeCompare(componentName(b)));
	const rows = components.map((c) => {
		const licenses = (c.licenses ?? []).map((l) => l.expression ?? l.license?.id ?? l.license?.name).filter(Boolean);
		const npm = `https://www.npmjs.com/package/${encodeURI(componentName(c))}/v/${encodeURIComponent(c.version)}`;
		return `				<tr><td><a href="${escapeHtml(npm)}">${escapeHtml(componentName(c))}</a></td><td>${escapeHtml(c.version)}</td><td>${escapeHtml(licenses.join(", ") || "–")}</td></tr>`;
	});
	const app = bom.metadata?.component ?? {};
	return `<!DOCTYPE html>
<!--
  SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
  SPDX-License-Identifier: ISC
-->
<html lang="en">
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>Tone Check – software bill of materials</title>
	<link rel="icon" type="image/svg+xml" href="../../../img/icon.svg">
	<link rel="stylesheet" href="../../site.css">
</head>
<body>
	<header class="top">
		<a class="brand" href="../../index.html"><img src="../../../img/icon.svg" width="32" height="32" alt=""><span>Tone Check</span></a>
		<nav aria-label="Pages"><a href="../index.html">Code QA</a><a href="../../../">Open the app</a></nav>
	</header>
	<main>
		<section>
			<h1 class="page">Software bill of materials</h1>
			<p class="wide">${escapeHtml(app.name)} ${escapeHtml(app.version)} · ${components.length} components of the npm production dependency tree. It can list packages that do not end up in the app.</p>
			<p class="actions"><a class="button" href="sbom.cdx.json">Download CycloneDX ${escapeHtml(bom.specVersion)} (JSON)</a></p>
			<div class="table">
				<table>
					<thead><tr><th scope="col">Component</th><th scope="col">Version</th><th scope="col">License</th></tr></thead>
					<tbody>
${rows.join("\n")}
					</tbody>
				</table>
			</div>
		</section>
	</main>
	<footer><p>© 2026 Tobias Hofmann · ISC License</p></footer>
</body>
</html>
`;
}

if (!existsSync(join(QA, "index.html"))) {
	throw new Error("dist/about/qa/index.html is missing: run `npm run build` first.");
}
for (const { from, to, command } of ARTIFACTS) {
	if (!existsSync(root(from))) {
		throw new Error(`${from} is missing: run \`${command}\` first.`);
	}
	mkdirSync(join(QA, to, ".."), { recursive: true });
	cpSync(root(from), join(QA, to), { recursive: true });
}
if (!existsSync(join(QA, "api/index.html"))) {
	throw new Error("dist/about/qa/api is missing: run `npm run qa`, which creates the API documentation.");
}
writeFileSync(join(QA, "sbom/index.html"), sbomPage(JSON.parse(readFileSync(root("sbom.cdx.json"), "utf8"))));

const tracked = files(QA).filter((file) => /\.(html|js)$/.test(file) && TRACKING.test(readFileSync(file, "utf8")));
if (tracked.length) {
	throw new Error("Tracking code in the reports, not publishing them:\n" + tracked.join("\n"));
}
console.log(`Reports written to dist/about/qa/ (${ARTIFACTS.map((a) => a.to).join(", ")}, api, sbom/index.html)`);
