<!--
  SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
  SPDX-License-Identifier: ISC
-->
<script setup lang="ts">
/** “Subwoofer test” tab: single tones 20–160 Hz and sweep 20–200 Hz. */
import { useApp, valueOf } from "../app";
import AppCard from "../components/AppCard.vue";

const { state, vm, t } = useApp();
</script>

<template>
	<div class="tgContent tgColumns">
		<div class="tgColMain">
			<AppCard icon="bar-chart" :title="t('subTitle')" :subtitle="t('subSubtitle')">
				<div class="tgCardBody">
					<div class="tgGrid5" role="group" :aria-label="t('subTilesAria')">
						<ui5-toggle-button v-for="tile in vm.sub.tiles" :key="tile.freq" class="tgSubTile" :data-freq="tile.freq"
							:pressed="tile.pressed" :tooltip="`${tile.label} ${t('hzUnit')}`"
							:accessibleName="`${tile.label} ${t('hzUnit')}`" @click="state.toggleSubTile(tile.freq)">
							<span class="tgSubTileValue">{{ tile.label }}</span>
							<span class="tgSubTileUnit">{{ t("hzUnit") }}</span>
						</ui5-toggle-button>
					</div>
					<div class="tgRow tgSpread tgAlignCenter tgDivider">
						<div class="tgVBox tgGapTiny tgGrow">
							<ui5-title level="H3" size="H5"><span>{{ t("sweepTitle") }}</span></ui5-title>
							<span class="tgLabelColor">{{ t("sweepText") }}</span>
						</div>
						<ui5-button id="sweep" class="tgMainButton" :design="vm.sub.sweepType" @click="state.toggleSweep()">
							{{ vm.sub.sweepText }}
						</ui5-button>
					</div>
					<div class="tgVBox tgGapTiny">
						<div class="tgRow tgSpread tgSmall tgLabelColor">
							<span>{{ t("sweepFrom") }}</span>
							<span class="tgStrong">{{ vm.sub.sweepHz }}</span>
							<span>{{ t("sweepTo") }}</span>
						</div>
						<tc-thin-progress class="tgThinBar" :value="vm.sub.sweepPct" valueState="Information" hideValue
							:accessibleName="t('sweepProgress')"></tc-thin-progress>
					</div>
				</div>
			</AppCard>
		</div>
		<div class="tgColSide">
			<AppCard icon="task" :title="t('howToTitle')">
				<!-- howToList is a fixed text from the app’s own .properties files, not user input. -->
				<!-- eslint-disable-next-line vue/no-v-html -->
				<div class="tgCardBody tgHowTo" v-html="t('howToList')"></div>
			</AppCard>
			<AppCard icon="settings" :title="t('subVolumeTitle')">
				<div class="tgCardBody tgCardBodyTight">
					<div class="tgVBox">
						<div class="tgRow tgSpread tgAlignCenter">
							<ui5-label for="subVolSlider">{{ t("subVolumeLabel") }}</ui5-label>
							<span class="tgStrong">{{ vm.gen.volText }}</span>
						</div>
						<ui5-slider id="subVolSlider" :min="0" :max="100" :step="1" :value="vm.gen.vol"
							:accessibleName="t('subVolumeLabel')" @input="state.setVolume(Number(valueOf($event)))"></ui5-slider>
					</div>
				</div>
			</AppCard>
			<ui5-message-strip design="Information" hideCloseButton>{{ t("subInfo") }}</ui5-message-strip>
		</div>
	</div>
</template>
