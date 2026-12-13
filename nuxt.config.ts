// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',
  devtools: { enabled: true },

  modules: ['@nuxt/ui', '@nuxt/eslint', 'nuxt-auth-utils'],

  css: ['~/assets/css/main.css'],

  // Fonts are self-hosted through @fontsource (see main.css): no third-party request
  ui: { fonts: false },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'OoTR Async Weekly',
      meta: [
        {
          name: 'description',
          content:
            'Weekly asynchronous Ocarina of Time Randomizer races for the community.',
        },
      ],
    },
  },

  // Every value below can be overridden at runtime with the matching NUXT_* env var
  // (e.g. seedApiUrl → NUXT_SEED_API_URL). See .env.example.
  runtimeConfig: {
    databaseUrl: 'postgres://postgres:postgres@localhost:5432/async_weekly_seed',
    migrationsDir: './server/database/migrations',
    seedApiUrl: '',
    /** Day of week for the rotation (0 = Sunday … 6 = Saturday), Europe/Paris */
    seedChangeDay: 3,
    /** Hour of day for the rotation (0-23), Europe/Paris */
    seedChangeHour: 20,
    presetQueueSize: 5,
    /** Comma-separated Discord webhook URLs notified on each new seed */
    discordWebhooks: '',
    /** Comma-separated Discord user IDs allowed to use /admin */
    adminDiscordIds: '',
    /** Disable the cron + startup seeding (useful for local UI work) */
    disableScheduler: false,
    /** Sliding login lifetime: a session unused for this many days is logged out */
    sessionMaxAgeDays: 30,
    session: {
      // Persistent cookie (otherwise the browser drops it on close). Kept long: the real
      // idle limit is sessionMaxAgeDays, checked by server/middleware/session.ts.
      cookie: { maxAge: 60 * 60 * 24 * 400 },
    },
    oauth: {
      discord: { clientId: '', clientSecret: '' },
    },
    public: {
      appUrl: '',
    },
  },

  eslint: {
    config: { stylistic: false },
  },
})
