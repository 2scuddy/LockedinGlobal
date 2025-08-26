import { OnboardingWizard } from '@/components/onboarding/onboarding-wizard'
import { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Get Started | Community Goals',
  description: 'Set up your profile, goals, and preferences to get matched with your perfect accountability group.',
}

export default function OnboardingPage() {
  return <OnboardingWizard />
}