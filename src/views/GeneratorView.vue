<!--
  SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
  SPDX-License-Identifier: ISC
-->
<script setup lang="ts">
/** “Generator” tab: frequency, waveform, volume, channel and crossover frequencies. */
import { selectedKey, useApp, valueOf } from "../app";
import AppCard from "../components/AppCard.vue";
import type { Channel, StepKind, Wave } from "../model/AppState";
import type { XoKey } from "../model/CrossoverStore";

const { state, vm, t } = useApp();

/** Buttons that change the frequency step by step, left and right of the input field. */
const STEPS_DOWN: [StepKind, string][] = [["-oct", "stepOctDown"], ["-10", "stepMinus10"], ["-1", "stepMinus1"]];
/** Buttons right of the input field. */
const STEPS_UP: [StepKind, string][] = [["+1", "stepPlus1"], ["+10", "stepPlus10"], ["+oct", "stepOctUp"]];
/** Waveforms and their text keys. */
const WAVES: [Wave, string][] = [["sine", "waveSine"], ["square", "waveSquare"], ["sawtooth", "waveSawtooth"], ["triangle", "waveTriangle"]];
/** Crossover fields and their element IDs. */
const XO_FIELDS: [XoKey, string][] = [["sub", "xoSub"], ["mid", "xoMid"], ["high", "xoHigh"]];

/**
 * Frequency slider moved.
 *
 * @param event - `input` event; the value is the position 0–1000 on the logarithmic axis
 */
function onSlider(event: Event): void {
	state.setSliderPos(Number(valueOf(event)));
}

/**
 * Channel selected.
 *
 * @param event - `change` event of `tc-channel-picker`
 */
function onChannel(event: Event): void {
	state.setChannel((event as CustomEvent<{ key: string }>).detail.key as Channel);
}
</script>

