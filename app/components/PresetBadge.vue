<script setup lang="ts">
const props = defineProps<{ preset: string; size?: 'sm' | 'md' | 'lg'; color?: string }>()
const { byKey } = usePresets()

const badgeClass = computed(
  () => presetColor(props.color ?? byKey.value.get(props.preset)?.color).badgeClass,
)
</script>

<template>
  <UBadge
    :label="presetLabel(preset)"
    variant="outline"
    :size="size ?? 'md'"
    :class="['font-display font-semibold tracking-widest', badgeClass]"
  />
</template>
