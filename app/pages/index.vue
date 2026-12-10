<script setup lang="ts">
import type { HomeDto } from '#shared/types'

useSeoMeta({ title: 'Weekly Seed — OoTR Async Weekly' })

const { data, refresh } = await useFetch<HomeDto>('/api/home', { key: 'home' })
const { user } = useUserSession()

const revealed = ref<Record<number, boolean>>({})

function myScore(lb: HomeDto['leaderboards'][number]) {
  return lb.seed?.scores.find((s) => s.discordId === user.value?.discordId) ?? null
}

/** Once the rotation time is reached, poll until the new seed shows up. */
async function onRotationReached() {
  const previous = data.value?.nextSeedAt
  for (let i = 0; i < 12 && data.value?.nextSeedAt === previous; i++) {
    await new Promise((r) => setTimeout(r, 10_000))
    await refresh()
  }
}
</script>

<template>
  <div>
    <UEmpty
      v-if="!data?.leaderboards.length"
      icon="i-lucide-hourglass"
      title="No active seed at the moment."
      description="Come back later, brave adventurer."
      variant="naked"
      :ui="{ title: 'font-display text-2xl' }"
    />

    <LeaderboardTabs v-else :leaderboards="data.leaderboards" cookie="home-lb">
      <template #default="{ leaderboard: lb }">
        <AppCard v-if="lb.seed">
          <!-- Seed info -->
          <h1
            class="mb-8 text-center font-display text-4xl font-bold tracking-wider text-primary"
          >
            Weekly Seed
          </h1>
          <div class="flex flex-wrap items-center justify-center gap-10">
            <StatItem label="Preset" value="">
              <PresetBadge :preset="lb.seed.preset" size="lg" />
            </StatItem>
            <StatItem label="Version" :value="lb.seed.version" />
            <StatItem label="Generated" :value="formatDateTime(lb.seed.createdAt)" />
            <StatItem
              v-if="data.nextSeedAt"
              label="Next seed"
              :value="formatShortDateTime(data.nextSeedAt)"
            >
              <template #hint>
                <ClientOnly>
                  <RotationCountdown :to="data.nextSeedAt" @reached="onRotationReached" />
                </ClientOnly>
              </template>
            </StatItem>
            <UButton
              :to="lb.seed.seedUrl"
              target="_blank"
              rel="noopener noreferrer"
              icon="i-lucide-download"
              label="Download seed"
              size="xl"
              class="font-display font-bold tracking-wider uppercase shadow-md shadow-amber-200 dark:shadow-amber-900/40"
            />
          </div>

          <div class="gold-line my-8" />

          <SubmitScoreForm
            :seed-id="lb.seed.id"
            :existing="myScore(lb)"
            @saved="refresh()"
          />

          <template v-if="lb.seed.francoOptions?.length">
            <div class="gold-line my-8" />
            <FrancoOptions :options="lb.seed.francoOptions" :preset="lb.seed.preset" />
          </template>

          <div class="gold-line my-8" />

          <!-- Standings -->
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2
              class="font-display text-sm font-semibold tracking-widest uppercase text-primary"
            >
              Weekly standings
              <span
                class="ml-2 font-sans text-xs font-normal normal-case tracking-normal text-muted"
              >
                ({{ plural(lb.seed.scores.length, 'participant') }})
              </span>
            </h2>
            <USwitch
              v-if="lb.seed.scores.length"
              v-model="revealed[lb.id]"
              label="Reveal times"
              description="Spoilers!"
            />
          </div>

          <p
            v-if="!lb.seed.scores.length"
            class="py-10 text-center font-display italic tracking-wide text-muted"
          >
            No times recorded yet — be the first hero!
          </p>
          <StandingsTable
            v-else
            :scores="lb.seed.scores"
            :reveal-times="!!revealed[lb.id]"
            :highlight-discord-id="user?.discordId"
            show-submitted
          />
        </AppCard>

        <UEmpty
          v-else
          icon="i-lucide-hourglass"
          :title="`No active seed for ${lb.name}.`"
          description="Come back later, brave adventurer."
          variant="naked"
          :ui="{ title: 'font-display text-2xl' }"
        />
      </template>
    </LeaderboardTabs>
  </div>
</template>
