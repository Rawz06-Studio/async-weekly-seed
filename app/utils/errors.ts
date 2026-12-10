export function apiErrorMessage(err: unknown): string {
  const e = err as {
    data?: { message?: string; statusMessage?: string }
    message?: string
  }
  return (
    e?.data?.message || e?.data?.statusMessage || e?.message || 'Something went wrong'
  )
}
