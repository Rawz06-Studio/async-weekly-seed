import { listPresets, toPresetDto } from '../services/presets'

/** All presets, hidden ones included (archives may still reference them). */
export default defineEventHandler(async () =>
  (await listPresets(useDb())).map(toPresetDto),
)
