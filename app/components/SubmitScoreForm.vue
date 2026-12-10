<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import type { ScoreDto } from '#shared/types'
import { scoreFormSchema, type ScoreFormOutput } from '#shared/utils/schemas'

interface ScoreForm {
  time: string
  vodUrl: string
  comment: string
}

const props = defineProps<{ seedId: number; existing: ScoreDto | null }>()
const emit = defineEmits<{ saved: [] }>()

const { loggedIn, user } = useUserSession()
const login = useLogin()
const toast = useToast()

const state = reactive<ScoreForm>({ time: '', vodUrl: '', comment: '' })
const loading = ref(false)

watch(
  () => props.existing,
  (score) => {
    state.time = score ? (score.time === null ? 'ff' : formatTime(score.time)) : ''
    state.vodUrl = score?.vodUrl ?? ''
    state.comment = score?.comment ?? ''
  },
  { immediate: true },
)

async function onSubmit(event: FormSubmitEvent<ScoreFormOutput>) {
  loading.value = true
  try {
    await $fetch(`/api/seeds/${props.seedId}/score`, { method: 'POST', body: event.data })
    toast.add({
      title: props.existing ? 'Time updated' : 'Time submitted',
      description: 'GG! Your entry is in the standings.',
      color: 'success',
      icon: 'i-lucide-trophy',
    })
    emit('saved')
  } catch (err) {
    toast.add({
      title: 'Could not submit',
      description: apiErrorMessage(err),
      color: 'error',
    })
  } finally {
    loading.value = false
  }
}

async function withdraw() {
  loading.value = true
  try {
    await $fetch(`/api/seeds/${props.seedId}/score`, { method: 'DELETE' })
    toast.add({ title: 'Entry withdrawn', color: 'neutral' })
    emit('saved')
  } catch (err) {
    toast.add({
      title: 'Could not withdraw',
      description: apiErrorMessage(err),
      color: 'error',
    })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div>
    <SectionTitle>{{ existing ? 'Update my time' : 'Submit my time' }}</SectionTitle>

    <div v-if="!loggedIn" class="flex flex-col items-center gap-3 py-4 text-center">
      <p class="text-sm text-muted">Log in with Discord to submit your time.</p>
      <UButton
        icon="i-simple-icons-discord"
        label="Log in with Discord"
        size="lg"
        @click="login()"
      />
    </div>

    <UForm
      v-else
      :schema="scoreFormSchema"
      :state="state"
      class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[auto_1fr_1fr_1fr]"
      @submit="onSubmit"
    >
      <UFormField label="Player">
        <UUser
          :name="user?.displayName"
          :avatar="{ src: user?.avatarUrl ?? undefined, alt: user?.displayName }"
          size="md"
          class="h-9"
        />
      </UFormField>
      <UFormField
        name="time"
        label="Time"
        required
        help="H:MM:SS (or MM:SS), ff to forfeit"
      >
        <UInput
          v-model="state.time"
          placeholder="1:23:45"
          class="w-full font-mono"
          autocomplete="off"
        />
      </UFormField>
      <UFormField name="vodUrl" label="VOD link">
        <UInput
          v-model="state.vodUrl"
          type="url"
          placeholder="https://…"
          class="w-full"
        />
      </UFormField>
      <UFormField name="comment" label="Comment">
        <UInput
          v-model="state.comment"
          placeholder="Optional"
          class="w-full"
          :maxlength="280"
        />
      </UFormField>

      <div class="flex flex-col gap-2 sm:flex-row md:col-span-2 lg:col-span-4">
        <UButton
          type="submit"
          :loading="loading"
          :label="existing ? 'Update my time' : 'Submit time'"
          size="lg"
          block
          class="font-display tracking-widest uppercase"
        />
        <UButton
          v-if="existing"
          label="Withdraw"
          color="neutral"
          variant="outline"
          size="lg"
          :disabled="loading"
          @click="withdraw"
        />
      </div>
    </UForm>
  </div>
</template>
