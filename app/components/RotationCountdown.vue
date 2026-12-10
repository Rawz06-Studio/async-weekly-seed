<script setup lang="ts">
const props = defineProps<{ to: string }>()
const emit = defineEmits<{ reached: [] }>()

const now = ref<number | null>(null)
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  now.value = Date.now()
  timer = setInterval(() => (now.value = Date.now()), 1000)
})
onBeforeUnmount(() => clearInterval(timer))

const label = computed(() => {
  if (now.value === null) return ''
  const diff = new Date(props.to).getTime() - now.value
  if (diff <= 0) return 'New seed incoming…'
  const d = Math.floor(diff / 86_400_000)
  const h = Math.floor((diff % 86_400_000) / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  const s = Math.floor((diff % 60_000) / 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return d > 0 ? `in ${d}d ${h}h ${pad(m)}m` : `in ${h}h ${pad(m)}m ${pad(s)}s`
})

watch(
  () => now.value !== null && new Date(props.to).getTime() <= now.value,
  (reached) => reached && emit('reached'),
)
</script>

<template>
  <span class="mt-1 block font-mono text-xs tracking-wider text-primary" aria-live="off">
    {{ label }}&nbsp;
  </span>
</template>
