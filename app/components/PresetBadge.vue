<script setup lang="ts">
const props = defineProps<{ preset: string; size?: 'sm' | 'md' | 'lg' }>()
const info = computed(() => presetInfo(props.preset))
</script>

<template>
  <UBadge
    :label="info.label"
    variant="outline"
    :size="size ?? 'md'"
    :class="['font-display font-semibold tracking-widest', info.badgeClass]"
  />
</template>
