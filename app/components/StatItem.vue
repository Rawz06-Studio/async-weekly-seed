<script setup lang="ts">
defineProps<{ label: string; value: string }>()
</script>

<template>
  <div class="text-center">
    <span class="mb-1 block text-xs tracking-widest uppercase text-muted">{{
      label
    }}</span>
    <span class="font-display text-2xl font-semibold text-highlighted"
      ><slot>{{ value }}</slot></span
    >
    <slot name="hint" />
  </div>
</template>
