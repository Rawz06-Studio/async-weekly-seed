import { consola } from 'consola'

/**
 * Tagged loggers. Level follows CONSOLA_LEVEL (0 = errors … 3 = info, default;
 * 4 = debug). Under Vitest consola only prints warnings and errors.
 */
export const log = {
  boot: consola.withTag('boot'),
  rotation: consola.withTag('rotation'),
  seedApi: consola.withTag('seed-api'),
  discord: consola.withTag('discord'),
  scores: consola.withTag('scores'),
  admin: consola.withTag('admin'),
  auth: consola.withTag('auth'),
  http: consola.withTag('http'),
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

export function since(start: number): string {
  return `${((Date.now() - start) / 1000).toFixed(1)}s`
}
