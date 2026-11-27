<template>
  <Widget
    v-if="settings.enabled"
    :config="config"
    move-handles="center"
    :inline-edit="false"
    :hideable="false"
  >
    <div
      class="widget-default-style px-2 py-1 text-gray-100 leading-5"
      :style="{ background: 'rgba(10, 10, 10, 0.85)', zoom: settings.scale }"
    >
      <div v-if="area">
        <div class="flex justify-between gap-x-4">
          <span class="text-gray-500">{{ actLabel(area.act) }}</span>
          <span class="font-mono text-gray-500">
            {{ t("campaign.level") }} {{ areaLevel }}
          </span>
        </div>
        <div class="font-bold">
          {{ area.name }}
          <span v-if="area.boss" :title="t('campaign.boss')">&#9733;</span>
        </div>
        <div v-if="next" class="text-sm">
          <span class="text-gray-500">{{ t("campaign.next") }}</span>
          {{ next.name }}
          <span class="text-gray-500"
            >({{ t("campaign.level") }} {{ next.level }})</span
          >
        </div>
        <div v-if="exits.length" class="text-xs text-gray-500">
          {{ t("campaign.exits") }}: {{ exits.join(", ") }}
        </div>
      </div>
      <div v-else class="text-gray-500 text-sm">
        {{ t("campaign.waiting") }}
      </div>

      <template v-if="settings.showList && area">
        <hr class="my-1 border-gray-700" />
        <div
          v-for="zone in zones"
          :key="zone.id"
          class="text-xs flex gap-x-1"
          :class="
            zone.id === area.id
              ? 'text-white font-bold'
              : visited.has(zone.id)
                ? 'text-gray-600'
                : 'text-gray-400'
          "
        >
          <span class="w-3">{{ visited.has(zone.id) ? "&#10003;" : "" }}</span>
          <span class="grow">{{ zone.name }}</span>
          <span v-if="zone.waypoint" :title="t('campaign.waypoint')">W</span>
          <span v-if="zone.boss">&#9733;</span>
        </div>
        <div class="flex justify-end text-xs text-gray-600">
          <button
            class="hover:text-gray-300 px-1"
            :title="t('campaign.reset_hint')"
            @click="resetVisited"
          >
            {{ t("campaign.reset") }}
          </button>
        </div>
      </template>
    </div>
  </Widget>
</template>

<script lang="ts">
import type {
  WidgetSpec,
  Widget as WidgetConfig,
  Anchor,
} from "../overlay/interfaces";

interface CampaignWidget extends WidgetConfig {
  anchor: Anchor;
}

export default {
  widget: {
    type: "campaign",
    instances: "single",
    trNameKey: "Campaign guide",
    initInstance: (): CampaignWidget => {
      return {
        wmId: 0,
        wmType: "campaign",
        wmTitle: "",
        wmWants: "show",
        wmZorder: null,
        wmFlags: [],
        // Top-right corner; move it with Shift + Space -> Move.
        anchor: {
          pos: "tr",
          x: 0.5,
          y: 1,
        },
      };
    },
  } satisfies WidgetSpec,
};
</script>

<script setup lang="ts">
import { computed } from "vue";
import Widget from "../overlay/Widget.vue";
import { addonConfig } from "../addon/addon-access";
import { at as t } from "../addon/addon-strings";
import { actLabel, actZones, connectionNames, nextZone } from "./poe2-areas";
import {
  resetVisited,
  startCampaignTracking,
  useCurrentArea,
  visitedIds as visited,
} from "./campaign-state";

defineProps<{ config: CampaignWidget }>();

const settings = computed(() => addonConfig().campaign);
const { area, areaLevel } = useCurrentArea();
const next = computed(() => (area.value ? nextZone(area.value) : undefined));
const exits = computed(() => (area.value ? connectionNames(area.value) : []));
const zones = computed(() => (area.value ? actZones(area.value.act) : []));

startCampaignTracking();
</script>
