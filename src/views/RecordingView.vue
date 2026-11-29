<!--
  SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
  SPDX-License-Identifier: ISC
-->
<script setup lang="ts">
/** “Recording” tab: microphone recording and analysis. */
import { selectedKey, useApp } from "../app";
import AppCard from "../components/AppCard.vue";

const { state, vm, t } = useApp();

/** Recording durations in seconds (`0` = unlimited) and their text keys. */
const DURATIONS: [string, string][] = [["2", "recDur2"], ["5", "recDur5"], ["10", "recDur10"], ["0", "recDurUnlimited"]];
</script>

<template>
	<div class="tgContent tgColumns">
		<div class="tgColMain">
			<AppCard icon="line-chart" :title="t('recTitle')" :subtitle="vm.rec.subtitle">
				<div class="tgCardBody">
					<div class="tgRow tgRowWide tgAlignEnd tgSpread">
						<div class="tgVBox tgGapSmall tgDurBox">
							<ui5-label for="duration">{{ t("recDuration") }}</ui5-label>
							<ui5-segmented-button id="duration" class="tgDenseSeg" :accessibleName="t('recDuration')"
								@selection-change="state.setRecDuration(selectedKey($event))">
								<ui5-segmented-button-item v-for="[key, text] in DURATIONS" :key="key" :data-key="key"
									:selected="vm.rec.dur === key" :disabled="vm.rec.busy">{{ t(text) }}</ui5-segmented-button-item>
							</ui5-segmented-button>
							<span class="tgSmall tgLabelColor">{{ vm.rec.durHint }}</span>
						</div>
						<div class="tgSwitchRow tgGrow">
							<ui5-switch id="toneSwitch" :checked="vm.rec.tone" :disabled="vm.rec.busy" :accessibleName="t('recToneLabel')"
								@change="state.setRecTone(($event.target as HTMLInputElement).checked)"></ui5-switch>
							<div class="tgVBox tgGapTiny">
								<ui5-label for="toneSwitch" wrappingType="Normal">{{ t("recToneLabel") }}</ui5-label>
								<span class="tgSmall tgLabelColor">{{ vm.rec.toneHint }}</span>
							</div>
						</div>
						<ui5-button id="recButton" class="tgMainButton" :design="vm.rec.buttonType" :disabled="!vm.rec.buttonEnabled"
							@click="state.toggleRec()">{{ vm.rec.buttonText }}</ui5-button>
					</div>

					<div class="tgVBox tgGapTiny">
						<div class="tgRow tgSpread tgAlignCenter">
							<ui5-label>{{ t("recLevel") }}</ui5-label>
							<span id="levelText" class="tgStrong">{{ vm.rec.levelText }}</span>
						</div>
						<tc-thin-progress class="tgThinBar tgMeter" :value="vm.rec.levelPct" :valueState="vm.rec.levelState"
							:displayValue="vm.rec.levelValue" hideValue :accessibleName="t('recLevel')"></tc-thin-progress>
						<tc-axis-ticks :ticks="vm.scale.meterTicks"></tc-axis-ticks>
					</div>

					<div class="tgVBox tgGapTiny">
						<div class="tgRow tgSpread tgRowTight">
							<span class="tgLabelColor">{{ vm.rec.waveTitle }}</span>
							<span class="tgLabelColor">{{ vm.rec.timeText }}</span>
						</div>
						<tc-waveform v-if="vm.rec.hasWave" :path="vm.rec.wavePath" :variant="vm.rec.waveVariant"
							:accessibleName="t('recWaveAria')"></tc-waveform>
						<div v-else class="tgEmpty">
							<span class="tgLabelColor">{{ t("recEmpty") }}</span>
						</div>
						<div class="tgRow tgSpread tgSmall tgLabelColor">
							<span>{{ t("recAxisStart") }}</span>
							<span>{{ vm.rec.axisMid }}</span>
							<span>{{ vm.rec.axisEnd }}</span>
						</div>
					</div>
				</div>
			</AppCard>

			<AppCard icon="bar-chart" :title="t('specTitle')" :subtitle="t('specSubtitle')">
				<div class="tgCardBody tgCardBodyTight">
					<div class="tgVBox">
						<tc-spectrum v-if="vm.rec.hasResult" :path="vm.rec.specPath" :peakX="vm.rec.peakX"
							:accessibleName="t('specAria')"></tc-spectrum>
						<div v-else class="tgEmpty tgEmptySpec">
							<span class="tgLabelColor">{{ t("specEmpty") }}</span>
						</div>
						<tc-axis-ticks class="tgSpecAxis" :ticks="vm.scale.freqTicks"></tc-axis-ticks>
					</div>
					<span class="tgSmall tgLabelColor">{{ t("specHint") }}</span>
				</div>
			</AppCard>
		</div>

		<div class="tgColSide">
			<AppCard icon="task" :title="t('analysisTitle')" :subtitle="vm.rec.analysisSub">
				<div class="tgCardBody">
					<div class="tgVBox tgGapSmall">
						<ui5-label>{{ t("resFreqLabel") }}</ui5-label>
						<div class="tgBigValueBox">
							<span id="resFreq" class="tgBigValue tgBigValueRes">{{ vm.rec.resFreq }}</span>
							<span class="tgBigUnit tgBigUnitRes">{{ vm.rec.resUnit }}</span>
						</div>
						<span class="tgLabelColor">{{ vm.rec.resNote }}</span>
					</div>
					<div class="tgResults tgDivider">
						<div class="tgVBox tgGapTiny">
							<ui5-label>{{ t("resRmsLabel") }}</ui5-label>
							<span class="tgStrong tgMedium">{{ vm.rec.resRms }}</span>
						</div>
						<div class="tgVBox tgGapTiny">
							<ui5-label>{{ t("resPeakLabel") }}</ui5-label>
							<span class="tgStrong tgMedium">{{ vm.rec.resPeak }}</span>
						</div>
						<div class="tgVBox tgGapTiny">
							<ui5-label>{{ t("resDurLabel") }}</ui5-label>
							<span class="tgStrong tgMedium">{{ vm.rec.resDur }}</span>
						</div>
						<div class="tgVBox tgGapTiny">
							<ui5-label wrappingType="Normal">{{ vm.rec.resDevLabel }}</ui5-label>
							<span class="tgStrong tgMedium">{{ vm.rec.resDev }}</span>
						</div>
					</div>
					<div class="tgRow tgSpread tgAlignCenter tgRowTight">
						<ui5-tag :design="vm.rec.tag.state" hideStateIcon>{{ vm.rec.tag.text }}</ui5-tag>
						<ui5-button id="useFreq" :disabled="!vm.rec.canUse" @click="state.useRecordedFreq()">{{ t("useInGenerator") }}</ui5-button>
					</div>
				</div>
			</AppCard>
			<ui5-message-strip v-if="vm.rec.hasError" id="recError" design="Negative" hideCloseButton>{{ vm.rec.error }}</ui5-message-strip>
			<ui5-message-strip design="Information" hideCloseButton>{{ t("recInfo") }}</ui5-message-strip>
		</div>
	</div>
</template>
