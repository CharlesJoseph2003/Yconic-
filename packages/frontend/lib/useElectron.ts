'use client'

import { useEffect, useState } from 'react'
import electronService from './electronService'

/**
 * Hook to check if the app is running in Electron
 */
export function useIsElectron() {
  const [isElectron, setIsElectron] = useState(false)

  useEffect(() => {
    setIsElectron(electronService.isElectronApp())
  }, [])

  return isElectron
}

/**
 * Hook to listen for backend messages
 */
export function useBackendMessages(callback: (message: any) => void) {
  useEffect(() => {
    const unsubscribe = electronService.onBackendMessage(callback)
    return unsubscribe
  }, [callback])
}

/**
 * Hook to get app information
 */
export function useAppInfo() {
  const [appInfo, setAppInfo] = useState({
    version: '1.0.0',
    platform: 'web',
  })

  useEffect(() => {
    if (electronService.isElectronApp()) {
      setAppInfo({
        version: electronService.getAppVersion(),
        platform: electronService.getPlatform(),
      })
    }
  }, [])

  return appInfo
}

export { electronService }
