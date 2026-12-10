<script setup lang="ts">
import type { AdminLeaderboardDto, ScoreDto } from '#shared/types'

definePageMeta({ middleware: 'admin' })
useSeoMeta({ title: 'Admin — OoTR Async Weekly', robots: 'noindex' })

const toast = useToast()
const { data, refresh } = await useFetch<AdminLeaderboardDto[]>('/api/admin/leaderboards')

const busy = ref<string | null>(null)
const tab = ref('leaderboards')
const tabs = [
  {
    label: 'Leaderboards',
    value: 'leaderboards',
    icon: 'i-lucide-trophy',
    slot: 'leaderboards' as const,
  },
  {
    label: 'Presets',
    value: 'presets',
    icon: 'i-lucide-scroll-text',
    slot: 'presets' as const,
  },
]

function managePresets() {
  creating.value = false
  editing.value = null
  tab.value = 'presets'
}
const creating = ref(false)
const editing = ref<AdminLeaderboardDto | null>(null)
const confirmRotate = ref<AdminLeaderboardDto | null>(null)

async function run(key: string, action: () => Promise<unknown>, success: string) {
  busy.value = key
  try {
    await action()
    toast.add({ title: success, color: 'success' })
    await refresh()
    return true
  } catch (err) {
    toast.add({
      title: 'Action failed',
      description: apiErrorMessage(err),
      color: 'error',
    })
    return false
  } finally {
    busy.value = null
  }
}

const toggle = (lb: AdminLeaderboardDto) =>
  run(
    `toggle-${lb.id}`,
    () =>
      $fetch(`/api/admin/leaderboards/${lb.id}`, {
        method: 'PATCH',
        body: { isActive: !lb.isActive },
      }),
    `${lb.name} is now ${lb.isActive ? 'hidden' : 'visible'}`,
  )

async function rotate() {
  const lb = confirmRotate.value
  if (!lb) return
  confirmRotate.value = null
  await run(
    `rotate-${lb.id}`,
    () => $fetch(`/api/admin/leaderboards/${lb.id}/rotate`, { method: 'POST' }),
    `New seed generated for ${lb.name}`,
  )
}

const resetQueue = (lb: AdminLeaderboardDto) =>
  run(
    `queue-${lb.id}`,
    () => $fetch(`/api/admin/leaderboards/${lb.id}/reset-queue`, { method: 'POST' }),
    `Queue redrawn for ${lb.name}`,
  )

const deleteScore = (score: ScoreDto) =>
  run(
    `score-${score.id}`,
    () => $fetch(`/api/admin/scores/${score.id}`, { method: 'DELETE' }),
    `Score of ${score.playerName} deleted`,
  )

async function create(body: { name: string; presetWeights: Record<string, number> }) {
  if (
    await run(
      'create',
      () => $fetch('/api/admin/leaderboards', { method: 'POST', body }),
      `${body.name} created`,
    )
  ) {
    creating.value = false
  }
}

async function save(body: { name: string; presetWeights: Record<string, number> }) {
  const lb = editing.value
  if (!lb) return
  if (
    await run(
      `edit-${lb.id}`,
      () => $fetch(`/api/admin/leaderboards/${lb.id}`, { method: 'PATCH', body }),
      `${body.name} saved`,
    )
  ) {
    editing.value = null
  }
}
</script>

