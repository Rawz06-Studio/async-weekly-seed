/** Sends the user to Discord and brings them back to the current page. */
export function useLogin() {
  const route = useRoute()
  return (redirect: string = route.fullPath) =>
    navigateTo(`/auth/login?redirect=${encodeURIComponent(redirect)}`, { external: true })
}
