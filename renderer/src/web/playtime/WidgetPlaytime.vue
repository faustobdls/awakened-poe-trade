<template>
  <Widget :config="config" move-handles="center" :inline-edit="false" :hideable="false">
    <div class="widget-default-style px-2 py-1 text-gray-100 leading-5" style="background: rgba(10, 10, 10, 0.85);">
      <template v-if="playedSeconds !== null || ageSeconds !== null">
        <div v-if="playedSeconds !== null" class="flex justify-between gap-x-4">
          <span class="text-gray-500">played</span>
          <span class="font-mono" :class="running ? '' : 'text-gray-500'">
            {{ formatClock(playedSeconds) }}<span v-if="!running" class="text-xs"> paused</span>
          </span>
        </div>
        <div v-if="ageSeconds !== null" class="flex justify-between gap-x-4">
          <span class="text-gray-500">age</span>
          <span class="font-mono">{{ formatLong(ageSeconds) }}</span>
        </div>
        <div v-if="playedSeconds === null" class="text-gray-500 text-sm">type /played</div>
        <div v-if="ageSeconds === null" class="text-gray-500 text-sm">type /age</div>
      </template>
      <div v-else class="text-gray-500 text-sm">type /played and /age in the game</div>
    </div>
  </Widget>
</template>

<script lang="ts">
import type { WidgetSpec, Widget as WidgetConfig, Anchor } from '../overlay/interfaces'

interface PlaytimeWidget extends WidgetConfig {
  anchor: Anchor
}

export default {
  widget: {
    type: 'playtime',
    instances: 'single',
    trNameKey: 'playtime.name',
    initInstance: (): PlaytimeWidget => {
      return {
        wmId: 0,
        wmType: 'playtime',
        wmTitle: '',
        wmWants: 'show',
        wmZorder: null,
        wmFlags: [],
        // Top-left corner; move it with Shift + Space -> Move.
        anchor: {
          pos: 'tl',
          x: 0.5,
          y: 1
        }
      }
    }
  } satisfies WidgetSpec
}
</script>

<script setup lang="ts">
import Widget from '../overlay/Widget.vue'
import { formatClock, formatLong } from './playtime-parse'
import { playedSeconds, ageSeconds, running, startPlaytimeClock } from './playtime-state'

defineProps<{ config: PlaytimeWidget }>()

startPlaytimeClock()
</script>
