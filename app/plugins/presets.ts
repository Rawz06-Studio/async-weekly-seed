export default defineNuxtPlugin(async () => {
  const { presets, refresh } = usePresets()
  // Runs on the server; the client reuses the state from the payload
  if (!presets.value.length) {
    try {
      await refresh()
    } catch (err) {
      console.error('[presets] could not load presets', err)
    }
  }
})
