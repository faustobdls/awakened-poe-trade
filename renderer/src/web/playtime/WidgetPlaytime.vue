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
      <template
        v-if="
          playedSeconds !== null || (settings.showAge && ageSeconds !== null)
        "
      >
        <div v-if="playedSeconds !== null" class="flex justify-between gap-x-4">
          <span class="text-gray-500">{{ t("playtime.played") }}</span>
          <span class="font-mono" :class="running ? '' : 'text-gray-500'">
            {{ formatClock(playedSeconds)
            }}<span v-if="!running" class="text-xs">
              {{ t("playtime.paused") }}</span
            >
          </span>
        </div>
        <div
          v-if="settings.showAge && ageSeconds !== null"
          class="flex justify-between gap-x-4"
        >
          <span class="text-gray-500">{{ t("playtime.age") }}</span>
          <span class="font-mono">{{ formatLong(ageSeconds) }}</span>
        </div>
        <div v-if="playedSeconds === null" class="text-gray-500 text-sm">
          {{ t("playtime.type_played") }}
        </div>
        <div
          v-if="settings.showAge && ageSeconds === null"
          class="text-gray-500 text-sm"
        >
          {{ t("playtime.type_age") }}
        </div>
      </template>
      <div v-else class="text-gray-500 text-sm">
        {{
          t(settings.showAge ? "playtime.type_both" : "playtime.type_played")
        }}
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

interface PlaytimeWidget extends WidgetConfig {
  anchor: Anchor;
}

export default {
  widget: {
    type: "playtime",
    instances: "single",
    trNameKey: "Play time",
    initInstance: (): PlaytimeWidget => {
      return {
        wmId: 0,
        wmType: "playtime",
        wmTitle: "",
        wmWants: "show",
        wmZorder: null,
        wmFlags: [],
        // Top-left corner; move it with Shift + Space -> Move.
        anchor: {
          pos: "tl",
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
import { at } from "../addon/addon-strings";
import Widget from "../overlay/Widget.vue";
import { addonConfig } from "@/web/addon-core/src/access";
import { formatClock, formatLong } from "@/web/addon-core/src/playtime-parse";
import {
  playedSeconds,
  ageSeconds,
  running,
  startPlaytimeClock,
} from "@/web/addon-core/src/playtime-state";

defineProps<{ config: PlaytimeWidget }>();

const t = at;
const settings = computed(() => addonConfig().playtime);

startPlaytimeClock();
</script>
