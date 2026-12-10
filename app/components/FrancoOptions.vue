<script setup lang="ts">
import type { FrancoOption } from '#shared/types'

const props = defineProps<{ options: FrancoOption[]; preset: string }>()
const hard = computed(() => props.preset === 'seed_franco_hard')
</script>

<template>
  <div>
    <SectionTitle>Francophone Tournament — Drawn Options</SectionTitle>
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <div
        v-for="opt in options"
        :key="opt.label"
        class="rounded-lg border p-4"
        :class="
          hard
            ? 'border-orange-200 bg-orange-50/50 dark:border-orange-800/40 dark:bg-orange-900/10'
            : 'border-violet-200 bg-violet-50/50 dark:border-violet-800/40 dark:bg-violet-900/10'
        "
      >
        <p
          class="mb-1 font-display text-sm font-semibold"
          :class="
            hard
              ? 'text-orange-700 dark:text-orange-300'
              : 'text-violet-700 dark:text-violet-300'
          "
        >
          {{ opt.label }}
        </p>
        <p class="mb-3 text-sm text-muted">{{ opt.description }}</p>
        <dl class="space-y-0.5 font-mono text-xs">
          <div v-for="(value, key) in opt.settingsToApply" :key="key" class="flex gap-1">
            <dt class="text-dimmed">{{ key }}:</dt>
            <dd
              :class="
                hard
                  ? 'text-orange-600 dark:text-orange-400'
                  : 'text-violet-600 dark:text-violet-400'
              "
            >
              {{ JSON.stringify(value) }}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  </div>
</template>
