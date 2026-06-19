import { handlers } from '@/lib/auth'

// NextAuth v5 beta handlers don't yet type against Next.js 16 Promise params
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GET = handlers.GET as any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const POST = handlers.POST as any
