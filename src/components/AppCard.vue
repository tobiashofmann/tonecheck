<!--
  SPDX-FileCopyrightText: Copyright (c) 2026 Tobias Hofmann
  SPDX-License-Identifier: ISC
-->
<script setup lang="ts">
/** Card with header icon, title and optional subtitle around a body (`ui5-card`). */
defineProps<{
	/** Title in the header */
	title: string;
	/** Subtitle in the header */
	subtitle?: string;
	/** SAP icon name */
	icon: string;
}>();
</script>

<template>
	<ui5-card class="tgCard">
		<ui5-card-header slot="header" :titleText="title" :subtitleText="subtitle">
			<ui5-icon slot="avatar" :name="icon" class="tgCardIcon"></ui5-icon>
		</ui5-card-header>
		<slot />
	</ui5-card>
</template>
