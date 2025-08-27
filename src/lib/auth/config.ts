import { NextAuthOptions } from 'next-auth'
import { DrizzleAdapter } from '@auth/drizzle-adapter'
import CredentialsProvider from 'next-auth/providers/credentials'
import DiscordProvider from 'next-auth/providers/discord'
import { compare } from 'bcryptjs'
import { db } from '@/lib/db'
import { users, accounts, sessions, verificationTokens } from '@/lib/db/schema'
import { getUserByEmail, createUser } from '@/lib/db/queries'

export const authOptions: NextAuthOptions = {
  // Configure the Drizzle adapter with Neon serverless driver
  // Using simple adapter configuration for optimal compatibility
  adapter: DrizzleAdapter(db) as any,
  
  providers: [
    // Discord OAuth provider
    DiscordProvider({
      clientId: process.env.DISCORD_CLIENT_ID!,
      clientSecret: process.env.DISCORD_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: 'identify email guilds'
        }
      }
    }),
    
    // Credentials provider for email/password
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password are required')
        }

        // Find user by email
        const user = await getUserByEmail(credentials.email)
        
        if (!user || !user.password) {
          throw new Error('Invalid email or password')
        }

        // Verify password
        const isValidPassword = await compare(credentials.password, user.password)
        
        if (!isValidPassword) {
          throw new Error('Invalid email or password')
        }

        return {
          id: user.id,
          email: user.email,
          name: user.displayName,
          image: user.avatar || undefined,
        }
      }
    })
  ],

  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },

  pages: {
    signIn: '/auth/login',
    error: '/auth/error',
  },

  callbacks: {
    async jwt({ token, user, account }) {
      // Persist the OAuth access_token and user data to the token right after signin
      if (account && user) {
        token.accessToken = account.access_token
        token.userId = user.id
        
        // Get full user data including profile
        const fullUser = await getUserByEmail(user.email!)
        if (fullUser) {
          token.username = fullUser.username
          token.profile = fullUser.profile
          token.stats = fullUser.stats
        }
      }
      return token
    },

    async session({ session, token }) {
      // Send properties to the client
      if (token && session.user) {
        session.user.id = token.userId as string
        session.user.username = token.username as string
        session.accessToken = token.accessToken as string
        session.user.profile = token.profile as any
        session.user.stats = token.stats as any
      }
      return session
    },

    async signIn({ user, account, profile }) {
      // Handle OAuth sign in
      if (account?.provider === 'discord') {
        try {
          // Check if user already exists
          let existingUser = await getUserByEmail(user.email!)
          
          if (!existingUser) {
            // Create new user from Discord profile
            const username = (profile as any)?.username || user.email!.split('@')[0]
            
            await createUser({
              email: user.email!,
              username: username,
              displayName: user.name || username,
              avatar: user.image || undefined,
            })
            
            // Get the full user data with profile and stats
            existingUser = await getUserByEmail(user.email!)
          }
          
          return true
        } catch (error) {
          console.error('Error during Discord sign in:', error)
          return false
        }
      }
      
      return true
    },

    async redirect({ url, baseUrl }) {
      // Allows relative callback URLs
      if (url.startsWith('/')) return `${baseUrl}${url}`
      // Allows callback URLs on the same origin
      else if (new URL(url).origin === baseUrl) return url
      return baseUrl
    }
  },

  events: {
    async signIn({ user, account, isNewUser }) {
      console.log(`User ${user.email} signed in with ${account?.provider}`)
      
      // Track sign in for analytics
      if (isNewUser) {
        console.log(`New user created: ${user.email}`)
      }
    },
    
    async signOut({ session }) {
      console.log(`User signed out: ${session?.user?.email}`)
    }
  },

  debug: process.env.NODE_ENV === 'development',
}