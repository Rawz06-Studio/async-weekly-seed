<script setup lang="ts">
import type { PresetDto } from '#shared/types'
import type { PresetFormValue } from './PresetForm.vue'

const emit = defineEmits<{ changed: [] }>()

const toast = useToast()
const { presets, refresh } = usePresets()

const creating = ref(false)
const editing = ref<PresetDto | null>(null)
const busy = ref<string | null>(null)
const showHidden = ref(true)

const visibleList = computed(() =>
  showHidden.value ? presets.value : presets.value.filter((p) => p.isActive),
)

async function run(key: string, action: () => Promise<unknown>, success: string) {
  busy.value = key
  try {
    await action()
    await refresh()
    emit('changed')
    toast.add({ title: success, color: 'success' })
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

const toggle = (preset: PresetDto) =>
  run(
    preset.key,
    () =>
      $fetch(`/api/admin/presets/${preset.key}`, {
        method: 'PATCH',
        body: { isActive: !preset.isActive },
      }),
    preset.isActive
      ? `${preset.label} hidden — removed from the upcoming queues`
      : `${preset.label} is visible again`,
  )

async function create(body: PresetFormValue) {
  if (
    await run(
      'create',
      () => $fetch('/api/admin/presets', { method: 'POST', body }),
      `${presetLabel(body.key)} created`,
    )
  ) {
    creating.value = false
  }
}

async function save(body: PresetFormValue) {
  const preset = editing.value
  if (!preset) return
  const ok = await run(
    preset.key,
    () =>
      $fetch(`/api/admin/presets/${preset.key}`, {
        method: 'PATCH',
        body: { description: body.description, color: body.color, apiPath: body.apiPath },
      }),
    `${preset.label} saved`,
  )
  if (ok) editing.value = null
}
</script>

<template>
  <AppCard>
    <template #header>
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="font-display text-xl font-bold text-highlighted">Presets</h2>
          <p class="mt-1 text-sm text-muted">
            Hidden presets are never drawn and disappear from the leaderboard editor.
            Their weights are kept.
          </p>
        </div>
        <div class="flex items-center gap-4">
          <USwitch v-model="showHidden" label="Show hidden" />
          <UButton icon="i-lucide-plus" label="New preset" @click="creating = true" />
        </div>
      </div>
    </template>

    <ul class="divide-y divide-default">
      <li
        v-for="preset in visibleList"
        :key="preset.key"
        class="flex flex-wrap items-center gap-4 py-3"
        :class="{ 'opacity-50': !preset.isActive }"
      >
        <PresetBadge :preset="preset.key" class="w-36 justify-center" />
        <p class="min-w-48 flex-1 text-sm text-muted">
          {{ preset.description || '—' }}
          <span class="mt-1 block font-mono text-xs text-dimmed"
            >GET {{ preset.apiPath }}</span
          >
        </p>
        <div class="flex items-center gap-2">
          <USwitch
            :model-value="preset.isActive"
            :loading="busy === preset.key"
            :label="preset.isActive ? 'Visible' : 'Hidden'"
            @update:model-value="toggle(preset)"
          />
          <UButton
            icon="i-lucide-pencil"
            color="neutral"
            variant="ghost"
            :aria-label="`Edit ${preset.label}`"
            @click="editing = preset"
          />
        </div>
      </li>
    </ul>

    <UModal v-model:open="creating" title="New preset">
      <template #body>
        <PresetForm @submit="create" />
      </template>
    </UModal>

    <UModal
      :open="!!editing"
      :title="`Edit ${editing?.label}`"
      @update:open="(v) => !v && (editing = null)"
    >
      <template #body>
        <PresetForm v-if="editing" :preset="editing" @submit="save" />
      </template>
    </UModal>
  </AppCard>
</template>
