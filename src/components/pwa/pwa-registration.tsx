'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Download, Wifi, WifiOff, RefreshCw } from 'lucide-react'

interface PWARegistrationProps {
  children?: React.ReactNode
}

export function PWARegistration({ children }: PWARegistrationProps) {
  const [isSupported, setIsSupported] = useState(false)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isOnline, setIsOnline] = useState(true)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [showInstallPrompt, setShowInstallPrompt] = useState(false)

  useEffect(() => {
    // Check if service workers are supported
    if ('serviceWorker' in navigator) {
      setIsSupported(true)
      registerServiceWorker()
    }

    // Check if app is already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true)
    }

    // Monitor online/offline status
    setIsOnline(navigator.onLine)
    
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    // Handle beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault()
      setDeferredPrompt(e)
      setShowInstallPrompt(true)
    }

    // Handle app installation
    const handleAppInstalled = () => {
      setIsInstalled(true)
      setShowInstallPrompt(false)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const registerServiceWorker = async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
        updateViaCache: 'none'
      })

      setRegistration(registration)

      // Check for updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing
        
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              setUpdateAvailable(true)
            }
          })
        }
      })

      // Handle messages from service worker
      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'SYNC_SUCCESS') {
          console.log('Background sync completed:', event.data.url)
          // You could show a toast notification here
        }
      })

      console.log('Service Worker registered successfully')

    } catch (error) {
      console.error('Service Worker registration failed:', error)
    }
  }

  const handleInstallApp = async () => {
    if (!deferredPrompt) return

    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt')
    } else {
      console.log('User dismissed the install prompt')
    }
    
    setDeferredPrompt(null)
    setShowInstallPrompt(false)
  }

  const handleUpdateApp = () => {
    if (registration && registration.waiting) {
      registration.waiting.postMessage({ type: 'SKIP_WAITING' })
      window.location.reload()
    }
  }

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission()
      
      if (permission === 'granted') {
        console.log('Notification permission granted')
        
        // Register for push notifications if supported
        if (registration && 'pushManager' in registration) {
          try {
            // In a real app, you'd get this from your server
            const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
            
            if (vapidPublicKey) {
              const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: vapidPublicKey
              })
              
              // Send subscription to your server
              console.log('Push subscription:', subscription)
            }
          } catch (error) {
            console.error('Failed to subscribe to push notifications:', error)
          }
        }
      }
    }
  }

  return (
    <>
      {children}
      
      {/* Update Available Banner */}
      {updateAvailable && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-blue-600 text-white p-4">
          <div className="container mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              <span>A new version is available!</span>
            </div>
            <Button 
              onClick={handleUpdateApp}
              variant="secondary"
              size="sm"
            >
              Update Now
            </Button>
          </div>
        </div>
      )}

      {/* Install App Prompt */}
      {showInstallPrompt && !isInstalled && (
        <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
          <Alert className="bg-gradient-to-r from-blue-500 to-purple-600 text-white border-0">
            <Download className="h-4 w-4" />
            <AlertDescription className="flex items-center justify-between">
              <div>
                <p className="font-medium">Install Community Goals</p>
                <p className="text-sm opacity-90">Get quick access and offline features</p>
              </div>
              <div className="flex gap-2 ml-4">
                <Button 
                  onClick={() => setShowInstallPrompt(false)}
                  variant="ghost"
                  size="sm"
                  className="text-white hover:bg-white/20"
                >
                  Later
                </Button>
                <Button 
                  onClick={handleInstallApp}
                  variant="secondary"
                  size="sm"
                >
                  Install
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-40">
          <Alert className="bg-orange-100 border-orange-300">
            <WifiOff className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              You're offline. Changes will sync when connection is restored.
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Online Indicator (when coming back online) */}
      {isOnline && typeof window !== 'undefined' && (
        <div className="fixed bottom-4 left-4 z-40">
          <Alert className="bg-green-100 border-green-300 animate-in slide-in-from-bottom-4 duration-500">
            <Wifi className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Back online! Syncing your changes...
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Notification Permission Prompt */}
      {isSupported && 'Notification' in window && Notification.permission === 'default' && (
        <div className="fixed bottom-20 left-4 right-4 z-40 md:left-auto md:right-4 md:w-96">
          <Alert>
            <AlertDescription className="flex items-center justify-between">
              <div>
                <p className="font-medium">Enable Notifications</p>
                <p className="text-sm text-gray-600">Get reminders for your daily check-ins</p>
              </div>
              <div className="flex gap-2 ml-4">
                <Button 
                  onClick={() => {/* Handle later */}}
                  variant="ghost"
                  size="sm"
                >
                  Later
                </Button>
                <Button 
                  onClick={requestNotificationPermission}
                  size="sm"
                >
                  Enable
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      )}
    </>
  )
}

export default PWARegistration