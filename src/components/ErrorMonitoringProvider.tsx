'use client'

import { useErrorMonitoring } from '@/hooks/useErrorMonitoring'

interface ErrorMonitoringProviderProps {
  children: React.ReactNode
}

export function ErrorMonitoringProvider({ children }: ErrorMonitoringProviderProps) {
  useErrorMonitoring()
  return <>{children}</>
}