<script setup lang="ts">
import { z } from 'zod'

const props = defineProps<{
  initial?: { name: string; presetWeights: Record<string, number> }
  submitLabel: string
}>()
const emit = defineEmits<{
  submit: [value: { name: string; presetWeights: Record<string, number> }]
  managePresets: []
}>()

const { active } = usePresets()
const source = props.initial?.presetWeights ?? DEFAULT_PRESET_WEIGHTS

// Only visible presets are editable; the server keeps the weights of hidden ones.
const state = reactive({
  name: props.initial?.name ?? '',
  weights: Object.fromEntries(
    active.value.map((p) => [p.key, source[p.key] ?? 0]),
  ) as Record<string, number>,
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

function onSubmit() {
  emit('submit', { name: state.name.trim(), presetWeights: { ...state.weights } })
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
      help="Weight 0 leaves the preset out of the draw."
    >
      <div class="space-y-2">
        <div v-for="preset in active" :key="preset.key" class="flex items-center gap-3">
          <PresetBadge :preset="preset.key" class="w-36 justify-center" />
          <UInputNumber
            v-model="state.weights[preset.key]"
            :min="0"
            :step="5"
            class="w-32"
          />
          <span class="w-12 text-right font-mono text-xs text-muted">
            {{
              total ? Math.round(((state.weights[preset.key] || 0) / total) * 100) : 0
            }}%
          </span>
        </div>
        <p v-if="!active.length" class="text-sm italic text-muted">No visible preset.</p>
      </div>
    </UFormField>

    <div class="flex items-center justify-between gap-2">
      <UButton
        label="Manage presets"
        icon="i-lucide-settings-2"
        color="neutral"
        variant="link"
        @click="emit('managePresets')"
      />
      <UButton type="submit" :label="submitLabel" />
    </div>
  </UForm>
</template>
