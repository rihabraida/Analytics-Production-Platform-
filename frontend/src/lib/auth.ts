import NextAuth from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import  "next-auth/jwt"
// ─────────────────────────────────────────────────────────────────────────────
// These types MIRROR what your NestJS backend actually returns.
//
// Your NestJS login() returns:
// {
//   accessToken: string,
//   user: Omit<User, 'password'>  ← the full user row minus password
// }
//
// User row fields (from your Drizzle schema):
//   id, firstName, lastName, email, phoneNumber,
//   roleId, isActive, createdAt, updatedAt
//
// The role NAME (e.g. "admin", "operator") is NOT in the user row directly —
// it lives in the roles table joined by roleId.
// You have two options (see note below).
// ─────────────────────────────────────────────────────────────────────────────

declare module "next-auth" {
  interface User {
    // ── from your NestJS User row (Omit<User, 'password'>) ──
    id:          string        // NestJS returns integer but we cast to string for NextAuth
    firstName:   string
    lastName:    string
    email:       string                     
    roleName:    string 
    accessToken: string      
  }

  interface Session {
    user: {
      id:          string
      firstName:   string
      lastName:    string
      email:       string
      roleName:    string      // "admin" | "operator" — used for routing & sidebar
   
    }
    accessToken: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id:          string
    firstName:   string
    lastName:    string
    email:       string
    roleName:    string
    accessToken: string
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// NOTE: Your current NestJS login() returns Omit<User, 'password'> which
// contains roleId (integer) but NOT the role name string.
//
// For routing (admin vs operator) you need the role NAME.
// You have two options:
//
// OPTION A — Recommended: modify your NestJS login() to join the role name:
//   return {
//     accessToken: this.jwtService.sign(payload),
//     user: {
//       ...userWithoutPassword,
//       roleName: user.role.name,   ← join the roles table in your service
//     }
//   }
//
// OPTION B — Quick fix: decode the roleId from the JWT payload.
//   In your NestJS JWT payload add role:
//   const payload = { sub: user.id, email: user.email, roleId: user.roleId }
//   Then decode it in authorize() below.
//
// The code below uses OPTION A (recommended).
// If you use OPTION B, replace data.user.roleName with the decoded JWT field.
// ─────────────────────────────────────────────────────────────────────────────

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email:    { label: "Email",         type: "email" },
        password: { label: "Mot de passe",  type: "password" },
      },

      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        try {
          const res = await fetch(
            `${process.env.API_URL}/api/auth/login`,
            {
              method:  "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email:    credentials.email,
                password: credentials.password,
              }),
            }
          )

          // NestJS returned 401 → wrong credentials
          if (!res.ok) return null
          console.log("[Auth] Successfully logged in to NestJS", res)
          // Your NestJS response shape:
          // { accessToken: string, user: Omit<User, 'password'> & { roleName: string } }
          const data: {
            accessToken: string
            user: {
              id:          number
              firstName:   string
              lastName:    string
              email:       string
              phoneNumber: string
              roleId:      number
              roleName:    string    // needs to be added to your NestJS response (see NOTE above)
              isActive:    boolean
              createdAt:   string
              updatedAt:   string
            }
          } = await res.json()

          return {
            // NextAuth requires id to be a string
            id:          String(data.user.id),
            firstName:   data.user.firstName,
            lastName:    data.user.lastName,
            email:       data.user.email,
            phoneNumber: data.user.phoneNumber,
            roleId:      data.user.roleId,
            roleName:    data.user.roleName,   // "admin" | "operator" | etc.
            isActive:    data.user.isActive,
            accessToken: data.accessToken,
          }
        } catch (err) {
          console.error("[Auth] Cannot reach NestJS:", err)
          return null
        }
      },
    }),
  ],

  events: {
    // Revoke refresh tokens on the backend whenever the session ends.
    // Runs for the NextAuth-handled POST /api/auth/signout route.
    async signOut(message) {
      const accessToken =
        "token" in message && message.token ? (message.token.accessToken as string | undefined) : undefined
      if (!accessToken) return
      try {
        await fetch(`${process.env.API_URL}/api/auth/signout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        })
      } catch (err) {
        console.error("[Auth] Backend signout failed:", err)
      }
    },
  },

  callbacks: {
    // Store everything in the JWT cookie
  async jwt({ token, user }) {
    if (user) {
      const u = user as any
      token.id          = u.id
      token.firstName   = u.firstName
      token.email       = u.email
      token.roleName    = u.roleName
      token.accessToken = u.accessToken
    }
    return token
  },

  async session({ session, token }) {
    session.user.id        = token.id        as string
    session.user.firstName = token.firstName as string
    session.user.email     = token.email     as string
    session.user.roleName  = token.roleName  as string
    session.accessToken    = token.accessToken as string
    return session
    },
  },

  pages: {
    signIn: "/login",
    error:  "/login",
  },

  session: {
    strategy: "jwt",
    maxAge:   8 * 60 * 60,  // 8 hours = one shift
  },
})