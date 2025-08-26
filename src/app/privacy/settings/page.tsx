'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { 
  Shield, 
  Download, 
  Trash2, 
  Eye, 
  EyeOff, 
  Users, 
  Globe, 
  Lock,
  AlertTriangle,
  FileText,
  Database,
  Settings,
  CheckCircle,
  Clock,
  Info,
  UserX,
  FileDown
} from 'lucide-react'

interface PrivacySettings {
  profileVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
  goalVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
  progressVisibility: 'PUBLIC' | 'GROUP' | 'PRIVATE'
  locationSharing: boolean
  discordIntegration: boolean
  analyticsOptOut: boolean
  marketingOptOut: boolean
  dataProcessingConsent: boolean
  minimumDataRetention: boolean
}

interface ComplianceData {
  dataRetentionDays: number
  lastDataExport?: string
  privacySettingsLastUpdated?: string
  consentStatus: {
    dataProcessing: boolean
    marketing: boolean
    analytics: boolean
  }
  rightsExercised: string[]
}

export default function PrivacySettingsPage() {
  const { data: session } = useSession()
  const [settings, setSettings] = useState<PrivacySettings | null>(null)
  const [compliance, setCompliance] = useState<ComplianceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [deletionDialog, setDeletionDialog] = useState(false)
  const [deletionReason, setDeletionReason] = useState('')

  useEffect(() => {
    loadPrivacyData()
  }, [])

  const loadPrivacyData = async () => {
    try {
      setLoading(true)
      
      const [settingsResponse, complianceResponse] = await Promise.all([
        fetch('/api/privacy/settings'),
        fetch('/api/privacy/settings?action=compliance')
      ])

      if (settingsResponse.ok) {
        const settingsData = await settingsResponse.json()
        setSettings(settingsData.data)
      }

      if (complianceResponse.ok) {
        const complianceData = await complianceResponse.json()
        setCompliance(complianceData.data)
      }
    } catch (error) {
      console.error('Error loading privacy data:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateSettings = async (newSettings: Partial<PrivacySettings>) => {
    if (!settings) return

    try {
      setSaving(true)
      
      const response = await fetch('/api/privacy/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSettings)
      })

      if (response.ok) {
        const result = await response.json()
        setSettings(result.data)
      }
    } catch (error) {
      console.error('Error updating privacy settings:', error)
    } finally {
      setSaving(false)
    }
  }

  const exportData = async (format: 'JSON' | 'CSV' | 'PDF' = 'JSON') => {
    try {
      setExporting(true)
      
      const response = await fetch(`/api/privacy/settings?action=export&format=${format}`)
      
      if (response.ok) {
        const data = await response.json()
        
        // Create and download file
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `community-goals-data-${Date.now()}.${format.toLowerCase()}`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Error exporting data:', error)
    } finally {
      setExporting(false)
    }
  }

  const requestAccountDeletion = async () => {
    try {
      const response = await fetch('/api/privacy/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request_deletion',
          reason: deletionReason
        })
      })

      if (response.ok) {
        const result = await response.json()
        alert(`Account deletion requested. ${result.data.message}`)
        setDeletionDialog(false)
        setDeletionReason('')
      }
    } catch (error) {
      console.error('Error requesting account deletion:', error)
    }
  }

  const getVisibilityIcon = (visibility: string) => {
    switch (visibility) {
      case 'PUBLIC': return <Globe className="h-4 w-4 text-green-600" />
      case 'GROUP': return <Users className="h-4 w-4 text-blue-600" />
      case 'PRIVATE': return <Lock className="h-4 w-4 text-gray-600" />
      default: return <Eye className="h-4 w-4" />
    }
  }

  const getVisibilityDescription = (visibility: string) => {
    switch (visibility) {
      case 'PUBLIC': return 'Visible to everyone'
      case 'GROUP': return 'Visible to group members only'
      case 'PRIVATE': return 'Visible to you only'
      default: return ''
    }
  }

  if (!session) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-600 mb-4">Privacy Settings</h1>
          <p className="text-gray-500">Please sign in to manage your privacy settings.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Shield className="h-8 w-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">Privacy & Data</h1>
        </div>
        <p className="text-gray-600">
          Manage your privacy settings and control how your data is used and shared.
        </p>
      </div>

      <Tabs defaultValue="settings" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="settings">Privacy Settings</TabsTrigger>
          <TabsTrigger value="data">Data Management</TabsTrigger>
          <TabsTrigger value="compliance">GDPR Rights</TabsTrigger>
          <TabsTrigger value="account">Account Actions</TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-6">
          {loading ? (
            <div className="space-y-6">
              {[...Array(3)].map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <Skeleton className="h-6 w-48 mb-4" />
                    <Skeleton className="h-4 w-full mb-2" />
                    <Skeleton className="h-10 w-32" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <>
              {/* Visibility Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Visibility Settings
                  </CardTitle>
                  <CardDescription>
                    Control who can see your profile, goals, and progress.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <Label className="flex items-center gap-2">
                          {getVisibilityIcon(settings?.profileVisibility || 'GROUP')}
                          Profile Visibility
                        </Label>
                        <p className="text-sm text-gray-600">
                          {getVisibilityDescription(settings?.profileVisibility || 'GROUP')}
                        </p>
                      </div>
                      <Select
                        value={settings?.profileVisibility || 'GROUP'}
                        onValueChange={(value) => updateSettings({ profileVisibility: value as any })}
                        disabled={saving}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PUBLIC">Public</SelectItem>
                          <SelectItem value="GROUP">Group</SelectItem>
                          <SelectItem value="PRIVATE">Private</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Separator />

                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <Label className="flex items-center gap-2">
                          {getVisibilityIcon(settings?.goalVisibility || 'GROUP')}
                          Goal Visibility
                        </Label>
                        <p className="text-sm text-gray-600">
                          {getVisibilityDescription(settings?.goalVisibility || 'GROUP')}
                        </p>
                      </div>
                      <Select
                        value={settings?.goalVisibility || 'GROUP'}
                        onValueChange={(value) => updateSettings({ goalVisibility: value as any })}
                        disabled={saving}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PUBLIC">Public</SelectItem>
                          <SelectItem value="GROUP">Group</SelectItem>
                          <SelectItem value="PRIVATE">Private</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Separator />

                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <Label className="flex items-center gap-2">
                          {getVisibilityIcon(settings?.progressVisibility || 'GROUP')}
                          Progress Visibility
                        </Label>
                        <p className="text-sm text-gray-600">
                          {getVisibilityDescription(settings?.progressVisibility || 'GROUP')}
                        </p>
                      </div>
                      <Select
                        value={settings?.progressVisibility || 'GROUP'}
                        onValueChange={(value) => updateSettings({ progressVisibility: value as any })}
                        disabled={saving}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PUBLIC">Public</SelectItem>
                          <SelectItem value="GROUP">Group</SelectItem>
                          <SelectItem value="PRIVATE">Private</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Data Sharing Settings */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="h-5 w-5" />
                    Data Sharing
                  </CardTitle>
                  <CardDescription>
                    Control how your data is shared and used.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label>Location Sharing</Label>
                      <p className="text-sm text-gray-600">
                        Allow sharing your city/country for group matching
                      </p>
                    </div>
                    <Switch
                      checked={settings?.locationSharing || false}
                      onCheckedChange={(checked) => updateSettings({ locationSharing: checked })}
                      disabled={saving}
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label>Discord Integration</Label>
                      <p className="text-sm text-gray-600">
                        Enable Discord integration for group communications
                      </p>
                    </div>
                    <Switch
                      checked={settings?.discordIntegration || false}
                      onCheckedChange={(checked) => updateSettings({ discordIntegration: checked })}
                      disabled={saving}
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label>Analytics Opt-Out</Label>
                      <p className="text-sm text-gray-600">
                        Opt out of anonymous analytics and usage tracking
                      </p>
                    </div>
                    <Switch
                      checked={settings?.analyticsOptOut || false}
                      onCheckedChange={(checked) => updateSettings({ analyticsOptOut: checked })}
                      disabled={saving}
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label>Marketing Communications</Label>
                      <p className="text-sm text-gray-600">
                        Opt out of marketing emails and promotional content
                      </p>
                    </div>
                    <Switch
                      checked={settings?.marketingOptOut || false}
                      onCheckedChange={(checked) => updateSettings({ marketingOptOut: checked })}
                      disabled={saving}
                    />
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="data" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                Data Export
              </CardTitle>
              <CardDescription>
                Download a copy of all your data stored in Community Goals.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Your data export will include your profile, goals, progress, check-ins, 
                  group memberships, and all other personal data we have on file.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Button
                  onClick={() => exportData('JSON')}
                  disabled={exporting}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Export as JSON
                </Button>
                <Button
                  onClick={() => exportData('CSV')}
                  disabled={exporting}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <FileDown className="h-4 w-4" />
                  Export as CSV
                </Button>
                <Button
                  onClick={() => exportData('PDF')}
                  disabled={exporting}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Export as PDF
                </Button>
              </div>

              {compliance?.lastDataExport && (
                <p className="text-sm text-gray-600">
                  Last export: {new Date(compliance.lastDataExport).toLocaleDateString()}
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                GDPR Compliance
              </CardTitle>
              <CardDescription>
                Your privacy rights and data processing information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {compliance && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center p-4 border rounded-lg">
                      <Clock className="h-8 w-8 mx-auto text-blue-600 mb-2" />
                      <p className="text-2xl font-bold">{compliance.dataRetentionDays}</p>
                      <p className="text-sm text-gray-600">Days of data</p>
                    </div>
                    
                    <div className="text-center p-4 border rounded-lg">
                      <CheckCircle className="h-8 w-8 mx-auto text-green-600 mb-2" />
                      <p className="text-2xl font-bold">
                        {Object.values(compliance.consentStatus).filter(Boolean).length}
                      </p>
                      <p className="text-sm text-gray-600">Active consents</p>
                    </div>
                    
                    <div className="text-center p-4 border rounded-lg">
                      <Settings className="h-8 w-8 mx-auto text-purple-600 mb-2" />
                      <p className="text-2xl font-bold">{compliance.rightsExercised.length}</p>
                      <p className="text-sm text-gray-600">Rights exercised</p>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h4 className="font-semibold mb-3">Consent Status</h4>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span>Data Processing</span>
                        <Badge variant={compliance.consentStatus.dataProcessing ? 'default' : 'secondary'}>
                          {compliance.consentStatus.dataProcessing ? 'Consented' : 'Not Consented'}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Marketing Communications</span>
                        <Badge variant={compliance.consentStatus.marketing ? 'default' : 'secondary'}>
                          {compliance.consentStatus.marketing ? 'Consented' : 'Opted Out'}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Analytics</span>
                        <Badge variant={compliance.consentStatus.analytics ? 'default' : 'secondary'}>
                          {compliance.consentStatus.analytics ? 'Consented' : 'Opted Out'}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Under GDPR, you have the right to access, rectify, erase, restrict processing, 
                      data portability, and object to processing of your personal data.
                    </AlertDescription>
                  </Alert>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-600">
                <Trash2 className="h-5 w-5" />
                Danger Zone
              </CardTitle>
              <CardDescription>
                Irreversible actions that will affect your account permanently.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  These actions are permanent and cannot be undone. Please proceed with caution.
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <div className="p-4 border border-red-200 rounded-lg">
                  <h4 className="font-semibold text-red-800 mb-2">Delete Account</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Permanently delete your account and all associated data. This action cannot be undone.
                  </p>
                  
                  <Dialog open={deletionDialog} onOpenChange={setDeletionDialog}>
                    <DialogTrigger asChild>
                      <Button variant="destructive" className="flex items-center gap-2">
                        <UserX className="h-4 w-4" />
                        Delete Account
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Confirm Account Deletion</DialogTitle>
                        <DialogDescription>
                          This action will permanently delete your account and all associated data.
                          You will receive a confirmation email before the deletion is processed.
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="reason">Reason for deletion (optional)</Label>
                          <Textarea
                            id="reason"
                            value={deletionReason}
                            onChange={(e) => setDeletionReason(e.target.value)}
                            placeholder="Help us improve by sharing why you're leaving..."
                          />
                        </div>
                        
                        <Alert>
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            <strong>This action is permanent.</strong> Your account will be scheduled 
                            for deletion in 7 days. You'll receive an email with confirmation instructions.
                          </AlertDescription>
                        </Alert>
                        
                        <div className="flex justify-end space-x-2">
                          <Button
                            variant="outline"
                            onClick={() => setDeletionDialog(false)}
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="destructive"
                            onClick={requestAccountDeletion}
                          >
                            Request Deletion
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>

                <div className="p-4 border border-orange-200 rounded-lg">
                  <h4 className="font-semibold text-orange-800 mb-2">Anonymize Data</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Remove personal information while keeping contributions anonymous.
                  </p>
                  <Button variant="outline" className="flex items-center gap-2">
                    <EyeOff className="h-4 w-4" />
                    Anonymize Data
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}