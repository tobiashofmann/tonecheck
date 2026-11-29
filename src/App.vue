<!--
  SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
  SPDX-License-Identifier: ISC
-->
<script setup lang="ts">
/** Main view: header with status and actions, the four tabs and the info dialog. */
import { ref } from "vue";
import { LOGO_URL, useApp } from "./app";
import InfoDialog from "./components/InfoDialog.vue";
import GeneratorView from "./views/GeneratorView.vue";
import HearingTestView from "./views/HearingTestView.vue";
import RecordingView from "./views/RecordingView.vue";
import SubwooferView from "./views/SubwooferView.vue";

const { state, vm, t } = useApp();
/** Whether the info dialog is open. */
const infoOpen = ref(false);

/**
 * Tab change: stops any running playback and recording and shows the new tab.
 *
 * @param event - `tab-select` event of the tab container
 */
function onTabSelect(event: Event): void {
	const tab = (event as CustomEvent<{ tab: HTMLElement }>).detail.tab;
	state.selectTab(tab.dataset.key ?? "gen");
}
</script>

<template>
	<header class="tgHeader">
		<div class="tgHeaderBar">
			<div class="tgHeaderBrand">
				<!-- Decorative: the title next to it names the app. -->
				<img :src="LOGO_URL" class="tgLogo" alt="">
				<div class="tgHeaderTitle">
					<ui5-title level="H1" size="H4" class="tgAppTitle"><span>{{ t("appTitle") }}</span></ui5-title>
					<span v-if="!vm.phone" class="tgLabelColor">{{ t("appSubtitle") }}</span>
				</div>
			</div>
			<div class="tgHeaderActions">
				<ui5-tag id="status" :design="vm.status.state" :title="t('statusLabel')" hideStateIcon>
					{{ vm.status.text }}
				</ui5-tag>
				<ui5-button v-if="vm.busy" id="stopAll" design="Negative" @click="state.stopAll()">{{ t("stopAll") }}</ui5-button>
				<ui5-button id="infoButton" icon="information" design="Transparent" :tooltip="t('info')"
					:accessibleName="t('info')" @click="infoOpen = true"></ui5-button>
			</div>
		</div>
	</header>

	<main>
		<ui5-tabcontainer class="tgTabs" headerBackgroundDesign="Solid" contentBackgroundDesign="Transparent"
			@tab-select="onTabSelect">
			<ui5-tab data-key="gen" :text="t('tabGenerator')" :selected="vm.tab === 'gen'">
				<GeneratorView />
			</ui5-tab>
			<ui5-tab data-key="sub" :text="t(vm.phone ? 'tabSubwooferShort' : 'tabSubwoofer')" :selected="vm.tab === 'sub'">
				<SubwooferView />
			</ui5-tab>
			<ui5-tab data-key="hear" :text="t(vm.phone ? 'tabHearShort' : 'tabHear')" :selected="vm.tab === 'hear'">
				<HearingTestView />
			</ui5-tab>
			<ui5-tab data-key="rec" :text="t(vm.phone ? 'tabRecordShort' : 'tabRecord')" :selected="vm.tab === 'rec'">
				<RecordingView />
			</ui5-tab>
		</ui5-tabcontainer>
	</main>

	<InfoDialog :open="infoOpen" @close="infoOpen = false" />
</template>
