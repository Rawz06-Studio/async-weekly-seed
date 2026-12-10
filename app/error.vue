<script setup lang="ts">
import type { NuxtError } from '#app'

defineProps<{ error: NuxtError }>()
</script>

<template>
  <UApp>
    <UError
      :error="error"
      :clear="{ label: 'Back to the weekly seed', to: '/', color: 'primary' }"
      :ui="{ statusCode: 'font-display text-primary', statusMessage: 'font-display' }"
    />
  </UApp>
</template>