<template>
	<div class="tgContent tgColumns">
		<!-- Main column -->
		<div class="tgColMain">
			<AppCard icon="line-chart" :title="t('signalTitle')" :subtitle="t('signalSubtitle')">
				<div class="tgCardBody">
					<div class="tgRow tgAlignEnd tgSpread">
						<div class="tgVBox tgGapSmall">
							<div class="tgBigValueBox">
								<span id="genDisplay" class="tgBigValue">{{ vm.gen.display }}</span>
								<span class="tgBigUnit">{{ vm.gen.unit }}</span>
							</div>
							<span id="genInfo" class="tgLabelColor">{{ vm.gen.info }}</span>
						</div>
						<ui5-button id="genPlay" class="tgMainButton" :design="vm.gen.playType" @click="state.toggleGen()">
							{{ vm.gen.playText }}
						</ui5-button>
					</div>

					<tc-wave-preview :frequency="vm.gen.freq" :wave="vm.gen.wave" :volume="vm.gen.vol" :active="vm.gen.playing"
						:accessibleName="t('wavePreview')"></tc-wave-preview>

					<div class="tgVBox tgFreqBlock">
						<div class="tgRow tgSpread tgRowTight tgAlignCenter">
							<ui5-label for="freqSlider">{{ t("freqLabel") }}</ui5-label>
							<span class="tgInline">
								<span class="tgSmall tgLabelColor">{{ t("xoSummaryLabel") }}</span>
								<span class="tgSmall tgStrong">{{ vm.gen.xoSummary }}</span>
							</span>
						</div>
						<tc-band-legend class="tgScaleInset" :bands="vm.scale.legend" :accessibleName="t('legendAria')"></tc-band-legend>
						<tc-frequency-slider id="freqSlider" class="tgFreqSlider" :min="0" :max="1000" :step="1"
							:value="vm.gen.sliderPos" :valueText="`${vm.gen.display} ${vm.gen.unit}`"
							:accessibleName="t('freqLabel')" @input="onSlider"></tc-frequency-slider>
						<tc-axis-ticks class="tgScaleInset" :ticks="vm.scale.freqTicks"></tc-axis-ticks>
						<tc-driver-bands class="tgScaleInset" :bands="vm.gen.drivers" :accessibleName="t('driversAria')"
							:activeText="t('driverActive')"></tc-driver-bands>
						<span id="legendText" class="tgSmall tgLabelColor tgTopSpace">{{ vm.gen.legendText }}</span>
					</div>

					<div class="tgStepRow">
						<ui5-button v-for="[kind, key] in STEPS_DOWN" :key="kind" :data-step="kind" @click="state.step(kind)">{{ t(key) }}</ui5-button>
						<div class="tgHzField">
							<ui5-label for="freqInput">{{ t("freqInputLabel") }}</ui5-label>
							<ui5-input id="freqInput" :value="vm.gen.input" :valueState="vm.gen.inputState"
								:accessibleName="t('freqInputLabel')"
								@input="state.freqInput(valueOf($event), false)" @change="state.freqInput(valueOf($event), true)">
								<span slot="valueStateMessage">{{ t("freqInvalid") }}</span>
							</ui5-input>
						</div>
						<ui5-button v-for="[kind, key] in STEPS_UP" :key="kind" :data-step="kind" @click="state.step(kind)">{{ t(key) }}</ui5-button>
					</div>
				</div>
			</AppCard>

			<AppCard icon="action-settings" :title="t('xoTitle')" :subtitle="t('xoSubtitle')">
				<div class="tgCardBody">
					<div class="tgRow tgAlignEnd">
						<div class="tgVBox tgGapSmall">
							<ui5-label for="ways">{{ t("xoWays") }}</ui5-label>
							<ui5-segmented-button id="ways" :accessibleName="t('xoWays')"
								@selection-change="state.setWays(selectedKey($event))">
								<ui5-segmented-button-item data-key="2" :selected="vm.xo.ways === '2'">{{ t("xoWays2") }}</ui5-segmented-button-item>
								<ui5-segmented-button-item data-key="3" :selected="vm.xo.ways === '3'">{{ t("xoWays3") }}</ui5-segmented-button-item>
							</ui5-segmented-button>
						</div>
						<div class="tgXoGrid" :style="{ gridTemplateColumns: vm.xo.columns }">
							<template v-for="[key, id] in XO_FIELDS" :key="key">
								<div v-if="key !== 'mid' || vm.xo.three" class="tgVBox tgXoField">
									<ui5-label :for="id">{{ vm.xo[key].label }}</ui5-label>
									<div class="tgUnitField">
										<ui5-input :id="id" type="Number" :value="vm.xo[key].value" :valueState="vm.xo[key].state"
											:accessibleName="vm.xo[key].label" @input="state.xoInput(key, valueOf($event))">
											<span slot="valueStateMessage">{{ vm.xo[key].message }}</span>
										</ui5-input>
										<span class="tgLabelColor">{{ t("hzUnit") }}</span>
									</div>
								</div>
							</template>
						</div>
					</div>
					<div class="tgRow tgSpread tgAlignCenter tgDivider">
						<span class="tgSmall tgLabelColor tgGrow">{{ vm.xo.hint }}</span>
						<ui5-button id="xoReset" icon="refresh" design="Transparent" @click="state.resetCrossover()">{{ t("xoReset") }}</ui5-button>
					</div>
				</div>
			</AppCard>
		</div>

		<!-- Side column -->
		<div class="tgColSide">
			<AppCard icon="settings" :title="t('settingsTitle')">
				<div class="tgCardBody">
					<div class="tgVBox tgGapSmall">
						<ui5-label for="wave">{{ t("waveLabel") }}</ui5-label>
						<ui5-segmented-button id="wave" class="tgDenseSeg" :accessibleName="t('waveLabel')"
							@selection-change="state.setWave(selectedKey($event) as Wave)">
							<ui5-segmented-button-item v-for="[wave, key] in WAVES" :key="wave" :data-key="wave" :selected="vm.gen.wave === wave">
								{{ t(key) }}
							</ui5-segmented-button-item>
						</ui5-segmented-button>
					</div>
					<div class="tgVBox">
						<div class="tgRow tgSpread tgAlignCenter">
							<ui5-label for="volSlider">{{ t("volumeLabel") }}</ui5-label>
							<span class="tgStrong">{{ vm.gen.volText }}</span>
						</div>
						<ui5-slider id="volSlider" :min="0" :max="100" :step="1" :value="vm.gen.vol"
							:accessibleName="t('volumeLabel')" @input="state.setVolume(Number(valueOf($event)))"></ui5-slider>
					</div>
					<div class="tgVBox tgGapSmall">
						<ui5-label>{{ t("channelLabel") }}</ui5-label>
						<tc-channel-picker :selectedKey="vm.gen.chan" :items="vm.gen.channels" :accessibleName="t('channelLabel')"
							@change="onChannel"></tc-channel-picker>
					</div>
					<div class="tgRow tgSpread tgAlignCenter">
						<ui5-label for="fadeSwitch" wrappingType="Normal">{{ t("fadeLabel") }}</ui5-label>
						<ui5-switch id="fadeSwitch" :checked="vm.gen.fade" :accessibleName="t('fadeLabel')"
							@change="state.setFade(($event.target as HTMLInputElement).checked)"></ui5-switch>
					</div>
				</div>
			</AppCard>

			<AppCard icon="favorite" :title="t('presetsTitle')" :subtitle="t('presetsSubtitle')">
				<div class="tgCardBody tgCardBodyTight">
					<div class="tgGrid3">
						<ui5-button v-for="preset in vm.gen.presets" :key="preset.freq" :data-preset="preset.freq" :design="preset.type"
							@click="state.setPreset(preset.freq)">{{ preset.label }}</ui5-button>
					</div>
					<span class="tgSmall tgLabelColor">{{ t("presetsHint") }}</span>
				</div>
			</AppCard>

			<ui5-message-strip design="Critical" hideCloseButton>{{ t("volumeWarning") }}</ui5-message-strip>
		</div>
	</div>
</template>
