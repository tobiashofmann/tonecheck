// SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
// SPDX-License-Identifier: ISC

// Configuration of the Allure report (`npm run allure`).
//
// Only the "allure2" plugin may be used: the other Allure report plugins (awesome, classic, dashboard) always
// embed Google Analytics. allure2 leaves it out if ALLURE_NO_ANALYTICS is set; setting it here works on every
// operating system. scripts/qa-site.mjs fails if tracking code ever ends up in the published reports.
process.env.ALLURE_NO_ANALYTICS = "true";

export default {
	name: "Tone Check – unit tests",
	plugins: {
		allure2: {
			options: { reportName: "Tone Check – unit tests" }
		}
	}
};
