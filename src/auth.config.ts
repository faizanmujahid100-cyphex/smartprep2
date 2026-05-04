import type { NextAuthConfig } from "next-auth"

/**
 * Edge-compatible auth config — no Prisma, no bcrypt.
 * Used by middleware (Edge runtime) and spread into the full auth.ts config.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: { strategy: "jwt" } as const,
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string
        token.role = (user as { role: string }).role
        token.points = (user as { points: number }).points
      }
      return token
    },
    session({ session, token }) {
      if (token) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.points = token.points as number
      }
      return session
    },
  },
  providers: [],
} satisfies NextAuthConfig
