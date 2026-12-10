<script setup lang="ts">
import { z } from 'zod'

const props = defineProps<{
  initial?: { name: string; presetWeights: Record<string, number> }
  submitLabel: string
}>()
const emit = defineEmits<{
  submit: [value: { name: string; presetWeights: Record<string, number> }]
}>()

const knownPresets = Object.keys(PRESETS)

const state = reactive({
  name: props.initial?.name ?? '',
  weights: Object.fromEntries(
    [
      ...new Set([
        ...knownPresets,
        ...Object.keys(props.initial?.presetWeights ?? DEFAULT_PRESET_WEIGHTS),
      ]),
    ].map((key) => [
      key,
      (props.initial?.presetWeights ?? DEFAULT_PRESET_WEIGHTS)[key] ?? 0,
    ]),
  ) as Record<string, number>,
  newPreset: '',
})

const schema = z.object({
  name: z.string().trim().min(1, 'Required').max(60),
  weights: z
    .record(z.string(), z.number().int().min(0))
    .refine(
      (w) => Object.values(w).some((v) => v > 0),
      'At least one preset needs a weight',
    ),
})

const total = computed(() =>
  Object.values(state.weights).reduce((a, b) => a + (b || 0), 0),
)

function addPreset() {
  const key = state.newPreset.trim().toLowerCase()
  if (!/^seed_[a-z0-9_]+$/.test(key) || key in state.weights) return
  state.weights[key] = 10
  state.newPreset = ''
}

function onSubmit() {
  emit('submit', {
    name: state.name.trim(),
    presetWeights: Object.fromEntries(
      Object.entries(state.weights).filter(([, w]) => w > 0),
    ),
  })
}
</script>

<template>
  <UForm :schema="schema" :state="state" class="space-y-5" @submit="onSubmit">
    <UFormField name="name" label="Name" required>
      <UInput v-model="state.name" placeholder="Weekly" class="w-full" />
    </UFormField>

    <UFormField
      name="weights"
      label="Preset weights"
      help="Weight 0 removes the preset from the draw."
    >
      <div class="space-y-2">
        <div v-for="(_, key) in state.weights" :key="key" class="flex items-center gap-3">
          <PresetBadge :preset="String(key)" class="w-36 justify-center" />
          <UInputNumber v-model="state.weights[key]" :min="0" :step="5" class="w-32" />
          <span class="w-12 text-right font-mono text-xs text-muted">
            {{ total ? Math.round(((state.weights[key] || 0) / total) * 100) : 0 }}%
          </span>
        </div>
        <div class="flex items-center gap-2 pt-2">
          <UInput
            v-model="state.newPreset"
            placeholder="seed_new_preset"
            class="w-56 font-mono"
            @keydown.enter.prevent="addPreset"
          />
          <UButton
            icon="i-lucide-plus"
            label="Add preset"
            color="neutral"
            variant="outline"
            @click="addPreset"
          />
        </div>
      </div>
    </UFormField>

    <div class="flex justify-end">
      <UButton type="submit" :label="submitLabel" />
    </div>
  </UForm>
</template>
