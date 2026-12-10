<script setup lang="ts">
import type { ArchiveListItemDto } from '#shared/types'

useSeoMeta({ title: 'Archives — OoTR Async Weekly' })

const { data } = await useFetch<ArchiveListItemDto[]>('/api/archives')
const multipleLeaderboards = computed(
  () => new Set(data.value?.map((a) => a.leaderboardId)).size > 1,
)
</script>

<template>
  <div>
    <PageTitle title="Archives" description="Past weekly seeds & standings" />

    <UEmpty
      v-if="!data?.length"
      icon="i-lucide-archive"
      title="No archives yet."
      variant="naked"
      :ui="{ title: 'font-display text-xl' }"
    />

    <div v-else class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      <NuxtLink
        v-for="seed in data"
        :key="seed.id"
        :to="`/archives/${seed.id}`"
        class="group block rounded-xl border border-amber-200 bg-white/80 p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-md dark:border-amber-800/20 dark:bg-gray-900/70 dark:hover:border-amber-600/50"
      >
        <div class="mb-4 flex items-start justify-between">
          <PresetBadge :preset="seed.preset" />
          <span class="font-display text-xs text-muted">{{
            formatDate(seed.createdAt)
          }}</span>
        </div>
        <div
          class="mb-2 font-display text-xl font-bold text-highlighted transition-colors group-hover:text-primary"
        >
          Seed #{{ seed.id }}
        </div>
        <div class="mb-5 text-sm text-muted">
          <template v-if="multipleLeaderboards">{{ seed.leaderboardName }} · </template>
          {{ plural(seed.participants, 'participant') }}
        </div>
        <div class="gold-line" />
        <div
          class="mt-4 font-display text-xs tracking-widest uppercase text-primary/80 group-hover:text-primary"
        >
          View standings →
        </div>
      </NuxtLink>
    </div>
  </div>
</template>
