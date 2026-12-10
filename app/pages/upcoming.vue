<script setup lang="ts">
import type { UpcomingDto } from '#shared/types'

useSeoMeta({ title: 'Upcoming seeds — OoTR Async Weekly' })

const { data } = await useFetch<UpcomingDto>('/api/upcoming')
</script>

<template>
  <div class="mx-auto max-w-3xl">
    <PageTitle
      title="Upcoming Seeds"
      description="Presets already drawn for the coming weeks"
    />

    <UEmpty
      v-if="!data?.rows.length"
      icon="i-lucide-calendar-x"
      title="No upcoming presets scheduled yet."
      variant="naked"
      :ui="{ title: 'font-display text-xl' }"
    />

    <template v-else>
      <AppCard :ui="{ body: 'p-0 sm:p-0' }">
        <div class="overflow-x-auto">
          <table class="w-full text-left">
            <thead>
              <tr
                class="border-b border-default font-display text-xs tracking-widest uppercase text-muted"
              >
                <th class="px-6 pt-5 pb-3">#</th>
                <th class="px-4 pt-5 pb-3">Date</th>
                <th
                  class="px-3 pt-5 pb-3 font-mono text-xs normal-case tracking-normal text-dimmed"
                >
                  Time (Paris)
                </th>
                <th v-for="lb in data.leaderboards" :key="lb.id" class="px-4 pt-5 pb-3">
                  {{ lb.name }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(row, index) in data.rows"
                :key="row.date"
                class="border-b border-default transition-colors last:border-0 hover:bg-elevated/50"
              >
                <td class="px-6 py-4 font-display text-sm font-semibold text-muted">
                  {{ index + 1 }}
                </td>
                <td class="px-4 py-4 font-display text-sm font-semibold text-highlighted">
                  {{ formatLongDate(row.date) }}
                </td>
                <td class="px-3 py-4 font-mono text-xs text-muted">
                  {{ formatClock(row.date) }}
                </td>
                <td v-for="(preset, i) in row.presets" :key="i" class="px-4 py-4">
                  <PresetBadge v-if="preset" :preset="preset" />
                  <span v-else class="text-dimmed">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </AppCard>

      <UAlert
        class="mt-4"
        icon="i-lucide-triangle-alert"
        color="warning"
        variant="subtle"
        description="These presets are indicative only. The queue may be redrawn at any time — for instance when a new tournament is announced or settings are updated."
      />
    </template>
  </div>
</template>
