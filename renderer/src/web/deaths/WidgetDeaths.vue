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
      <div class="flex items-center justify-between gap-x-4">
        <span class="text-gray-500">{{ t("deaths.label") }}</span>
        <span class="font-mono text-red-400 text-lg">{{
          stats ? stats.deaths : 0
        }}</span>
      </div>
      <div v-if="name" class="text-gray-500 text-xs leading-4">
        {{ name
        }}<template v-if="stats?.className">
          &middot; {{ stats.className
          }}<template v-if="stats.level"> {{ stats.level }}</template></template
        >
      </div>
      <div v-else class="text-gray-500 text-xs leading-4">
        {{ t("deaths.waiting") }}
      </div>
      <div v-if="name" class="flex justify-between text-xs text-gray-600">
        <button
          class="hover:text-gray-300 px-1"
          :title="t('deaths.remove')"
          @click="addDeath(-1)"
        >
          &minus;1
        </button>
        <button
          class="hover:text-gray-300 px-1"
          :title="t('deaths.add')"
          @click="addDeath(1)"
        >
          +1
        </button>
        <button
          class="hover:text-gray-300 px-1"
          :title="t('deaths.reset_hint')"
          @click="resetDeaths"
        >
          {{ t("deaths.reset") }}
        </button>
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

interface DeathsWidget extends WidgetConfig {
  anchor: Anchor;
}

export default {
  widget: {
    type: "deaths",
    instances: "single",
    trNameKey: "Death counter",
    initInstance: (): DeathsWidget => {
      return {
        wmId: 0,
        wmType: "deaths",
        wmTitle: "",
        wmWants: "show",
        wmZorder: null,
        wmFlags: [],
        // Top-left, under the play time widget; move it with Shift + Space -> Move.
        anchor: {
          pos: "tl",
          x: 0.5,
          y: 8,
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
import {
  trackedName as name,
  trackedStats as stats,
  addDeath,
  resetDeaths,
} from "@/web/addon-core/src/deaths-state";

defineProps<{ config: DeathsWidget }>();

const t = at;
const settings = computed(() => addonConfig().deaths);
</script>
