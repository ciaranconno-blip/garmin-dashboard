import 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name?: string | null
      image?: string | null
      garminEmail?: string | null
      lastSyncAt?: string | null
    }
  }
  interface User {
    id: string
    garminEmail?: string | null
    lastSyncAt?: string | null
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    garminEmail?: string | null
    lastSyncAt?: string | null
  }
}
