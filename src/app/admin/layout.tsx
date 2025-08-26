'use client'

import { useSession } from 'next-auth/react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { 
  BarChart3, 
  Users, 
  Settings, 
  Shield, 
  Home,
  ArrowLeft 
} from 'lucide-react'

interface AdminLayoutProps {
  children: React.ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const { data: session, status } = useSession()

  if (status === 'loading') {
    return <div>Loading...</div>
  }

  if (!session) {
    redirect('/auth/signin')
  }

  // For now, allow any authenticated user to access admin
  // In production, you'd check for admin role here
  // if (session.user.role !== 'admin') {
  //   redirect('/dashboard')
  // }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Admin Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-4">
              <Link 
                href="/dashboard"
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Link>
              <div className="h-6 w-px bg-gray-300" />
              <h1 className="text-xl font-semibold text-gray-900">Admin Panel</h1>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">
                {session.user?.email}
              </span>
              <Shield className="h-4 w-4 text-blue-600" />
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-8">
          {/* Sidebar Navigation */}
          <aside className="w-64 flex-shrink-0">
            <nav className="space-y-2">
              <AdminNavItem
                href="/admin/analytics"
                icon={<BarChart3 className="h-5 w-5" />}
                label="Analytics"
                description="Platform metrics and insights"
              />
              <AdminNavItem
                href="/admin/users"
                icon={<Users className="h-5 w-5" />}
                label="User Management"
                description="Manage users and profiles"
                disabled
              />
              <AdminNavItem
                href="/admin/content"
                icon={<Settings className="h-5 w-5" />}
                label="Content Moderation"
                description="Review and moderate content"
                disabled
              />
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}

interface AdminNavItemProps {
  href: string
  icon: React.ReactNode
  label: string
  description: string
  disabled?: boolean
}

function AdminNavItem({ href, icon, label, description, disabled = false }: AdminNavItemProps) {
  const baseClasses = "block p-4 rounded-lg border transition-colors"
  const enabledClasses = "border-gray-200 hover:border-blue-300 hover:bg-blue-50"
  const disabledClasses = "border-gray-100 bg-gray-50 opacity-50 cursor-not-allowed"
  
  const content = (
    <div className={`${baseClasses} ${disabled ? disabledClasses : enabledClasses}`}>
      <div className="flex items-start gap-3">
        <div className={`p-1 rounded ${disabled ? 'text-gray-400' : 'text-blue-600'}`}>
          {icon}
        </div>
        <div>
          <h3 className={`font-medium ${disabled ? 'text-gray-400' : 'text-gray-900'}`}>
            {label}
          </h3>
          <p className={`text-sm ${disabled ? 'text-gray-300' : 'text-gray-600'}`}>
            {description}
          </p>
          {disabled && (
            <span className="text-xs text-gray-400 mt-1 block">
              Coming Soon
            </span>
          )}
        </div>
      </div>
    </div>
  )

  if (disabled) {
    return content
  }

  return (
    <Link href={href}>
      {content}
    </Link>
  )
}