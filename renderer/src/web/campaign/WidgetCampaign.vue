<template>
  <Widget v-if="settings.enabled" :config="config" move-handles="center" :inline-edit="false" :hideable="false">
    <div class="widget-default-style p-2"
      :style="{ width: '24rem', maxHeight: '60vh', overflowY: 'auto', background: 'rgba(10, 10, 10, 0.85)', zoom: settings.scale }">
      <div v-if="loadError" class="text-red-400">{{ ui('campaign_guide', 'Campaign guide') }}: {{ loadError }}</div>
      <div v-else-if="!route || !currentVisit" class="text-gray-400">{{ ui('loading', 'Loading campaign guide...') }}</div>
      <template v-else>
        <div class="text-gray-100 font-bold leading-5">
          <span class="text-gray-500">{{ currentSection }} &middot;</span> {{ areaLabel(currentVisit.area) }}
        </div>
        <div v-if="elsewhere" class="text-gray-500 text-sm leading-4">{{ ui('now_in', 'now in:') }} {{ elsewhere }}</div>

        <ol class="mt-1">
          <li v-for="(stepIndex, n) in currentVisit.steps" :key="stepIndex"
            class="cursor-pointer leading-5 mb-1"
            @click="toggleTick(stepIndex)">
            <div class="flex gap-x-2 items-start" :class="ticks.has(stepIndex) ? 'opacity-40 line-through' : ''">
              <span class="font-mono text-orange-400 w-4 text-right shrink-0">{{ n + 1 }}</span>
              <span class="text-gray-100">
                <SegmentText v-for="(seg, k) in route.steps[stepIndex].parts" :key="k" :seg="seg" />
              </span>
            </div>
            <div v-for="(sub, s) in route.steps[stepIndex].subs" :key="s"
              class="text-gray-500 text-sm leading-4 pl-6" :class="ticks.has(stepIndex) ? 'opacity-40 line-through' : ''">
              <SegmentText v-for="(seg, k) in sub" :key="k" :seg="seg" />
            </div>
          </li>
        </ol>

        <div v-if="nextVisit" class="text-gray-500 text-sm">{{ ui('next', 'Next:') }} {{ areaLabel(nextVisit.area) }}</div>

        <div class="mt-1 flex items-center justify-between text-sm text-gray-500">
          <span>
            <button class="hover:text-gray-300 px-1" :title="ui('prev_title', 'Previous part of the route')" @click="moveCursor(-1)">&#9664;</button>
            <span class="font-mono">{{ cursor + 1 }}/{{ route.visits.length }}</span>
            <button class="hover:text-gray-300 px-1" :title="ui('next_title', 'Next part of the route')" @click="moveCursor(1)">&#9654;</button>
          </span>
          <label class="cursor-pointer hover:text-gray-300" :title="ui('league_start_title', 'Include the steps meant for the first days of a league')">
            <input type="checkbox" v-model="leagueStart" class="align-middle"> {{ ui('league_start', 'league start') }}
          </label>
          <button class="hover:text-gray-300" :title="ui('reset_title', 'Back to the beginning')" @click="resetProgress">{{ ui('reset', 'reset') }}</button>
        </div>
        <div class="text-gray-600 text-xs text-right" :title="'Route data: exile-leveling (MIT), served from our routes/ folder'">
          {{ dataSource }}
        </div>
      </template>
    </div>
  </Widget>
</template>

<script lang="ts">
import { defineComponent, h, type PropType } from 'vue'
import { term } from './helper-i18n'
import type { WidgetSpec, Widget as WidgetConfig, Anchor } from '../overlay/interfaces'
import type { Segment } from './route-parser'

interface CampaignWidget extends WidgetConfig {
  anchor: Anchor
}

// Renders one fragment as TEXT (never as HTML): the route data is third-party.
const SegmentText = defineComponent({
  props: { seg: { type: Object as PropType<Segment>, required: true } },
  setup (props) {
    return () => {
      const { kind, text, angle } = props.seg
      if (kind === 'dir') {
        return h('span', {
          class: 'text-orange-300 font-bold',
          style: { display: 'inline-block', transform: `rotate(${angle ?? 0}deg)` }
        }, '↑')
      }
      const cls = {
        text: '',
        area: 'text-blue-300',
        arena: 'text-blue-300',
        kill: 'text-red-400',
        quest: 'text-yellow-300',
        item: 'text-yellow-200',
        keyword: 'text-gray-300 font-bold'
      }[kind]
      // Only instructions are translated, never names (zones, bosses, quests, items).
      const shown = (kind === 'text' || kind === 'keyword') ? term(text) : text
      return h('span', { class: cls }, shown)
    }
  }
})

export default {
  widget: {
    type: 'campaign',
    instances: 'single',
    trNameKey: 'campaign.name',
    initInstance: (): CampaignWidget => {
      return {
        wmId: 0,
        wmType: 'campaign',
        wmTitle: '',
        wmWants: 'show',
        wmZorder: null,
        // No 'invisible-on-blur': the guide must stay on screen while playing.
        wmFlags: [],
        // Bottom-left, over the chat box (grows upwards from this corner).
        anchor: {
          pos: 'bl',
          x: 0.5,
          y: 96
        }
      }
    }
  } satisfies WidgetSpec,
  components: { SegmentText }
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import Widget from '../overlay/Widget.vue'
import {
  route, dataSource, loadError, leagueStart, cursor, currentVisit, nextVisit, ticks,
  initCampaign, moveCursor, toggleTick, resetProgress
} from './campaign-state'
import { currentAreaId, currentZone } from './zone-tracker'
import { addonConfig } from '@/web/addon-core/src/access'
import { startHelperLanguage, ui } from './helper-i18n'

const props = defineProps<{ config: CampaignWidget }>()

// Fix up configs saved by the first versions of this widget.
if (props.config.wmFlags.includes('invisible-on-blur')) {
  props.config.wmFlags = props.config.wmFlags.filter(f => f !== 'invisible-on-blur')
}
if (props.config.anchor.pos === 'tl' && props.config.anchor.x === 1 && props.config.anchor.y === 20) {
  props.config.anchor = { pos: 'bl', x: 0.5, y: 96 }
}

initCampaign()
startHelperLanguage()

const settings = computed(() => addonConfig().campaign)

function areaLabel (id: string) {
  return route.value?.areas[id]?.name ?? id
}

const currentSection = computed(() => {
  const visit = currentVisit.value
  return visit ? route.value!.steps[visit.steps[0]].section : ''
})

// When the player is somewhere that is not the part of the route being shown
// (a hideout, a selling trip to town...), say so.
const elsewhere = computed(() => {
  const visit = currentVisit.value
  if (!visit || !currentAreaId.value || currentAreaId.value === visit.area) return null
  return currentZone.value ?? currentAreaId.value
})
</script>
