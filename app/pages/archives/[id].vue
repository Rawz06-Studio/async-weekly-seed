<script setup lang="ts">
import type { ArchiveDetailDto } from '#shared/types'

const route = useRoute()
const { data, error } = await useFetch<ArchiveDetailDto>(
  `/api/archives/${route.params.id}`,
)

if (error.value) {
  throw createError({
    statusCode: error.value.statusCode ?? 500,
    statusMessage:
      error.value.statusCode === 404
        ? 'Archive not found'
        : 'Could not load this archive',
    fatal: true,
  })
}

useSeoMeta({ title: () => `Seed #${data.value?.id} — OoTR Async Weekly` })
</script>

<template>
  <div v-if="data">
    <UButton
      to="/archives"
      icon="i-lucide-arrow-left"
      label="Back to archives"
      variant="link"
      color="neutral"
      class="mb-6 font-display text-xs tracking-widest uppercase"
    />

    <AppCard>
      <div
        class="mb-5 flex flex-wrap items-center justify-center gap-3 font-display text-xs tracking-widest text-muted"
      >
        <PresetBadge :preset="data.preset" />
        <span>{{ data.leaderboardName }}</span>
        <span>{{ formatDate(data.createdAt) }}</span>
        <span>v{{ data.version }}</span>
      </div>
      <h1
        class="mb-6 text-center font-display text-4xl font-bold tracking-wider text-primary"
      >
        Seed #{{ data.id }}
      </h1>
      <div class="flex justify-center">
        <UButton
          :to="data.seedUrl"
          target="_blank"
          rel="noopener noreferrer"
          icon="i-lucide-download"
          label="Download seed"
          variant="outline"
          class="font-display tracking-wider uppercase"
        />
      </div>

      <template v-if="data.francoOptions?.length">
        <div class="gold-line my-8" />
        <FrancoOptions :options="data.francoOptions" :preset="data.preset" />
      </template>

      <div class="gold-line my-8" />

      <p
        v-if="!data.scores.length"
        class="py-10 text-center font-display italic tracking-wide text-muted"
      >
        No times were recorded for this seed.
      </p>
      <StandingsTable v-else :scores="data.scores" />

      <UAlert
        class="mt-8"
        icon="i-lucide-lock"
        color="primary"
        variant="subtle"
        title="This seed is closed — no further submissions accepted."
        :ui="{ title: 'font-display tracking-widest uppercase text-xs' }"
      />
    </AppCard>
  </div>
</template>
