'use client'

import React, { useState, useEffect } from 'react'
import { 
  Plug, CheckCircle, XCircle, Loader2, Settings, 
  FolderOpen, Cloud, Github, GitBranch, MessageSquare, 
  Database, Search, Globe, Brain, GitCommit, Wrench
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { Badge } from '@/components/ui/badge'
import { MCPConfigDialog } from './MCPConfigDialog'
import { MCPErrorDisplay } from './MCPErrorDisplay'
import { AddCustomMCPDialog } from './AddCustomMCPDialog'
import { MCPToolsViewer } from './MCPToolsViewer'

// Icon mapping for MCP servers
const ICON_MAP = {
  FolderOpen,
  Cloud,
  Github,
  GitBranch,
  MessageSquare,
  Database,
  Search,
  Globe,
  Brain,
  GitCommit,
}

interface MCPServer {
  id: string
  name: string
  displayName: string
  description: string
  icon: string
  category: string
  type: string
  package: string
  requiresSetup?: boolean
  requiresAuth?: boolean
  authType?: string
  setupInstructions?: string
  setupFields?: any[]
  tools: string[]
  status: string
}

export function ServiceConnectors() {
  const { toast } = useToast()
  const [servers, setServers] = useState<Record<string, MCPServer[]>>({})
  const [loading, setLoading] = useState(true)
  const [connectingServices, setConnectingServices] = useState<Set<string>>(new Set())
  const [serverStatuses, setServerStatuses] = useState<Record<string, string>>({})
  const [configDialogServer, setConfigDialogServer] = useState<MCPServer | null>(null)
  const [serverErrors, setServerErrors] = useState<Record<string, any>>({})
  const [showAddCustomDialog, setShowAddCustomDialog] = useState(false)
  const [toolsViewerServer, setToolsViewerServer] = useState<MCPServer | null>(null)
  const [sortBy, setSortBy] = useState<'stars' | 'newest' | 'category'>('stars')

  // Load MCP servers on mount
  useEffect(() => {
    loadMCPServers()
  }, [])

  const loadMCPServers = async () => {
    try {
      setLoading(true)
      // Check if we're in Electron
      if (typeof window !== 'undefined' && window.electronAPI?.mcp) {
        // Get servers grouped by category
        const result = await window.electronAPI.mcp.getServersByCategory()
        if (result.success) {
          setServers(result.serversByCategory || {})
          // Get current statuses
          const statusResult = await window.electronAPI.mcp.listStatuses()
          if (statusResult.success) {
            setServerStatuses(statusResult.statuses || {})
          }
        } else {
          console.error('Failed to load MCP servers:', result.error)
          toast({
            title: 'Failed to Load Servers',
            description: 'Could not load MCP server catalog',
            variant: 'destructive',
          })
        }
      } else {
        // Fallback for development/browser
        console.log('Running in browser mode - MCP not available')
      }
    } catch (error) {
      console.error('Error loading MCP servers:', error)
      toast({
        title: 'Error',
        description: 'Failed to load MCP servers',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleConnectService = async (server: MCPServer, config?: Record<string, any>) => {
    // Check if server requires setup and no config provided
    if ((server.requiresSetup || server.requiresAuth) && !config) {
      // Open config dialog
      setConfigDialogServer(server)
      return
    }

    // Add to connecting set
    setConnectingServices(prev => new Set(prev).add(server.id))
    
    try {
      // Build connection config
      const connectionConfig: any = {
        command: 'npx',
        args: ['-y', server.package],
        env: {}
      }

      // Add config values to env if provided
      if (config) {
        Object.entries(config).forEach(([key, value]) => {
          connectionConfig.env[key] = value
        })
      }

      // Connect to MCP server
      const result = await window.electronAPI.mcp.connect(server.id, connectionConfig)
      
      if (result.success) {
        // Update status
        setServerStatuses(prev => ({
          ...prev,
          [server.id]: 'connected'
        }))
        // Clear any previous errors
        setServerErrors(prev => {
          const next = { ...prev }
          delete next[server.id]
          return next
        })
        toast({
          title: 'Connected!',
          description: `Successfully connected to ${server.displayName}`,
        })
      } else {
        // Store error information
        setServerErrors(prev => ({
          ...prev,
          [server.id]: {
            message: result.error,
            errorType: result.errorType,
            suggestions: result.suggestions,
            isRetryable: result.isRetryable
          }
        }))
        throw new Error(result.error || 'Connection failed')
      }
    } catch (error: any) {
      console.error('Connection failed:', error)
      // Update status to error
      setServerStatuses(prev => ({
        ...prev,
        [server.id]: 'error'
      }))
    } finally {
      // Remove from connecting set
      setConnectingServices(prev => {
        const next = new Set(prev)
        next.delete(server.id)
        return next
      })
    }
  }

  const handleDisconnectService = async (server: MCPServer) => {
    try {
      const result = await window.electronAPI.mcp.disconnect(server.id)
      if (result.success) {
        // Update status
        setServerStatuses(prev => ({
          ...prev,
          [server.id]: 'disconnected'
        }))
        // Clear errors
        setServerErrors(prev => {
          const next = { ...prev }
          delete next[server.id]
          return next
        })
        toast({
          title: 'Disconnected',
          description: `Disconnected from ${server.displayName}`,
        })
      } else {
        throw new Error(result.error || 'Disconnect failed')
      }
    } catch (error: any) {
      console.error('Disconnect failed:', error)
      toast({
        title: 'Disconnect Failed',
        description: error.message || 'Failed to disconnect from server',
        variant: 'destructive',
      })
    }
  }

  const handleRetryConnection = async (server: MCPServer) => {
    // Clear previous error
    setServerErrors(prev => {
      const next = { ...prev }
      delete next[server.id]
      return next
    })
    
    // Add to connecting set
    setConnectingServices(prev => new Set(prev).add(server.id))
    
    try {
      const result = await window.electronAPI.mcp.retryConnection(server.id, 3)
      
      if (result.success) {
        setServerStatuses(prev => ({
          ...prev,
          [server.id]: 'connected'
        }))
        toast({
          title: 'Connected!',
          description: `Successfully reconnected to ${server.displayName}`,
        })
      } else {
        setServerErrors(prev => ({
          ...prev,
          [server.id]: {
            message: result.error,
            errorType: result.errorType,
            suggestions: result.suggestions,
            isRetryable: result.isRetryable
          }
        }))
        setServerStatuses(prev => ({
          ...prev,
          [server.id]: 'error'
        }))
      }
    } catch (error: any) {
      console.error('Retry failed:', error)
      setServerStatuses(prev => ({
        ...prev,
        [server.id]: 'error'
      }))
    } finally {
      setConnectingServices(prev => {
        const next = new Set(prev)
        next.delete(server.id)
        return next
      })
    }
  }

  const getServerStatus = (serverId: string) => {
    return serverStatuses[serverId] || 'disconnected'
  }

  const isConnecting = (serverId: string) => {
    return connectingServices.has(serverId)
  }

  const isConnected = (serverId: string) => {
    const status = getServerStatus(serverId)
    return status === 'connected'
  }

  const getSortedServers = () => {
    if (sortBy === 'stars') {
      // Sort all servers by stars (highest first)
      const allServers = Object.values(servers).flat()
      return allServers.sort((a, b) => {
        const starsA = (a as any).stars || 0
        const starsB = (b as any).stars || 0
        return starsB - starsA
      })
    } else if (sortBy === 'newest') {
      // Sort by newest (reverse order)
      const allServers = Object.values(servers).flat()
      return allServers.reverse()
    } else {
      // Sort by category (default grouped view)
      return null // Will use grouped display
    }
  }

  const handleAddCustomServer = async (serverConfig: any) => {
    try {
      const result = await window.electronAPI.mcp.addCustomServer(serverConfig)
      
      if (result.success) {
        // Reload servers to include the new custom server
        await loadMCPServers()
        
        toast({
          title: 'Server Added!',
          description: `${serverConfig.displayName} has been added successfully`,
        })
      } else {
        throw new Error(result.error || 'Failed to add server')
      }
    } catch (error: any) {
      console.error('Failed to add custom server:', error)
      toast({
        title: 'Failed to Add Server',
        description: error.message || 'Could not add custom server',
        variant: 'destructive',
      })
      throw error
    }
  }

  const handleRemoveCustomServer = async (serverId: string) => {
    try {
      const result = await window.electronAPI.mcp.removeCustomServer(serverId)
      
      if (result.success) {
        // Reload servers to remove the deleted server
        await loadMCPServers()
        
        toast({
          title: 'Server Removed',
          description: 'Custom server has been removed',
        })
      } else {
        throw new Error(result.error || 'Failed to remove server')
      }
    } catch (error: any) {
      console.error('Failed to remove custom server:', error)
      toast({
        title: 'Failed to Remove Server',
        description: error.message || 'Could not remove custom server',
        variant: 'destructive',
      })
    }
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading MCP servers...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="p-6 space-y-6">
        {/* Header with Add Custom Button and Sort Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">MCP Servers</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Connect to Model Context Protocol servers
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'stars' | 'newest' | 'category')}
              className="px-3 py-2 border rounded-md bg-background text-sm w-full sm:w-auto"
            >
              <option value="stars">Sort by Stars</option>
              <option value="newest">Sort by Newest</option>
              <option value="category">Sort by Category</option>
            </select>
            
            <Button
              variant="default"
              onClick={() => setShowAddCustomDialog(true)}
              className="w-full sm:w-auto"
            >
              <Plug className="w-4 h-4 mr-2" />
              Add Custom Server
            </Button>
          </div>
        </div>

        {/* MCP Servers Display */}
        {sortBy === 'category' ? (
          /* Category Grouped View */
          Object.entries(servers).map(([category, categoryServers]) => (
            <div key={category} className="space-y-4">
              <h3 className="text-lg font-medium text-foreground">{category}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categoryServers.map((server) => {
                const IconComponent = ICON_MAP[server.icon as keyof typeof ICON_MAP] || Cloud
                const connected = isConnected(server.id)
                const connecting = isConnecting(server.id)
                const status = getServerStatus(server.id)
                
                return (
                  <div
                    key={server.id}
                    className={`p-4 bg-card border rounded-lg transition-all hover:shadow-md animate-in slide-in-from-bottom flex flex-col min-h-[160px] ${
                      connected ? 'ring-2 ring-primary/20 bg-primary/5' : 'border-border'
                    }`}
                  >
                    {/* Header Section */}
                    <div className="flex items-start gap-3 mb-3">
                      {/* Icon */}
                      <div className={`w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center transition-all ${
                        connecting ? 'bg-primary/50 animate-pulse' :
                        connected ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      }`}>
                        {connecting ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <IconComponent className="w-5 h-5" />
                        )}
                      </div>
                      
                      {/* Title and Status */}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">{server.displayName}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          {connecting ? (
                            <Loader2 className="w-4 h-4 text-primary animate-spin flex-shrink-0" />
                          ) : connected ? (
                            <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                          ) : status === 'error' ? (
                            <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          )}
                          <span className={`text-xs px-2 py-1 rounded transition-all whitespace-nowrap ${
                            connecting
                              ? 'bg-primary/20 text-primary animate-pulse'
                              : connected 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : status === 'error'
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                          }`}>
                            {connecting ? 'Connecting...' : 
                             connected ? 'Connected' : 
                             status === 'error' ? 'Error' : 'Not Connected'}
                          </span>
                        </div>
                      </div>
                      
                      {/* Setup Indicator */}
                      {(server.requiresSetup || server.requiresAuth) && !connected && (
                        <Settings className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      )}
                    </div>
                    
                    {/* Description */}
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3 flex-1">
                      {server.description}
                    </p>
                    
                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 mt-auto">
                      {connected && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setToolsViewerServer(server)}
                          disabled={connecting}
                          className="flex-1 min-w-[120px]"
                        >
                          <Wrench className="w-4 h-4 mr-2" />
                          View Tools
                        </Button>
                      )}
                      {connected ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDisconnectService(server)}
                          disabled={connecting}
                          className="flex-1 min-w-[120px]"
                        >
                          Disconnect
                        </Button>
                      ) : (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleConnectService(server)}
                          disabled={connecting}
                          className="flex-1 min-w-[120px] relative overflow-hidden group"
                        >
                          {connecting ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Connecting
                            </>
                          ) : (
                            <>
                              <Plug className="w-4 h-4 mr-2 group-hover:rotate-12 transition-transform" />
                              Connect
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                    
                    {/* Error Display */}
                    {serverErrors[server.id] && (
                      <div className="mt-3">
                        <MCPErrorDisplay
                          error={serverErrors[server.id]}
                          serverId={server.id}
                          onRetry={() => handleRetryConnection(server)}
                          onDismiss={() => {
                            setServerErrors(prev => {
                              const next = { ...prev }
                              delete next[server.id]
                              return next
                            })
                          }}
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))
        ) : (
          /* Sorted Flat View */
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {getSortedServers()?.map((server) => {
                const IconComponent = ICON_MAP[server.icon as keyof typeof ICON_MAP] || Cloud
                const connected = isConnected(server.id)
                const connecting = isConnecting(server.id)
                const status = getServerStatus(server.id)
                
                return (
                  <div
                    key={server.id}
                    className={`p-4 bg-card border rounded-lg transition-all hover:shadow-md animate-in slide-in-from-bottom flex flex-col min-h-[160px] ${
                      connected ? 'ring-2 ring-primary/20 bg-primary/5' : 'border-border'
                    }`}
                  >
                    {/* Header Section */}
                    <div className="flex items-start gap-3 mb-3">
                      {/* Icon */}
                      <div className={`w-10 h-10 flex-shrink-0 rounded-lg flex items-center justify-center transition-all ${
                        connecting ? 'bg-primary/50 animate-pulse' :
                        connected ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      }`}>
                        {connecting ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <IconComponent className="w-5 h-5" />
                        )}
                      </div>
                      
                      {/* Title and Status */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium truncate">{server.displayName}</h4>
                          {(server as any).stars && (
                            <Badge variant="outline" className="text-xs flex-shrink-0">
                              ⭐ {((server as any).stars / 1000).toFixed(1)}k
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {connecting ? (
                            <Loader2 className="w-4 h-4 text-primary animate-spin flex-shrink-0" />
                          ) : connected ? (
                            <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                          ) : status === 'error' ? (
                            <XCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-gray-400 flex-shrink-0" />
                          )}
                          <span className={`text-xs px-2 py-1 rounded transition-all whitespace-nowrap ${
                            connecting
                              ? 'bg-primary/20 text-primary animate-pulse'
                              : connected 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : status === 'error'
                              ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                          }`}>
                            {connecting ? 'Connecting...' : 
                             connected ? 'Connected' : 
                             status === 'error' ? 'Error' : 'Not Connected'}
                          </span>
                        </div>
                      </div>
                      
                      {/* Setup Indicator */}
                      {(server.requiresSetup || server.requiresAuth) && !connected && (
                        <Settings className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                      )}
                    </div>
                    
                    {/* Description */}
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-3 flex-1">
                      {server.description}
                    </p>
                    
                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 mt-auto">
                      {connected && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setToolsViewerServer(server)}
                          disabled={connecting}
                          className="flex-1 min-w-[120px]"
                        >
                          <Wrench className="w-4 h-4 mr-2" />
                          View Tools
                        </Button>
                      )}
                      {connected ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDisconnectService(server)}
                          disabled={connecting}
                          className="flex-1 min-w-[120px]"
                        >
                          Disconnect
                        </Button>
                      ) : (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleConnectService(server)}
                          disabled={connecting}
                          className="flex-1 min-w-[120px] relative overflow-hidden group"
                        >
                          {connecting ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Connecting
                            </>
                          ) : (
                            <>
                              <Plug className="w-4 h-4 mr-2 group-hover:rotate-12 transition-transform" />
                              Connect
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                    
                    {/* Error Display */}
                    {serverErrors[server.id] && (
                      <div className="mt-3">
                        <MCPErrorDisplay
                          error={serverErrors[server.id]}
                          serverId={server.id}
                          onRetry={() => handleRetryConnection(server)}
                          onDismiss={() => {
                            setServerErrors(prev => {
                              const next = { ...prev }
                              delete next[server.id]
                              return next
                            })
                          }}
                        />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
        
        {/* Empty state */}
        {Object.keys(servers).length === 0 && (
          <div className="text-center py-12">
            <Cloud className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No MCP Servers Available</h3>
            <p className="text-muted-foreground">
              MCP servers will appear here when the catalog is loaded.
            </p>
          </div>
        )}
      </div>

      {/* Configuration Dialog */}
      {configDialogServer && (
        <MCPConfigDialog
          server={configDialogServer}
          isOpen={!!configDialogServer}
          onClose={() => setConfigDialogServer(null)}
          onConnect={(config) => handleConnectService(configDialogServer, config)}
        />
      )}

      {/* Add Custom Server Dialog */}
      <AddCustomMCPDialog
        isOpen={showAddCustomDialog}
        onClose={() => setShowAddCustomDialog(false)}
        onAdd={handleAddCustomServer}
      />

      {/* Tools Viewer */}
      {toolsViewerServer && (
        <MCPToolsViewer
          serverId={toolsViewerServer.id}
          serverName={toolsViewerServer.displayName}
          isOpen={!!toolsViewerServer}
          onClose={() => setToolsViewerServer(null)}
        />
      )}
    </>
  )
}
