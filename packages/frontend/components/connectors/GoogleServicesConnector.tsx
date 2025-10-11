'use client'

import React, { useState, useEffect } from 'react'
import { Mail, Calendar, HardDrive, FileText, Sheet, CheckSquare, Video, CheckCircle, XCircle, Loader2, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useApp } from '@/contexts/AppContext'
import { apiClient } from '@/lib/api/client'
import { useToast } from '@/hooks/use-toast'

interface GoogleService {
  id: string
  name: string
  icon: React.ComponentType<any>
  description: string
  authConfigId: string
}

const GOOGLE_SERVICES: GoogleService[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    icon: Mail,
    description: 'Send and manage emails, search threads, create drafts',
    authConfigId: 'ac_2rRGkiYox5z-',
  },
  {
    id: 'calendar',
    name: 'Google Calendar',
    icon: Calendar,
    description: 'Create events, schedule meetings, find free slots',
    authConfigId: 'ac_7SwRZf9IhNOk',
  },
  {
    id: 'drive',
    name: 'Google Drive',
    icon: HardDrive,
    description: 'Manage files and folders, share documents, set permissions',
    authConfigId: 'ac_wbvmqF2m9b4e',
  },
  {
    id: 'docs',
    name: 'Google Docs',
    icon: FileText,
    description: 'Create and edit documents, add content',
    authConfigId: 'ac_W2NUn7ck2YdP',
  },
  {
    id: 'sheets',
    name: 'Google Sheets',
    icon: Sheet,
    description: 'Create spreadsheets, update cells, format data',
    authConfigId: 'ac_yu4IpQP7a3DS',
  },
  {
    id: 'tasks',
    name: 'Google Tasks',
    icon: CheckSquare,
    description: 'Create and manage to-do lists and tasks',
    authConfigId: 'ac_TYZLCju5PZo3',
  },
  {
    id: 'meet',
    name: 'Google Meet',
    icon: Video,
    description: 'Create and manage video meeting links',
    authConfigId: 'ac_wpFtFeMLSukE',
  },
]

