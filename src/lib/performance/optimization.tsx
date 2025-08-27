import React, { lazy, ComponentType, LazyExoticComponent, useState, useEffect } from 'react'
import dynamic from 'next/dynamic'

// Type declarations for gtag
declare global {
  interface Window {
    gtag?: (
      command: string,
      targetId: string,
      config?: Record<string, any>
    ) => void
  }
}

/**
 * Performance optimization utilities
 */

// Lazy loading with loading fallback
export function createLazyComponent<T extends ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  fallback?: React.ComponentType
): LazyExoticComponent<T> {
  return lazy(importFn)
}

// Dynamic imports with SSR control
export function createDynamicComponent<T = Record<string, unknown>>(
  importFn: () => Promise<{ default: ComponentType<T> }>,
  options: {
    ssr?: boolean
  } = {}
) {
  return dynamic(importFn, {
    ssr: options.ssr ?? true,
  })
}

// Debounce utility for expensive operations
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => func(...args), delay)
  }
}

// Throttle utility for high-frequency events
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

// Intersection Observer hook for lazy loading
export function useIntersectionObserver(
  elementRef: React.RefObject<Element>,
  options: IntersectionObserverInit = {}
) {
  const [isIntersecting, setIsIntersecting] = useState(false)
  const [hasIntersected, setHasIntersected] = useState(false)

  useEffect(() => {
    const element = elementRef.current
    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsIntersecting(entry.isIntersecting)
        if (entry.isIntersecting && !hasIntersected) {
          setHasIntersected(true)
        }
      },
      {
        threshold: 0.1,
        ...options,
      }
    )

    observer.observe(element)

    return () => {
      observer.unobserve(element)
    }
  }, [elementRef, options, hasIntersected])

  return { isIntersecting, hasIntersected }
}

// Memory-efficient data fetching with cache
class DataCache {
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>()
  
  set(key: string, data: any, ttl: number = 5 * 60 * 1000) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl,
    })
  }
  
  get(key: string): any | null {
    const entry = this.cache.get(key)
    
    if (!entry) return null
    
    const isExpired = Date.now() - entry.timestamp > entry.ttl
    
    if (isExpired) {
      this.cache.delete(key)
      return null
    }
    
    return entry.data
  }
  
  
  clear() {
    this.cache.clear()
  }
  
  size() {
    return this.cache.size
  }
}

export const dataCache = new DataCache()

// Performance monitoring utilities
export class PerformanceMonitor {
  private static marks = new Map<string, number>()
  
  static mark(name: string) {
    this.marks.set(name, performance.now())
  }
  
  static measure(name: string, startMark: string): number {
    const startTime = this.marks.get(startMark)
    if (!startTime) {
      console.warn(`Start mark "${startMark}" not found`)
      return 0
    }
    
    const duration = performance.now() - startTime
    console.log(`Performance: ${name} took ${duration.toFixed(2)}ms`)
    
    return duration
  }
  
  static measureComponent(componentName: string) {
    return {
      start: () => this.mark(`${componentName}-start`),
      end: () => this.measure(componentName, `${componentName}-start`),
    }
  }
}

// Image optimization utility
export interface OptimizedImageProps {
  src: string
  alt: string
  width?: number
  height?: number
  priority?: boolean
  quality?: number
  placeholder?: 'blur' | 'empty'
  blurDataURL?: string
  className?: string
  loading?: 'lazy' | 'eager'
}

export const getOptimizedImageProps = (props: OptimizedImageProps) => {
  const {
    src,
    alt,
    width = 400,
    height = 300,
    priority = false,
    quality = 85,
    placeholder = 'empty',
    loading = 'lazy',
    ...rest
  } = props

  return {
    src,
    alt,
    width,
    height,
    priority,
    quality,
    placeholder,
    loading,
    sizes: width < 768 
      ? '100vw' 
      : width < 1200 
      ? '50vw' 
      : '33vw',
    ...rest,
  }
}

