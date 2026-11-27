<template>
  <div class="max-w-md p-2">
    <div class="mb-4 p-2 bg-slate-800 rounded text-sm">
      {{ t("settings.log_warning") }}
    </div>
    <div class="mb-4">
      <div class="flex-1 mb-1">{{ t("settings.ui_language") }}</div>
      <select v-model="addon.uiLanguage" class="p-1 rounded bg-gray-700 w-48">
        <option value="game">{{ t("settings.ui_language_game") }}</option>
        <option value="en">English</option>
        <option value="pt-BR">Português (Brasil)</option>
      </select>
    </div>

    <hr class="mb-4 mx-8 border-gray-700" />

    <div class="mb-1 font-bold">{{ t("campaign.name") }}</div>
    <ui-checkbox class="mb-2" v-model="addon.campaign.enabled">{{
      t("settings.enabled")
    }}</ui-checkbox>
    <template v-if="addon.campaign.enabled">
      <ui-checkbox class="mb-2" v-model="addon.campaign.showList">{{
        t("settings.show_list")
      }}</ui-checkbox>
      <div class="mb-4">
        <div class="mb-1">
          {{ t("settings.size") }}: {{ percent(addon.campaign.scale) }}
        </div>
        <input
          type="range"
          :min="SCALE_MIN"
          :max="SCALE_MAX"
          step="0.05"
          v-model.number="addon.campaign.scale"
          class="w-48"
        />
      </div>
    </template>
    <div v-else class="mb-4" />

    <div class="mb-1 font-bold">{{ t("playtime.name") }}</div>
    <ui-checkbox class="mb-2" v-model="addon.playtime.enabled">{{
      t("settings.enabled")
    }}</ui-checkbox>
    <template v-if="addon.playtime.enabled">
      <ui-checkbox class="mb-2" v-model="addon.playtime.showAge">{{
        t("settings.show_age")
      }}</ui-checkbox>
      <div class="mb-4">
        <div class="mb-1">
          {{ t("settings.size") }}: {{ percent(addon.playtime.scale) }}
        </div>
        <input
          type="range"
          :min="SCALE_MIN"
          :max="SCALE_MAX"
          step="0.05"
          v-model.number="addon.playtime.scale"
          class="w-48"
        />
      </div>
    </template>
    <div v-else class="mb-4" />

    <div class="mb-1 font-bold">{{ t("deaths.name") }}</div>
    <ui-checkbox class="mb-2" v-model="addon.deaths.enabled">{{
      t("settings.enabled")
    }}</ui-checkbox>
    <template v-if="addon.deaths.enabled">
      <div class="mb-2">
        <div class="mb-1">{{ t("settings.character") }}</div>
        <input
          v-model.trim="addon.deaths.character"
          maxlength="64"
          class="rounded bg-gray-900 px-1 block w-48 font-sans"
          :placeholder="t('settings.character_auto')"
        />
        <div class="text-gray-500 text-sm">
          {{ t("settings.character_hint") }}
        </div>
      </div>
      <div class="mb-4">
        <div class="mb-1">
          {{ t("settings.size") }}: {{ percent(addon.deaths.scale) }}
        </div>
        <input
          type="range"
          :min="SCALE_MIN"
          :max="SCALE_MAX"
          step="0.05"
          v-model.number="addon.deaths.scale"
          class="w-48"
        />
      </div>
    </template>

    <details class="mt-6 text-xs text-gray-400">
      <summary class="cursor-pointer">Diagnostics</summary>
      <div class="mt-1">
        Lines received from the game log: {{ debug.lines }}
        <span v-if="debug.lines === 0" class="text-red-400">
          (none: the app is not receiving the log)
        </span>
      </div>
      <div v-if="debug.lastLine" class="break-all">
        Last line: {{ debug.lastLine }}
      </div>
      <div class="mt-1">
        Zone: {{ zoneName }} / area level {{ areaLevel }} / player level
        {{ playerLevel }}
      </div>
      <div class="mt-1 font-bold">Recognised events</div>
      <div v-for="e in debug.events" :key="e">{{ e }}</div>
      <div v-if="!debug.events.length">(nothing yet)</div>
      <template v-if="debug.errors.length">
        <div class="mt-1 font-bold text-red-400">Errors</div>
        <div v-for="e in debug.errors" :key="e" class="text-red-400 break-all">
          {{ e }}
        </div>
      </template>
    </details>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";
import { at } from "@/web/addon/addon-strings";
import UiCheckbox from "@/web/ui/UiCheckbox.vue";
import { configProp } from "./utils";
import { SCALE_MIN, SCALE_MAX } from "@/web/addon/addon-config";
import { addonDebug } from "@/web/addon/addon-debug";
import { useClientLog } from "@/web/client-log/client-log";

export default defineComponent({
  name: "Counters",
  components: { UiCheckbox },
  props: configProp(),
  setup(props) {
    const t = at;
    const { zoneName, areaLevel, playerLevel } = useClientLog();

    return {
      t,
      debug: addonDebug,
      zoneName,
      areaLevel,
      playerLevel,
      addon: computed(() => props.config.addon),
      SCALE_MIN,
      SCALE_MAX,
      percent: (scale: number) => `${Math.round(scale * 100)}%`,
    };
  },
});
</script>
