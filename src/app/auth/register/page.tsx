import { AuthForm } from '@/components/auth/auth-form'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Sign Up | Community Goals',
  description: 'Create your Community Goals account and start achieving your goals with community support.',
}

export default function RegisterPage() {
  return <AuthForm mode="register" />
}