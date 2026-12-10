import type { PresetDto } from '#shared/types'

/**
 * Every preset (hidden ones included), loaded once by the `presets` plugin and
 * shared through the payload. Call `refresh()` after an admin change.
 */
export function usePresets() {
  const presets = useState<PresetDto[]>('presets', () => [])

  const byKey = computed(() => new Map(presets.value.map((p) => [p.key, p])))
  const active = computed(() => presets.value.filter((p) => p.isActive))

  async function refresh() {
    presets.value = await $fetch<PresetDto[]>('/api/presets')
  }

  return { presets, byKey, active, refresh }
}
