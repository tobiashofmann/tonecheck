// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

/**
 * Removes the generated artifacts (`npm run clean`). All of them can be created again and none is committed.
 * Installed packages (node_modules/) stay.
 */

import { existsSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Generated files and directories, relative to the project root, with the command that creates them. */
const ARTIFACTS = [
	"dist", // npm run build, npm run qa
	"coverage", // npm test
	"reports", // npm test, npm run ctrf, npm run allure
	"docs/api", // npm run docs
	"sbom.cdx.json" // npm run sbom
];

for (const artifact of ARTIFACTS) {
	const path = fileURLToPath(new URL(`../${artifact}`, import.meta.url));
	if (existsSync(path)) {
		rmSync(path, { recursive: true, force: true });
		console.log(`removed ${artifact}`);
	}
}
