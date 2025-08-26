import "next-auth"
import "next-auth/jwt"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      image?: string
      username: string
      profile?: any
      stats?: any
    }
    accessToken?: string
  }

  interface User {
    id: string
    email: string
    name: string
    image?: string
    username?: string
    password?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId: string
    username: string
    accessToken?: string
    profile?: any
    stats?: any
  }
}