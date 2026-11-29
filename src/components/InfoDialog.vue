<!--
  SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
  SPDX-License-Identifier: ISC
-->
<script setup lang="ts">
/** Info dialog: version, author, links and license. */
import { ABOUT_URL, LOGO_URL, useApp } from "../app";

defineProps<{
	/** Whether the dialog is open */
	open: boolean;
}>();
defineEmits<{
	/** The dialog was closed. */
	close: [];
}>();

const { vm, t } = useApp();
</script>

<template>
	<ui5-dialog class="tgInfoDialog" :open="open" :accessibleName="t('appTitle')" initialFocus="infoClose"
		@close="$emit('close')">
		<div class="tgInfoBody">
			<div class="tgInfoHead">
				<img :src="LOGO_URL" width="48" height="48" :alt="t('infoIconAlt')">
				<div class="tgVBox tgGapTiny">
					<ui5-title level="H2" size="H4"><span>{{ t("appTitle") }}</span></ui5-title>
					<span class="tgLabelColor" id="infoVersion">{{ t("infoVersion", [vm.version]) }}</span>
				</div>
			</div>
			<span>{{ t("infoDescription") }}</span>
			<dl class="tgInfoFacts">
				<dt>{{ t("infoAuthorLabel") }}</dt>
				<dd>{{ t("infoAuthor") }}</dd>
				<dt>{{ t("infoVersionLabel") }}</dt>
				<dd>{{ vm.version }}</dd>
				<dt>{{ t("infoHomepageLabel") }}</dt>
				<dd><ui5-link :href="t('infoHomepageUrl')" target="_blank">{{ t("infoHomepage") }}</ui5-link></dd>
				<dt>{{ t("infoPageLabel") }}</dt>
				<dd><ui5-link id="infoPage" :href="ABOUT_URL" target="_blank" wrappingType="Normal">{{ t("infoPage") }}</ui5-link></dd>
				<dt>{{ t("infoSourceLabel") }}</dt>
				<dd><ui5-link :href="t('infoSourceUrl')" target="_blank" wrappingType="Normal">{{ t("infoSource") }}</ui5-link></dd>
				<dt>{{ t("infoLicenseLabel") }}</dt>
				<dd>{{ t("infoLicense") }}</dd>
				<dt>{{ t("infoCopyrightLabel") }}</dt>
				<dd>{{ t("infoCopyright") }}</dd>
			</dl>
			<span class="tgSmall tgLabelColor">{{ t("infoLicenseShort") }}</span>
			<ui5-panel class="tgLicensePanel" :headerText="t('infoLicensePanel')" collapsed>
				<div class="tgMono">{{ t("infoLicenseText") }}</div>
			</ui5-panel>
			<span class="tgSmall tgLabelColor">{{ t("infoThirdParty") }}</span>
		</div>
		<div slot="footer" class="tgDialogFooter">
			<ui5-button id="infoClose" design="Emphasized" @click="$emit('close')">{{ t("close") }}</ui5-button>
		</div>
	</ui5-dialog>
</template>
