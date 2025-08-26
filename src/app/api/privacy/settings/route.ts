import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth/config'
import { privacyDataService } from '@/lib/privacy/service'
import { z } from 'zod'

const PrivacySettingsSchema = z.object({
  profileVisibility: z.enum(['PUBLIC', 'GROUP', 'PRIVATE']).optional(),
  goalVisibility: z.enum(['PUBLIC', 'GROUP', 'PRIVATE']).optional(),
  progressVisibility: z.enum(['PUBLIC', 'GROUP', 'PRIVATE']).optional(),
  locationSharing: z.boolean().optional(),
  discordIntegration: z.boolean().optional(),
  analyticsOptOut: z.boolean().optional(),
  marketingOptOut: z.boolean().optional(),
  dataProcessingConsent: z.boolean().optional(),
  minimumDataRetention: z.boolean().optional(),
})

const DataExportSchema = z.object({
  format: z.enum(['JSON', 'CSV', 'PDF']).optional().default('JSON'),
  includeDeleted: z.boolean().optional().default(false),
})

const AccountDeletionSchema = z.object({
  reason: z.string().optional(),
  scheduledFor: z.string().datetime().optional(),
  confirmationToken: z.string().optional(),
})

// GET /api/privacy/settings - Get user's privacy settings
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const url = new URL(request.url)
    const action = url.searchParams.get('action')

    switch (action) {
      case 'export':
        // Handle data export request
        const exportParams = DataExportSchema.parse({
          format: url.searchParams.get('format') || 'JSON',
          includeDeleted: url.searchParams.get('includeDeleted') === 'true',
        })

        const exportData = await privacyDataService.exportUserData(
          session.user.id,
          exportParams.format,
          exportParams.includeDeleted
        )

        // Set appropriate headers for download
        const filename = `community-goals-data-${session.user.id}-${Date.now()}.${exportParams.format.toLowerCase()}`
        
        return NextResponse.json(exportData, {
          headers: {
            'Content-Disposition': `attachment; filename="${filename}"`,
            'Content-Type': 'application/json',
          },
        })

      case 'compliance':
        // Get privacy compliance summary
        const compliance = await privacyDataService.getPrivacyCompliance(session.user.id)
        return NextResponse.json({
          success: true,
          data: compliance
        })

      default:
        // Get privacy settings
        const settings = await privacyDataService.getPrivacySettings(session.user.id)
        
        if (!settings) {
          return NextResponse.json(
            { error: 'Privacy settings not found' },
            { status: 404 }
          )
        }

        return NextResponse.json({
          success: true,
          data: settings
        })
    }

  } catch (error) {
    console.error('Privacy settings GET error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid query parameters',
          details: error.issues
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to retrieve privacy settings' },
      { status: 500 }
    )
  }
}

// PUT /api/privacy/settings - Update privacy settings
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const validatedData = PrivacySettingsSchema.parse(body)

    const success = await privacyDataService.updatePrivacySettings(
      session.user.id,
      validatedData
    )

    if (!success) {
      return NextResponse.json(
        { error: 'Failed to update privacy settings' },
        { status: 500 }
      )
    }

    // Get updated settings
    const updatedSettings = await privacyDataService.getPrivacySettings(session.user.id)

    return NextResponse.json({
      success: true,
      data: updatedSettings,
      message: 'Privacy settings updated successfully'
    })

  } catch (error) {
    console.error('Privacy settings PUT error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid privacy settings data',
          details: error.issues
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to update privacy settings' },
      { status: 500 }
    )
  }
}

// POST /api/privacy/settings - Handle privacy actions (deletion, anonymization)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { action } = body

    switch (action) {
      case 'request_deletion':
        const deletionData = AccountDeletionSchema.parse(body)
        const scheduledFor = deletionData.scheduledFor 
          ? new Date(deletionData.scheduledFor) 
          : undefined

        const deletionRequest = await privacyDataService.requestAccountDeletion(
          session.user.id,
          deletionData.reason,
          scheduledFor
        )

        return NextResponse.json({
          success: true,
          data: {
            confirmationToken: deletionRequest.confirmationToken.substring(0, 8) + '...', // Partial for security
            scheduledFor: deletionRequest.scheduledFor,
            message: 'Account deletion request submitted. Check your email for confirmation instructions.'
          }
        })

      case 'confirm_deletion':
        if (!body.confirmationToken) {
          return NextResponse.json(
            { error: 'Confirmation token is required' },
            { status: 400 }
          )
        }

        const confirmed = await privacyDataService.confirmAccountDeletion(
          session.user.id,
          body.confirmationToken
        )

        if (!confirmed) {
          return NextResponse.json(
            { error: 'Invalid confirmation token or deletion failed' },
            { status: 400 }
          )
        }

        return NextResponse.json({
          success: true,
          message: 'Account deletion confirmed and executed'
        })

      case 'anonymize_data':
        const anonymized = await privacyDataService.anonymizeUserData(session.user.id)

        if (!anonymized) {
          return NextResponse.json(
            { error: 'Failed to anonymize user data' },
            { status: 500 }
          )
        }

        return NextResponse.json({
          success: true,
          message: 'User data has been anonymized successfully'
        })

      default:
        return NextResponse.json(
          { error: 'Invalid action' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Privacy action POST error:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid request data',
          details: error.issues
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to process privacy action' },
      { status: 500 }
    )
  }
}
