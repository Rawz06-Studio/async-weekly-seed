export interface PresetColor {
  /** Tailwind classes for the preset badge */
  badgeClass: string
  /** Tailwind class for probability bars */
  barClass: string
  /** Embed colour used in Discord notifications */
  discordColor: number
}

// Class names are written out in full so Tailwind can find them.
export const PRESET_COLORS = {
  amber: {
    badgeClass:
      'bg-amber-100 text-amber-800 ring-amber-300 dark:bg-amber-900/50 dark:text-amber-300 dark:ring-amber-700/50',
    barClass: 'bg-amber-400 dark:bg-amber-500',
    discordColor: 0xd97706,
  },
  orange: {
    badgeClass:
      'bg-orange-100 text-orange-800 ring-orange-300 dark:bg-orange-900/50 dark:text-orange-300 dark:ring-orange-700/50',
    barClass: 'bg-orange-400 dark:bg-orange-500',
    discordColor: 0xef4444,
  },
  red: {
    badgeClass:
      'bg-red-100 text-red-800 ring-red-300 dark:bg-red-900/50 dark:text-red-300 dark:ring-red-700/50',
    barClass: 'bg-red-400 dark:bg-red-500',
    discordColor: 0xdc2626,
  },
  pink: {
    badgeClass:
      'bg-pink-100 text-pink-800 ring-pink-300 dark:bg-pink-900/50 dark:text-pink-300 dark:ring-pink-700/50',
    barClass: 'bg-pink-400 dark:bg-pink-500',
    discordColor: 0xdb2777,
  },
  purple: {
    badgeClass:
      'bg-purple-100 text-purple-800 ring-purple-300 dark:bg-purple-900/50 dark:text-purple-300 dark:ring-purple-700/50',
    barClass: 'bg-purple-400 dark:bg-purple-500',
    discordColor: 0x7c3aed,
  },
  indigo: {
    badgeClass:
      'bg-indigo-100 text-indigo-800 ring-indigo-300 dark:bg-indigo-900/50 dark:text-indigo-300 dark:ring-indigo-700/50',
    barClass: 'bg-indigo-400 dark:bg-indigo-500',
    discordColor: 0x4f46e5,
  },
  sky: {
    badgeClass:
      'bg-sky-100 text-sky-800 ring-sky-300 dark:bg-sky-900/50 dark:text-sky-300 dark:ring-sky-700/50',
    barClass: 'bg-sky-400 dark:bg-sky-500',
    discordColor: 0x0284c7,
  },
  cyan: {
    badgeClass:
      'bg-cyan-100 text-cyan-800 ring-cyan-300 dark:bg-cyan-900/50 dark:text-cyan-300 dark:ring-cyan-700/50',
    barClass: 'bg-cyan-400 dark:bg-cyan-500',
    discordColor: 0x0d9488,
  },
  teal: {
    badgeClass:
      'bg-teal-100 text-teal-800 ring-teal-300 dark:bg-teal-900/50 dark:text-teal-300 dark:ring-teal-700/50',
    barClass: 'bg-teal-400 dark:bg-teal-500',
    discordColor: 0x22c55e,
  },
  emerald: {
    badgeClass:
      'bg-emerald-100 text-emerald-800 ring-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-300 dark:ring-emerald-700/50',
    barClass: 'bg-emerald-400 dark:bg-emerald-500',
    discordColor: 0x059669,
  },
  lime: {
    badgeClass:
      'bg-lime-100 text-lime-800 ring-lime-300 dark:bg-lime-900/50 dark:text-lime-300 dark:ring-lime-700/50',
    barClass: 'bg-lime-400 dark:bg-lime-500',
    discordColor: 0x65a30d,
  },
  stone: {
    badgeClass:
      'bg-stone-100 text-stone-800 ring-stone-300 dark:bg-stone-800/60 dark:text-stone-300 dark:ring-stone-600/50',
    barClass: 'bg-stone-400 dark:bg-stone-500',
    discordColor: 0x78716c,
  },
} satisfies Record<string, PresetColor>

export type PresetColorName = keyof typeof PRESET_COLORS
export const PRESET_COLOR_NAMES = Object.keys(PRESET_COLORS) as PresetColorName[]
export const DEFAULT_PRESET_COLOR: PresetColorName = 'sky'

export function presetColor(color: string | null | undefined): PresetColor {
  return PRESET_COLORS[color as PresetColorName] ?? PRESET_COLORS[DEFAULT_PRESET_COLOR]
}

export const PRESET_KEY_REGEX = /^seed_[a-z0-9_]+$/

/**
 * Turns what an admin types into a preset key: "S10", "s10", "seed_s10" and
 * "Seed S10" all give "seed_s10". Returns null when nothing usable remains.
 */
export function normalizePresetKey(input: string): string | null {
  const slug = input
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '')
    .replace(/^seed_/, '')
    .replace(/^_+|_+$/g, '')
  if (!slug) return null
  const key = `seed_${slug}`
  return PRESET_KEY_REGEX.test(key) ? key : null
}

/** Weights used for the default leaderboard of a fresh database. */
export const DEFAULT_PRESET_WEIGHTS: Record<string, number> = {
  seed_s9: 40,
  seed_tot: 20,
  seed_mixed: 20,
  seed_rot: 20,
  seed_rsl: 20,
}

export function presetLabel(preset: string): string {
  return preset.replace(/^seed_/, '').toUpperCase()
}

export function isFrancoPreset(preset: string): boolean {
  return preset.startsWith('seed_franco_')
}

/** Keeps only the weights of visible presets (and drops zero weights). */
export function effectiveWeights(
  weights: Record<string, number>,
  activeKeys: Iterable<string>,
): Record<string, number> {
  const active = new Set(activeKeys)
  return Object.fromEntries(
    Object.entries(weights).filter(([key, weight]) => weight > 0 && active.has(key)),
  )
}
