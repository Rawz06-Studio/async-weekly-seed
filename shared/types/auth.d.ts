declare module '#auth-utils' {
  interface User {
    discordId: string
    username: string
    displayName: string
    avatarUrl: string | null
    isAdmin: boolean
  }

  interface UserSession {
    loggedInAt?: number
    refreshedAt?: number
  }
}

export {}
