<script setup lang="ts">
import type { LeaderboardRulesetsDto } from '#shared/types'

useSeoMeta({ title: 'Rulesets — OoTR Async Weekly' })

const { data } = await useFetch<LeaderboardRulesetsDto[]>('/api/rulesets')
const { byKey } = usePresets()
</script>

<template>
  <div class="mx-auto max-w-3xl">
    <PageTitle
      title="Rulesets"
      description="Available presets & their draw probabilities"
    />

    <UEmpty
      v-if="!data?.length"
      icon="i-lucide-scroll"
      title="No leaderboard configured yet."
      variant="naked"
      :ui="{ title: 'font-display text-xl' }"
    />

    <LeaderboardTabs v-else :leaderboards="data" cookie="rulesets-lb">
      <template #default="{ leaderboard: lb }">
        <div class="space-y-4">
          <AppCard
            v-for="ruleset in lb.rulesets"
            :key="ruleset.key"
            :ui="{ body: 'p-6 sm:p-6' }"
          >
            <div class="mb-3 flex items-center justify-between">
              <PresetBadge :preset="ruleset.key" />
              <span class="font-display text-2xl font-bold text-primary"
                >{{ ruleset.probability }}%</span
              >
            </div>
            <p class="mb-4 text-sm leading-relaxed text-muted">
              {{ ruleset.description }}
            </p>
            <div class="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
              <div
                class="h-full rounded-full transition-all duration-500"
                :class="presetColor(byKey.get(ruleset.key)?.color).barClass"
                :style="{ width: `${ruleset.probability}%` }"
              />
            </div>
          </AppCard>
        </div>
      </template>
    </LeaderboardTabs>

    <p class="mt-10 text-center font-display text-xs tracking-widest text-muted">
      A new preset is drawn automatically each week using weighted random selection.
    </p>
  </div>
</template>
