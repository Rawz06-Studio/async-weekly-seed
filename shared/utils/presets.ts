export interface PresetInfo {
  /** Short label shown in badges, e.g. "S9" */
  label: string
  description: string
  /** Embed colour used in Discord notifications */
  discordColor: number
  /** Tailwind classes for the preset badge */
  badgeClass: string
  /** Tailwind class for probability bars */
  barClass: string
}

const FALLBACK: Omit<PresetInfo, 'label'> = {
  description: 'No description available.',
  discordColor: 0xd97706,
  badgeClass:
    'bg-sky-100 text-sky-800 ring-sky-300 dark:bg-sky-900/50 dark:text-sky-300 dark:ring-sky-700/50',
  barClass: 'bg-sky-400 dark:bg-sky-500',
}

export const PRESETS: Record<string, Omit<PresetInfo, 'label'>> = {
  seed_s9: {
    description:
      'Standard Season 9 — the main competitive tournament ruleset. Fixed, well-balanced settings used as the reference format for the weekly async.',
    discordColor: 0xd97706,
    badgeClass:
      'bg-amber-100 text-amber-800 ring-amber-300 dark:bg-amber-900/50 dark:text-amber-300 dark:ring-amber-700/50',
    barClass: 'bg-amber-400 dark:bg-amber-500',
  },
  seed_tot: {
    description:
      'Tournament of Truth — the flagship tournament of the French-speaking OoTR community, with its own curated ruleset and competitive spirit.',
    discordColor: 0x7c3aed,
    badgeClass:
      'bg-purple-100 text-purple-800 ring-purple-300 dark:bg-purple-900/50 dark:text-purple-300 dark:ring-purple-700/50',
    barClass: 'bg-purple-400 dark:bg-purple-500',
  },
  seed_mixed: {
    description:
      'Mixed Pools — all entrances are randomised across the board, turning every seed into an unpredictable adventure where nothing is where you expect it.',
    discordColor: 0x059669,
    badgeClass:
      'bg-emerald-100 text-emerald-800 ring-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-300 dark:ring-emerald-700/50',
    barClass: 'bg-emerald-400 dark:bg-emerald-500',
  },
  seed_rot: {
    description: 'Rupee of Time — an RSL tournament where rupees are in the spotlight.',
    discordColor: 0x0d9488,
    badgeClass:
      'bg-cyan-100 text-cyan-800 ring-cyan-300 dark:bg-cyan-900/50 dark:text-cyan-300 dark:ring-cyan-700/50',
    barClass: 'bg-cyan-400 dark:bg-cyan-500',
  },
  seed_rsl: {
    description:
      'Random Settings League — each seed rolls a random combination of settings, keeping every run fresh.',
    discordColor: 0xdc2626,
    badgeClass:
      'bg-red-100 text-red-800 ring-red-300 dark:bg-red-900/50 dark:text-red-300 dark:ring-red-700/50',
    barClass: 'bg-red-400 dark:bg-red-500',
  },
  seed_franco_easy: {
    description:
      'Francophone Tournament (Easy) — the French-speaking community tournament preset on easy difficulty, with randomly drawn options applied to each seed.',
    discordColor: 0x22c55e,
    badgeClass:
      'bg-teal-100 text-teal-800 ring-teal-300 dark:bg-teal-900/50 dark:text-teal-300 dark:ring-teal-700/50',
    barClass: 'bg-teal-400 dark:bg-teal-500',
  },
  seed_franco_hard: {
    description:
      'Francophone Tournament (Hard) — the French-speaking community tournament preset on hard difficulty, with randomly drawn options applied to each seed.',
    discordColor: 0xef4444,
    badgeClass:
      'bg-orange-100 text-orange-800 ring-orange-300 dark:bg-orange-900/50 dark:text-orange-300 dark:ring-orange-700/50',
    barClass: 'bg-orange-400 dark:bg-orange-500',
  },
}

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

export function presetInfo(preset: string): PresetInfo {
  return { label: presetLabel(preset), ...(PRESETS[preset] ?? FALLBACK) }
}

export function isFrancoPreset(preset: string): boolean {
  return preset.startsWith('seed_franco_')
}
