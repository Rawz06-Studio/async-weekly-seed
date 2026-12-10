export default defineNuxtRouteMiddleware(async (to) => {
  const { loggedIn, user } = useUserSession()
  if (!loggedIn.value) {
    return navigateTo(`/auth/login?redirect=${encodeURIComponent(to.fullPath)}`, {
      external: true,
    })
  }
  if (!user.value?.isAdmin) {
    throw createError({ statusCode: 403, statusMessage: 'Admins only' })
  }
})
