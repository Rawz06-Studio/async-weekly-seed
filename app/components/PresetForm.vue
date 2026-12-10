<script setup lang="ts">
import { z } from 'zod'
import type { PresetDto } from '#shared/types'

export interface PresetFormValue {
  key: string
  description: string
  color: string
  apiPath: string
}

const props = defineProps<{ preset?: PresetDto }>()
const emit = defineEmits<{ submit: [value: PresetFormValue] }>()

const defaultPath = (key: string | null) => `/api/seed/${key ? presetLabel(key) : ''}`

const state = reactive({
  key: props.preset?.label ?? '',
  description: props.preset?.description ?? '',
  color: props.preset?.color ?? DEFAULT_PRESET_COLOR,
  apiPath: props.preset?.apiPath ?? '',
})

const normalizedKey = computed(() => normalizePresetKey(state.key))

// New preset: the path follows the name until the admin edits it
const pathTouched = ref(!!props.preset)
watch(normalizedKey, (key) => {
  if (!pathTouched.value) state.apiPath = defaultPath(key)
})

const schema = z.object({
  key: z
    .string()
    .refine(
      (v) => normalizePresetKey(v) !== null,
      'Use letters, digits or _ (e.g. "s10")',
    ),
  description: z.string().max(500),
  color: z.string(),
  apiPath: z
    .string()
    .trim()
    .max(200)
    .regex(/^\/[\w\-./?=&%]*$/, 'Must start with / (e.g. /api/seed/S10)'),
})

const colorItems = PRESET_COLOR_NAMES.map((name) => ({ label: name, value: name }))

function onSubmit() {
  emit('submit', {
    key: normalizedKey.value!,
    description: state.description.trim(),
    color: state.color,
    apiPath: state.apiPath.trim(),
  })
}
</script>

<template>
  <UForm :schema="schema" :state="state" class="space-y-5" @submit="onSubmit">
    <UFormField
      name="key"
      label="Name"
      required
      :help="preset ? 'The name cannot change once created.' : undefined"
    >
      <UInput
        v-model="state.key"
        placeholder="S10"
        class="w-full font-mono"
        :disabled="!!preset"
        autofocus
      />
    </UFormField>

    <UFormField
      name="apiPath"
      label="Seed API path"
      required
      help="Appended to NUXT_SEED_API_URL when a seed of this preset is generated."
    >
      <UInput
        v-model="state.apiPath"
        placeholder="/api/seed/S10"
        class="w-full font-mono"
        @update:model-value="pathTouched = true"
      />
    </UFormField>

    <UFormField name="description" label="Description" help="Shown on the Rulesets page.">
      <UTextarea
        v-model="state.description"
        :rows="3"
        autoresize
        class="w-full"
        :maxlength="500"
      />
    </UFormField>

    <UFormField name="color" label="Colour">
      <div class="flex flex-wrap items-center gap-2">
        <button
          v-for="item in colorItems"
          :key="item.value"
          type="button"
          class="rounded-md p-0.5 ring-2 transition"
          :class="
            state.color === item.value
              ? 'ring-primary'
              : 'ring-transparent hover:ring-accented'
          "
          :aria-label="item.label"
          :aria-pressed="state.color === item.value"
          @click="state.color = item.value"
        >
          <PresetBadge
            :preset="normalizedKey ?? 'seed_preset'"
            :color="item.value"
            size="sm"
          />
        </button>
      </div>
    </UFormField>

    <div class="flex justify-end">
      <UButton type="submit" :label="preset ? 'Save' : 'Create preset'" />
    </div>
  </UForm>
</template>
