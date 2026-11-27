<template>
  <Widget
    v-if="settings.enabled"
    :config="config"
    move-handles="center"
    :inline-edit="false"
    :hideable="false"
  >
    <div
      class="widget-default-style p-2"
      :style="{
        width: '24rem',
        maxHeight: '60vh',
        overflowY: 'auto',
        background: 'rgba(10, 10, 10, 0.85)',
        zoom: settings.scale,
      }"
    >
      <div class="text-gray-100 font-bold leading-5">
        <span class="text-gray-500"
          >{{ actLabel(visit.area.act) }} &middot;</span
        >
        {{ visit.area.name }}
        <span class="text-gray-500 font-normal text-sm"
          >({{ t("campaign.level") }} {{ visit.area.level }})</span
        >
      </div>
      <div v-if="elsewhere" class="text-gray-500 text-sm leading-4">
        {{ t("campaign.now_in") }} {{ elsewhere }}
      </div>

      <ol class="mt-1">
        <li
          v-for="(step, n) in visit.steps"
          :key="step.id"
          class="cursor-pointer leading-5 mb-1"
          @click="toggleTick(step.id)"
        >
          <div
            class="flex gap-x-2 items-start"
            :class="ticks.has(step.id) ? 'opacity-40 line-through' : ''"
          >
            <span class="font-mono text-orange-400 w-4 text-right shrink-0">{{
              n + 1
            }}</span>
            <span class="text-gray-100">
              <template v-if="step.kind === 'waypoint'">
                {{ t("campaign.step_waypoint") }}
              </template>
              <template v-else-if="step.kind === 'boss'">
                {{ t("campaign.step_boss_before") }}
                <span class="text-red-400">{{ t("campaign.step_boss") }}</span>
              </template>
              <template v-else-if="step.target">
                {{ t("campaign.step_go") }}
                <span class="text-blue-300">{{ step.target.name }}</span>
                <span class="text-gray-500 text-sm"
                  >({{ t("campaign.level") }} {{ step.target.level }})</span
                >
              </template>
            </span>
          </div>
        </li>
      </ol>

      <div v-if="exits.length" class="text-gray-500 text-sm">
        {{ t("campaign.exits") }}: {{ exits.join(", ") }}
      </div>
      <div v-if="next" class="text-gray-500 text-sm">
        {{ t("campaign.next") }} {{ next.area.name }}
      </div>

      <div class="mt-1 flex items-center justify-between text-sm text-gray-500">
        <span>
          <button
            class="hover:text-gray-300 px-1"
            :title="t('campaign.prev_title')"
            @click="moveCursor(-1)"
          >
            &#9664;
          </button>
          <span class="font-mono">{{ cursor + 1 }}/{{ routeLength }}</span>
          <button
            class="hover:text-gray-300 px-1"
            :title="t('campaign.next_title')"
            @click="moveCursor(1)"
          >
            &#9654;
          </button>
        </span>
        <button
          class="hover:text-gray-300"
          :title="t('campaign.reset_title')"
          @click="resetProgress"
        >
          {{ t("campaign.reset") }}
        </button>
      </div>
      <div
        class="text-gray-600 text-xs text-right"
        title="Area data: RePoE-fork (Path of Exile 2 game data)"
      >
        {{ t("campaign.data_note") }}
      </div>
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
import { addonConfig } from "@/web/addon-core/src/access";
import { at as t } from "../addon/addon-strings";
import { actLabel, connectionNames } from "./poe2-areas";
import {
  currentArea,
  currentVisit,
  cursor,
  moveCursor,
  nextVisit,
  resetProgress,
  routeLength,
  startCampaignTracking,
  ticks,
  toggleTick,
} from "./campaign-state";

defineProps<{ config: CampaignWidget }>();

const settings = computed(() => addonConfig().campaign);
// The route is never empty, so the visit always exists.
const visit = computed(() => currentVisit.value!);
const next = computed(() => nextVisit.value);
const exits = computed(() => connectionNames(visit.value.area));
// Shown when the guide was moved by hand and the game is somewhere else.
const elsewhere = computed(() => {
  const here = currentArea.value;
  return here && here.id !== visit.value.area.id ? here.name : "";
});

startCampaignTracking();
</script>
