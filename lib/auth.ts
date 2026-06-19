import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { neon } from '@neondatabase/serverless'

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null
        const sql = neon(process.env.DATABASE_URL!)
        const rows = await sql`SELECT id, email, name, password_hash, garmin_email, last_sync_at FROM users WHERE email = ${credentials.email as string} LIMIT 1`
        if (!rows.length) return null
        const user = rows[0]
        const ok = await bcrypt.compare(credentials.password as string, user.password_hash as string)
        if (!ok) return null
        return {
          id: user.id as string,
          email: user.email as string,
          name: (user.name as string) || null,
          garminEmail: user.garmin_email as string | null,
          lastSyncAt: user.last_sync_at as string | null,
        }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.garminEmail = (user as any).garminEmail
        token.lastSyncAt = (user as any).lastSyncAt
      }
      return token
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        ;(session.user as any).garminEmail = token.garminEmail as string | null
        ;(session.user as any).lastSyncAt = token.lastSyncAt as string | null
      }
      return session
    },
  },
})
