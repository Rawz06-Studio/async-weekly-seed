<script setup lang="ts">
import type { DropdownMenuItem, NavigationMenuItem } from '@nuxt/ui'

const { loggedIn, user, clear } = useUserSession()
const login = useLogin()
const route = useRoute()
const toast = useToast()

const links = computed<NavigationMenuItem[]>(() => [
  { label: 'Weekly', to: '/', icon: 'i-lucide-swords' },
  { label: 'Archives', to: '/archives', icon: 'i-lucide-archive' },
  { label: 'Rulesets', to: '/rulesets', icon: 'i-lucide-scroll-text' },
  { label: 'Upcoming', to: '/upcoming', icon: 'i-lucide-calendar-clock' },
  ...(user.value?.isAdmin
    ? [{ label: 'Admin', to: '/admin', icon: 'i-lucide-shield' }]
    : []),
])

const userMenu = computed<DropdownMenuItem[][]>(() => [
  [
    {
      label: user.value?.displayName ?? '',
      type: 'label',
      avatar: { src: user.value?.avatarUrl ?? undefined, alt: user.value?.displayName },
    },
  ],
  [
    {
      label: 'Log out',
      icon: 'i-lucide-log-out',
      onSelect: async () => {
        await clear()
        if (route.path.startsWith('/admin')) await navigateTo('/')
      },
    },
  ],
])

onMounted(() => {
  if (route.query.auth_error) {
    toast.add({
      title: 'Discord login failed',
      description: 'Please try again.',
      color: 'error',
    })
  }
})
</script>

<template>
  <div class="flex min-h-screen flex-col">
    <UHeader
      :ui="{
        root: 'bg-amber-50/70 dark:bg-black/40 border-amber-200 dark:border-amber-800/30',
      }"
    >
      <template #title>
        <span class="font-display text-lg font-bold tracking-widest text-primary">
          △ OoTR Async Weekly
        </span>
      </template>

      <UNavigationMenu
        :items="links"
        variant="link"
        :ui="{ link: 'font-display tracking-widest uppercase text-xs' }"
      />

      <template #right>
        <UColorModeButton />
        <UDropdownMenu
          v-if="loggedIn && user"
          :items="userMenu"
          :content="{ align: 'end' }"
        >
          <UButton
            color="neutral"
            variant="ghost"
            :avatar="{ src: user.avatarUrl ?? undefined, alt: user.displayName }"
            :aria-label="`Signed in as ${user.displayName}`"
          />
        </UDropdownMenu>
        <UButton
          v-else
          icon="i-simple-icons-discord"
          label="Log in"
          color="neutral"
          variant="outline"
          @click="login()"
        />
      </template>

      <template #body>
        <UNavigationMenu :items="links" orientation="vertical" class="-mx-2.5" />
      </template>
    </UHeader>

    <UMain class="min-h-0 flex-1">
      <UContainer class="py-10">
        <slot />
      </UContainer>
    </UMain>

    <UFooter>
      <template #left>
        <p class="font-display text-xs tracking-widest uppercase text-muted">
          © {{ new Date().getFullYear() }} OoT Randomizer Async Weekly
        </p>
      </template>
    </UFooter>
  </div>
</template>
