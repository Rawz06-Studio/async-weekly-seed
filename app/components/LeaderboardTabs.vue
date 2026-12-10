<script setup lang="ts" generic="T extends { id: number; name: string }">
/** Leaderboard switcher (hidden when there is only one), selection kept in a cookie. */
const props = defineProps<{ leaderboards: T[]; cookie: string }>()

const selected = useCookie<number | null>(props.cookie, {
  default: () => null,
  maxAge: 60 * 60 * 24 * 365,
})

const active = computed({
  get: () =>
    String(
      props.leaderboards.find((lb) => lb.id === selected.value)?.id ??
        props.leaderboards[0]?.id ??
        '',
    ),
  set: (value: string | number) => (selected.value = Number(value)),
})

const items = computed(() =>
  props.leaderboards.map((lb) => ({
    label: lb.name,
    value: String(lb.id),
    slot: 'lb' as const,
    lb,
  })),
)
</script>

<template>
  <div>
    <UTabs
      v-if="leaderboards.length > 1"
      v-model="active"
      :items="items"
      variant="pill"
      :ui="{
        list: 'mb-6 w-fit',
        trigger: 'font-display text-xs tracking-widest uppercase px-5',
      }"
    >
      <template #lb="{ item }">
        <slot :leaderboard="item.lb" />
      </template>
    </UTabs>
    <slot v-else-if="leaderboards[0]" :leaderboard="leaderboards[0]" />
  </div>
</template>