// Bundle size optimization
export const LazyComponents = {
  // Heavy components that should be loaded on demand
  AdminAnalytics: createDynamicComponent(
    () => import('@/app/admin/analytics/page'),
    { ssr: false }
  ),
  
  SeasonCommit: createDynamicComponent(
    () => import('@/app/seasons/commit/page'),
    { ssr: false }
  ),
  
  PrivacySettings: createDynamicComponent(
    () => import('@/app/privacy/settings/page'),
    { ssr: false }
  ),
  
  CommunityRoadmap: createDynamicComponent(
    () => import('@/app/community/roadmap/page'),
    { ssr: false }
  ),
  
  // Chart components (heavy libraries)
  // TODO: Create these components
  // ProgressChart: createDynamicComponent(
  //   () => import('@/components/analytics/progress-chart'),
  //   { 
  //     ssr: false,
  //     loading: () => (
  //       <div className="h-64 bg-gray-100 animate-pulse rounded-lg flex items-center justify-center">
  //         <div className="text-gray-500">Loading chart...</div>
  //       </div>
  //     )
  //   }
  // ),
  
  // HeatMap: createDynamicComponent(
  //   () => import('@/components/progress/heat-map'),
  //   { 
  //     ssr: false,
  //     loading: () => (
  //       <div className="h-32 bg-gray-100 animate-pulse rounded-lg flex items-center justify-center">
  //         <div className="text-gray-500">Loading heat map...</div>
  //       </div>
  //     )
  //   }
  // ),
}

// Critical CSS optimization
export const criticalStyles = {
  // Inline critical styles for above-the-fold content
  layout: `
    .layout-container {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .main-content {
      flex: 1;
      padding: 1rem;
    }
    .loading-skeleton {
      background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
      background-size: 200% 100%;
      animation: loading 1.5s infinite;
    }
    @keyframes loading {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `,
  
  // Critical dashboard styles
  dashboard: `
    .dashboard-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 1rem;
      margin-bottom: 2rem;
    }
    .stat-card {
      background: white;
      border-radius: 0.5rem;
      padding: 1.5rem;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
    }
  `,
}

// Resource hints for preloading
export const resourceHints = {
  preloadCriticalFonts: [
    { href: '/fonts/inter-var.woff2', as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
    { href: '/fonts/poppins-600.woff2', as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
  ],
  
  preconnectDomains: [
    'https://fonts.googleapis.com',
    'https://fonts.gstatic.com',
    'https://api.openrouter.ai',
  ],
  
  prefetchRoutes: [
    '/dashboard',
    '/goals',
    '/community',
    '/seasons',
  ],
}

// Error boundary for performance monitoring
export class PerformanceErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ComponentType<{ error: Error }> },
  { hasError: boolean; error?: Error }
> {
  constructor(props: any) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error) {
    PerformanceMonitor.mark('error-boundary-triggered')
    console.error('Performance Error Boundary:', error)
    
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Performance Error Details:', error, errorInfo)
    
    // Report to error monitoring service
    if (typeof window !== 'undefined' && window.gtag) {
      window.gtag('event', 'exception', {
        description: error.message,
        fatal: false,
      })
    }
  }

  render() {
    if (this.state.hasError) {
      const Fallback = this.props.fallback
      
      if (Fallback && this.state.error) {
        return <Fallback error={this.state.error} />
      }
      
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Something went wrong</h2>
            <p className="text-gray-600 mb-6">We&apos;re sorry, but there was an error loading this page.</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              Reload Page
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

// Web Vitals monitoring
export const measureWebVitals = (metric: any) => {
  const { name, value, id } = metric
  
  console.log(`Web Vital ${name}:`, value)
  
  // Send to analytics
  if (typeof window !== 'undefined' && window.gtag) {
    window.gtag('event', name, {
      custom_parameter_1: id,
      custom_parameter_2: Math.round(value),
    })
  }
}

export default {
  debounce,
  throttle,
  useIntersectionObserver,
  dataCache,
  PerformanceMonitor,
  getOptimizedImageProps,
  LazyComponents,
  criticalStyles,
  resourceHints,
  PerformanceErrorBoundary,
  measureWebVitals,
}