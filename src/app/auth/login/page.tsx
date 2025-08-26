import { AuthForm } from '@/components/auth/auth-form'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Sign In | Community Goals',
  description: 'Sign in to your Community Goals account to continue your journey.',
}

export default function LoginPage() {
  return <AuthForm mode="login" />
}