export function GoogleServicesConnector() {
  const { userEmail, connectedServices, setConnectedServices } = useApp()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [connecting, setConnecting] = useState<Set<string>>(new Set())
  const [authWindows, setAuthWindows] = useState<Map<string, Window>>(new Map())

  useEffect(() => {
    if (userEmail) {
      // Try to load from cache first for instant UI update
      if (typeof window !== 'undefined') {
        const cached = localStorage.getItem(`connectedServices_${userEmail}`)
        if (cached) {
          try {
            const cachedServices = JSON.parse(cached)
            setConnectedServices(cachedServices)
            console.log('Loaded initial services from cache:', cachedServices)
          } catch (e) {
            console.error('Failed to parse initial cached services:', e)
          }
        }
      }
      
      // Then fetch fresh data from backend
      loadConnectedServices()
    } else {
      setLoading(false)
    }
  }, [userEmail])

  const loadConnectedServices = async () => {
    if (!userEmail) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      console.log('Loading connected services for:', userEmail)
      const response = await apiClient.getConnectedServices(userEmail)
      console.log('Connected services response:', response)
      
      const services = response.connected_services.map(s => s.service)
      setConnectedServices(services)
      
      // Persist to localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem(`connectedServices_${userEmail}`, JSON.stringify(services))
      }
    } catch (error) {
      console.error('Failed to load connected services:', error)
      
      // Try to load from localStorage as fallback
      if (typeof window !== 'undefined') {
        const cached = localStorage.getItem(`connectedServices_${userEmail}`)
        if (cached) {
          try {
            const cachedServices = JSON.parse(cached)
            setConnectedServices(cachedServices)
            console.log('Loaded connected services from cache:', cachedServices)
            return
          } catch (e) {
            console.error('Failed to parse cached services:', e)
          }
        }
      }
      
      // Set empty array on error so UI still shows
      setConnectedServices([])
      
      // Only toast if it's not a 404 (user not found is ok)
      if (!(error instanceof Error && error.message.includes('404'))) {
        toast({
          title: 'Error',
          description: 'Failed to load connected services. Please try again.',
          variant: 'destructive',
        })
      }
    } finally {
      setLoading(false)
    }
  }

  const handleConnect = async (service: GoogleService) => {
    if (!userEmail) {
      toast({
        title: 'Email Required',
        description: 'Please sign up first',
        variant: 'destructive',
      })
      return
    }

    setConnecting(prev => new Set(prev).add(service.id))

    try {
      const response = await apiClient.connectService(service.id, {
        email: userEmail,
        service: service.id,
      })

      // Open auth URL in new window
      const authWindow = window.open(
        response.auth_url,
        `${service.id}_auth`,
        'width=600,height=700,scrollbars=yes'
      )

      if (authWindow) {
        setAuthWindows(prev => new Map(prev).set(service.id, authWindow))

        // Poll for window close to refresh status
        const checkWindow = setInterval(() => {
          if (authWindow.closed) {
            clearInterval(checkWindow)
            setAuthWindows(prev => {
              const next = new Map(prev)
              next.delete(service.id)
              return next
            })
            // Reload connected services after OAuth
            setTimeout(async () => {
              await loadConnectedServices()
              
              // Optimistically update state
              setConnectedServices(prev => {
                if (!prev.includes(service.id)) {
                  const updated = [...prev, service.id]
                  // Save to localStorage
                  if (typeof window !== 'undefined' && userEmail) {
                    localStorage.setItem(`connectedServices_${userEmail}`, JSON.stringify(updated))
                  }
                  return updated
                }
                return prev
              })
              
              toast({
                title: 'Connection Complete',
                description: `${service.name} has been connected successfully`,
              })
            }, 2000) // Increased delay to ensure backend processes the connection
          }
        }, 500)
      }
    } catch (error) {
      console.error(`Failed to connect ${service.id}:`, error)
      toast({
        title: 'Connection Failed',
        description: error instanceof Error ? error.message : 'Failed to connect service',
        variant: 'destructive',
      })
    } finally {
      setConnecting(prev => {
        const next = new Set(prev)
        next.delete(service.id)
        return next
      })
    }
  }

  const handleDisconnect = async (service: GoogleService) => {
    if (!userEmail) return

    try {
      await apiClient.disconnectService(service.id, userEmail)
      
      const updated = connectedServices.filter(s => s !== service.id)
      setConnectedServices(updated)
      
      // Update localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem(`connectedServices_${userEmail}`, JSON.stringify(updated))
      }
      
      toast({
        title: 'Disconnected',
        description: `${service.name} has been disconnected`,
      })
    } catch (error) {
      console.error(`Failed to disconnect ${service.id}:`, error)
      toast({
        title: 'Error',
        description: 'Failed to disconnect service',
        variant: 'destructive',
      })
    }
  }

  const isConnected = (serviceId: string) => {
    return connectedServices.includes(serviceId)
  }

  const isConnecting = (serviceId: string) => {
    return connecting.has(serviceId)
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading services...</p>
        </div>
      </div>
    )
  }

  if (!userEmail) {
    return (
      <div className="p-6">
        <div className="text-center py-12 bg-muted/30 rounded-lg border border-dashed">
          <Mail className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium mb-2">Email Required</h3>
          <p className="text-muted-foreground">
            Please sign up first to connect Google services
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Google Workspace Services</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Connect your Google services to enable AI assistant features
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {GOOGLE_SERVICES.map((service) => {
          const Icon = service.icon
          const connected = isConnected(service.id)
          const connectingNow = isConnecting(service.id)

          return (
            <div
              key={service.id}
              className={`p-5 bg-card border rounded-lg transition-all hover:shadow-md ${
                connected ? 'ring-2 ring-primary/20 bg-primary/5' : 'border-border'
              }`}
            >
              {/* Header */}
              <div className="flex items-start gap-3 mb-3">
                <div
                  className={`w-12 h-12 flex-shrink-0 rounded-lg flex items-center justify-center transition-all ${
                    connectingNow
                      ? 'bg-primary/50 animate-pulse'
                      : connected
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                  }`}
                >
                  {connectingNow ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <Icon className="w-6 h-6" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold">{service.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    {connectingNow ? (
                      <Loader2 className="w-4 h-4 text-primary animate-spin" />
                    ) : connected ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <XCircle className="w-4 h-4 text-gray-400" />
                    )}
                    <span
                      className={`text-xs px-2 py-0.5 rounded ${
                        connectingNow
                          ? 'bg-primary/20 text-primary'
                          : connected
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                      }`}
                    >
                      {connectingNow
                        ? 'Connecting...'
                        : connected
                          ? 'Connected'
                          : 'Not Connected'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                {service.description}
              </p>

              {/* Action Button */}
              {connected ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDisconnect(service)}
                  className="w-full"
                >
                  Disconnect
                </Button>
              ) : (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => handleConnect(service)}
                  disabled={connectingNow}
                  className="w-full"
                >
                  {connectingNow ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Connecting
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Connect
                    </>
                  )}
                </Button>
              )}
            </div>
          )
        })}
      </div>

      {connectedServices.length > 0 && (
        <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
          <p className="text-sm text-green-800 dark:text-green-200">
            <CheckCircle className="w-4 h-4 inline mr-2" />
            You have {connectedServices.length} service{connectedServices.length > 1 ? 's' : ''} connected.
            Start chatting with the AI assistant!
          </p>
        </div>
      )}
    </div>
  )
}
