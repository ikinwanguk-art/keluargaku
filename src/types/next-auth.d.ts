import { DefaultSession, DefaultUser } from "next-auth"
import { DefaultJWT } from "next-auth/jwt"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: string
      familyCodeVerified: boolean
      isBlocked: boolean
    } & DefaultSession["user"]
  }

  interface User extends DefaultUser {
    role?: string
    familyCodeVerified?: boolean
    isBlocked?: boolean
  }
}

declare module "next-auth/jwt" {
  interface JWT extends DefaultJWT {
    id?: string
    role?: string
    familyCodeVerified?: boolean
    isBlocked?: boolean
  }
}
