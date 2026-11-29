<!--
  SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
  SPDX-License-Identifier: ISC
-->
<script setup lang="ts">
/** “Hearing test” tab: plays test frequencies per ear and records the ratings. */
import { selectedKey, useApp } from "../app";
import AppCard from "../components/AppCard.vue";
import type { Ear } from "../model/AppState";

const { state, vm, t } = useApp();
</script>

<template>
	<div class="tgContent tgColumns">
		<div class="tgColHalf">
			<AppCard icon="employee" :title="t('hearTitle')" :subtitle="vm.hear.subtitle">
				<div class="tgCardBody">
					<div class="tgVBox tgGapSmall">
						<ui5-label for="ear">{{ t("hearEar") }}</ui5-label>
						<ui5-segmented-button id="ear" :accessibleName="t('hearEar')"
							@selection-change="state.setEar(selectedKey($event) as Ear)">
							<ui5-segmented-button-item data-key="L" :selected="vm.hear.ear === 'L'">{{ t("earLeft") }}</ui5-segmented-button-item>
							<ui5-segmented-button-item data-key="R" :selected="vm.hear.ear === 'R'">{{ t("earRight") }}</ui5-segmented-button-item>
						</ui5-segmented-button>
					</div>
					<div class="tgStage">
						<span id="hearFreq" class="tgBigValue tgBigValueHear">{{ vm.hear.freqText }}</span>
						<span class="tgLabelColor">{{ vm.hear.hint }}</span>
					</div>
					<tc-step-indicator :steps="vm.hear.steps" :text="vm.hear.progressText"></tc-step-indicator>
					<div class="tgGrid2">
						<ui5-button id="hearPlay" class="tgSpanAll" :design="vm.hear.playType" :disabled="vm.hear.done"
							@click="state.toggleHear()">{{ vm.hear.playText }}</ui5-button>
						<ui5-button id="heard" design="Positive" icon="accept" :disabled="vm.hear.done"
							@click="state.markHeard(true)">{{ t("heard") }}</ui5-button>
						<ui5-button id="notHeard" design="Negative" icon="decline" :disabled="vm.hear.done"
							@click="state.markHeard(false)">{{ t("notHeard") }}</ui5-button>
					</div>
					<div>
						<ui5-button id="hearRestart" design="Transparent" icon="refresh" @click="state.resetHear()">{{ t("hearRestart") }}</ui5-button>
					</div>
				</div>
			</AppCard>
			<AppCard v-if="vm.hear.age.visible" icon="group" :title="t('ageTitle')" :subtitle="t('ageSubtitle')">
				<div class="tgCardBody tgCardBodyTight">
					<span class="tgSmall tgLabelColor">{{ t("ageScaleLabel") }}</span>
					<tc-age-scale :items="vm.hear.age.items" :accessibleName="t('ageScaleAria')"></tc-age-scale>
					<span class="tgStrong tgPreLine">{{ vm.hear.age.summary }}</span>
					<span class="tgSmall tgLabelColor">{{ t("ageNote") }}</span>
				</div>
			</AppCard>
		</div>
		<div class="tgColHalf">
			<AppCard icon="list" :title="t('resultTitle')" :subtitle="vm.hear.summary">
				<ui5-table class="tgHearTable" :accessibleName="t('resultTitle')">
					<ui5-table-header-row slot="headerRow">
						<ui5-table-header-cell>{{ t("colFrequency") }}</ui5-table-header-cell>
						<ui5-table-header-cell>{{ t("colLeft") }}</ui5-table-header-cell>
						<ui5-table-header-cell>{{ t("colRight") }}</ui5-table-header-cell>
					</ui5-table-header-row>
					<ui5-table-row v-for="row in vm.hear.rows" :key="row.label" :class="{ tgCurrentRow: row.current }"
						:aria-current="row.current ? 'true' : undefined">
						<ui5-table-cell><span class="tgStrong">{{ row.label }}</span></ui5-table-cell>
						<ui5-table-cell><ui5-tag :design="row.left.state" hideStateIcon>{{ row.left.text }}</ui5-tag></ui5-table-cell>
						<ui5-table-cell><ui5-tag :design="row.right.state" hideStateIcon>{{ row.right.text }}</ui5-tag></ui5-table-cell>
					</ui5-table-row>
				</ui5-table>
			</AppCard>
			<ui5-message-strip design="Information" hideCloseButton>{{ t("hearInfo") }}</ui5-message-strip>
		</div>
	</div>
</template>
