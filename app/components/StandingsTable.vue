<script setup lang="ts">
import { h } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { ScoreDto } from '#shared/types'

const props = withDefaults(
  defineProps<{
    scores: ScoreDto[]
    /** When false only the player list is shown (spoiler-free) */
    revealTimes?: boolean
    showSubmitted?: boolean
    highlightDiscordId?: string | null
    deletable?: boolean
  }>(),
  { revealTimes: true, showSubmitted: false, highlightDiscordId: null, deletable: false },
)

const emit = defineEmits<{ delete: [score: ScoreDto] }>()

const rows = computed<RankedScore[]>(() =>
  props.revealTimes
    ? rankScores(props.scores)
    : [...props.scores]
        .sort((a, b) => a.playerName.localeCompare(b.playerName))
        .map((s) => ({ ...s, rank: null })),
)

// Explicit node: an empty-string header hydrates differently on server and client
const actionsColumn: TableColumn<RankedScore> = {
  id: 'actions',
  header: () => h('span', { class: 'sr-only' }, 'Actions'),
}

const columns = computed<TableColumn<RankedScore>[]>(() => {
  if (!props.revealTimes) {
    return [
      { accessorKey: 'playerName', header: 'Player' },
      ...(props.deletable ? [actionsColumn] : []),
    ]
  }
  return [
    { accessorKey: 'rank', header: '#', meta: { class: { th: 'w-12' } } },
    { accessorKey: 'playerName', header: 'Player' },
    {
      accessorKey: 'time',
      header: 'Time',
      meta: { class: { th: 'text-right', td: 'text-right' } },
    },
    {
      accessorKey: 'vodUrl',
      header: 'VOD',
      meta: { class: { th: 'text-center', td: 'text-center' } },
    },
    { accessorKey: 'comment', header: 'Comment' },
    ...(props.showSubmitted
      ? [
          {
            accessorKey: 'createdAt',
            header: 'Submitted',
            meta: { class: { th: 'text-right', td: 'text-right' } },
          },
        ]
      : []),
    ...(props.deletable ? [actionsColumn] : []),
  ]
})

function rankClass(rank: number | null) {
  if (rank === null) return 'text-dimmed'
  return (
    {
      1: 'text-amber-500 dark:text-amber-400',
      2: 'text-stone-400 dark:text-gray-300',
      3: 'text-amber-700',
    }[rank] ?? 'text-muted'
  )
}
</script>

<template>
  <UTable
    :data="rows"
    :columns="columns"
    :meta="{
      class: {
        tr: (row) =>
          row.original.discordId === highlightDiscordId ? 'bg-primary/10' : '',
      },
    }"
    :ui="{
      th: 'font-display text-xs tracking-widest uppercase text-muted',
      td: 'text-default',
    }"
  >
    <template #rank-cell="{ row }">
      <span class="text-sm font-bold tabular-nums" :class="rankClass(row.original.rank)">
        {{ row.original.rank ?? '—' }}
      </span>
    </template>

    <template #playerName-cell="{ row }">
      <div class="flex items-center gap-2">
        <UAvatar
          :src="row.original.avatarUrl ?? undefined"
          :alt="row.original.playerName"
          size="xs"
        />
        <span class="font-semibold text-highlighted">{{ row.original.playerName }}</span>
      </div>
    </template>

    <template #time-cell="{ row }">
      <span
        class="font-mono text-sm"
        :class="row.original.time === null ? 'italic text-error' : 'text-primary'"
      >
        {{ formatTime(row.original.time) }}
      </span>
    </template>

    <template #vodUrl-cell="{ row }">
      <UButton
        v-if="row.original.vodUrl"
        :to="row.original.vodUrl"
        target="_blank"
        rel="noopener noreferrer"
        icon="i-lucide-circle-play"
        color="primary"
        variant="ghost"
        size="sm"
        :aria-label="`VOD of ${row.original.playerName}`"
      />
      <span v-else class="text-dimmed">—</span>
    </template>

    <template #comment-cell="{ row }">
      <span class="text-sm italic text-muted whitespace-normal">{{
        row.original.comment || '—'
      }}</span>
    </template>

    <template #createdAt-cell="{ row }">
      <span class="font-mono text-xs text-muted whitespace-nowrap">
        {{ formatShortDateTime(row.original.updatedAt) }}
      </span>
    </template>

    <template #actions-cell="{ row }">
      <div class="flex justify-end">
        <UButton
          icon="i-lucide-trash-2"
          color="error"
          variant="ghost"
          size="sm"
          :aria-label="`Delete the score of ${row.original.playerName}`"
          @click="emit('delete', row.original)"
        />
      </div>
    </template>

    <template #empty>
      <p class="py-6 font-display italic tracking-wide text-muted">No times recorded.</p>
    </template>
  </UTable>
</template>
