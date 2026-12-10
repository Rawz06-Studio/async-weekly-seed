<script setup lang="ts">
const props = defineProps<{ ui?: { body?: string } }>()

const ui = computed(() => ({
  root: 'bg-white/80 dark:bg-gray-900/70 ring-amber-200 dark:ring-amber-800/30 shadow-xl shadow-amber-100/50 dark:shadow-black/50 backdrop-blur-sm',
  header: 'p-6 sm:p-8',
  footer: 'p-6 sm:p-8',
  body: props.ui?.body ?? 'p-6 sm:p-8',
}))
</script>

<template>
  <UCard :ui="ui">
    <template v-if="$slots.header" #header><slot name="header" /></template>
    <slot />
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </UCard>
</template>