<template>
  <div>
    <PageTitle title="Admin" description="Leaderboards, rotations & moderation" />

    <UTabs
      v-model="tab"
      :items="tabs"
      variant="link"
      :ui="{ list: 'mb-6', trigger: 'font-display text-xs tracking-widest uppercase' }"
    >
      <template #leaderboards>
        <div class="mb-6 flex justify-end">
          <UButton
            icon="i-lucide-plus"
            label="New leaderboard"
            @click="creating = true"
          />
        </div>

        <div class="space-y-6">
          <AppCard v-for="lb in data" :key="lb.id">
            <template #header>
              <div class="flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center gap-3">
                  <h2 class="font-display text-xl font-bold text-highlighted">
                    {{ lb.name }}
                  </h2>
                  <UBadge
                    :color="lb.isActive ? 'success' : 'neutral'"
                    variant="subtle"
                    :label="lb.isActive ? 'Visible' : 'Hidden'"
                  />
                </div>
                <div class="flex flex-wrap gap-2">
                  <UButton
                    icon="i-lucide-refresh-cw"
                    label="Generate new seed"
                    :loading="busy === `rotate-${lb.id}`"
                    :disabled="!lb.isActive"
                    @click="confirmRotate = lb"
                  />
                  <UButton
                    icon="i-lucide-pencil"
                    label="Edit"
                    color="neutral"
                    variant="outline"
                    @click="editing = lb"
                  />
                  <UButton
                    :icon="lb.isActive ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                    :label="lb.isActive ? 'Hide' : 'Show'"
                    color="neutral"
                    variant="outline"
                    :loading="busy === `toggle-${lb.id}`"
                    @click="toggle(lb)"
                  />
                </div>
              </div>
            </template>

            <div class="grid gap-8 lg:grid-cols-[1fr_2fr]">
              <div>
                <div class="mb-3 flex items-center justify-between">
                  <SectionTitle class="mb-0">Upcoming queue</SectionTitle>
                  <UButton
                    icon="i-lucide-dices"
                    label="Redraw"
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    :loading="busy === `queue-${lb.id}`"
                    @click="resetQueue(lb)"
                  />
                </div>
                <ol class="space-y-2">
                  <li
                    v-for="(preset, i) in lb.queue"
                    :key="i"
                    class="flex items-center gap-3"
                  >
                    <span class="w-5 font-mono text-xs text-muted">{{ i + 1 }}.</span>
                    <PresetBadge :preset="preset" size="sm" />
                  </li>
                  <li v-if="!lb.queue.length" class="text-sm italic text-muted">
                    Empty queue
                  </li>
                </ol>
              </div>

              <div>
                <SectionTitle>Current seed</SectionTitle>
                <template v-if="lb.currentSeed">
                  <div class="mb-4 flex flex-wrap items-center gap-3 text-sm text-muted">
                    <PresetBadge :preset="lb.currentSeed.preset" size="sm" />
                    <span>#{{ lb.currentSeed.id }}</span>
                    <span>v{{ lb.currentSeed.version }}</span>
                    <span>{{ formatDateTime(lb.currentSeed.createdAt) }}</span>
                    <ULink
                      :to="lb.currentSeed.seedUrl"
                      target="_blank"
                      class="text-primary"
                      >Seed link ↗</ULink
                    >
                  </div>
                  <StandingsTable
                    :scores="lb.currentSeed.scores"
                    deletable
                    show-submitted
                    @delete="deleteScore"
                  />
                </template>
                <p v-else class="text-sm italic text-muted">
                  No open seed — generate one.
                </p>
              </div>
            </div>
          </AppCard>
        </div>
      </template>

      <template #presets>
        <PresetsManager @changed="refresh()" />
      </template>
    </UTabs>

    <UModal v-model:open="creating" title="New leaderboard">
      <template #body>
        <LeaderboardForm
          submit-label="Create"
          @submit="create"
          @manage-presets="managePresets"
        />
      </template>
    </UModal>

    <UModal
      :open="!!editing"
      :title="`Edit ${editing?.name}`"
      @update:open="(v) => !v && (editing = null)"
    >
      <template #body>
        <LeaderboardForm
          v-if="editing"
          :initial="{ name: editing.name, presetWeights: editing.presetWeights }"
          submit-label="Save"
          @submit="save"
          @manage-presets="managePresets"
        />
        <p class="mt-4 text-xs text-muted">
          Changing weights does not touch the existing queue — use “Redraw” afterwards if
          needed.
        </p>
      </template>
    </UModal>

    <UModal
      :open="!!confirmRotate"
      :title="`Generate a new seed for ${confirmRotate?.name}?`"
      description="The current seed will be closed and archived with its standings. The next preset of the queue is used."
      @update:open="(v) => !v && (confirmRotate = null)"
    >
      <template #footer>
        <div class="flex w-full justify-end gap-2">
          <UButton
            label="Cancel"
            color="neutral"
            variant="ghost"
            @click="confirmRotate = null"
          />
          <UButton label="Generate" icon="i-lucide-refresh-cw" @click="rotate" />
        </div>
      </template>
    </UModal>
  </div>
</template>
