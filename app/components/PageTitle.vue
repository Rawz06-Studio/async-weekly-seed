<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <div class="mb-10 text-center">
    <h1 class="font-display text-4xl font-bold tracking-wider text-primary">
      {{ title }}
    </h1>
    <p v-if="description" class="mt-2 font-display text-xs tracking-widest text-muted">
      {{ description }}
    </p>
    <div class="gold-line mx-auto mt-8 max-w-xs" />
  </div>
</template>
