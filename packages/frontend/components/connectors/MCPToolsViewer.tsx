'use client'

import React, { useState, useEffect } from 'react'
import { 
  Wrench, ChevronDown, ChevronRight, Loader2, 
  Play, Copy, CheckCircle, AlertCircle, X 
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'

interface Tool {
  name: string
  description?: string
  inputSchema?: {
    type: string
    properties?: Record<string, any>
    required?: string[]
  }
}

interface MCPToolsViewerProps {
  serverId: string
  serverName: string
  isOpen: boolean
  onClose: () => void
}

export function MCPToolsViewer({ serverId, serverName, isOpen, onClose }: MCPToolsViewerProps) {
  const { toast } = useToast()
  const [tools, setTools] = useState<Tool[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedTool, setExpandedTool] = useState<string | null>(null)
  const [executingTool, setExecutingTool] = useState<string | null>(null)
  const [toolResults, setToolResults] = useState<Record<string, any>>({})
  const [toolInputs, setToolInputs] = useState<Record<string, Record<string, any>>>({})

  useEffect(() => {
    if (isOpen) {
      loadTools()
    }
  }, [isOpen, serverId])

  const loadTools = async () => {
    setLoading(true)
    try {
      if (typeof window !== 'undefined' && window.electronAPI?.mcp) {
        const result = await window.electronAPI.mcp.getTools(serverId)
        
        if (result.success) {
          setTools(result.tools || [])
        } else {
          toast({
            title: 'Failed to Load Tools',
            description: result.error || 'Could not load tools from server',
            variant: 'destructive',
          })
        }
      }
    } catch (error: any) {
      console.error('Failed to load tools:', error)
      toast({
        title: 'Error',
        description: 'Failed to load tools',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleExecuteTool = async (toolName: string) => {
    setExecutingTool(toolName)
    
    try {
      const args = toolInputs[toolName] || {}
      
      const result = await window.electronAPI.mcp.callTool(serverId, toolName, args)
      
      if (result.success) {
        setToolResults(prev => ({
          ...prev,
          [toolName]: {
            success: true,
            result: result.result,
            timestamp: new Date().toISOString()
          }
        }))
        
        toast({
          title: 'Tool Executed',
          description: `${toolName} executed successfully`,
        })
      } else {
        setToolResults(prev => ({
          ...prev,
          [toolName]: {
            success: false,
            error: result.error,
            timestamp: new Date().toISOString()
          }
        }))
        
        toast({
          title: 'Execution Failed',
          description: result.error || 'Tool execution failed',
          variant: 'destructive',
        })
      }
    } catch (error: any) {
      console.error('Tool execution failed:', error)
      setToolResults(prev => ({
        ...prev,
        [toolName]: {
          success: false,
          error: error.message,
          timestamp: new Date().toISOString()
        }
      }))
      
      toast({
        title: 'Error',
        description: 'Failed to execute tool',
        variant: 'destructive',
      })
    } finally {
      setExecutingTool(null)
    }
  }

  const handleInputChange = (toolName: string, paramName: string, value: any) => {
    setToolInputs(prev => ({
      ...prev,
      [toolName]: {
        ...(prev[toolName] || {}),
        [paramName]: value
      }
    }))
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({
      title: 'Copied!',
      description: 'Result copied to clipboard',
    })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-in fade-in">
      <div className="bg-card border rounded-lg shadow-lg w-full max-w-4xl mx-4 max-h-[90vh] overflow-hidden flex flex-col animate-in slide-in-from-bottom">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center space-x-3">
            <Wrench className="w-6 h-6 text-primary" />
            <div>
              <h2 className="text-xl font-semibold">MCP Tools</h2>
              <p className="text-sm text-muted-foreground mt-1">
                {serverName} • {tools.length} tool{tools.length !== 1 ? 's' : ''} available
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
                <p className="text-muted-foreground">Loading tools...</p>
              </div>
            </div>
          ) : tools.length === 0 ? (
            <div className="text-center py-12">
              <Wrench className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Tools Available</h3>
              <p className="text-muted-foreground">
                This server doesn't expose any tools yet.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {tools.map((tool) => {
                const isExpanded = expandedTool === tool.name
                const isExecuting = executingTool === tool.name
                const result = toolResults[tool.name]
                const hasRequiredParams = tool.inputSchema?.required && tool.inputSchema.required.length > 0

                return (
                  <div
                    key={tool.name}
                    className="border rounded-lg bg-card hover:shadow-md transition-all"
                  >
                    {/* Tool Header */}
                    <div
                      className="flex items-center justify-between p-4 cursor-pointer"
                      onClick={() => setExpandedTool(isExpanded ? null : tool.name)}
                    >
                      <div className="flex items-center space-x-3 flex-1 min-w-0">
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-medium truncate">{tool.name}</h3>
                            {hasRequiredParams && (
                              <Badge variant="secondary" className="text-xs">
                                Requires params
                              </Badge>
                            )}
                          </div>
                          {tool.description && (
                            <p className="text-sm text-muted-foreground mt-1 truncate">
                              {tool.description}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      {!isExpanded && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            setExpandedTool(tool.name)
                          }}
                          disabled={isExecuting}
                        >
                          <Play className="w-3 h-3 mr-2" />
                          Run
                        </Button>
                      )}
                    </div>

                    {/* Tool Details (Expanded) */}
                    {isExpanded && (
                      <div className="border-t p-4 space-y-4 bg-muted/30">
                        {/* Description */}
                        {tool.description && (
                          <div>
                            <h4 className="text-sm font-medium mb-2">Description</h4>
                            <p className="text-sm text-muted-foreground">
                              {tool.description}
                            </p>
                          </div>
                        )}

                        {/* Parameters */}
                        {tool.inputSchema?.properties && Object.keys(tool.inputSchema.properties).length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium mb-3">Parameters</h4>
                            <div className="space-y-3">
                              {Object.entries(tool.inputSchema.properties).map(([paramName, paramSchema]: [string, any]) => {
                                const isRequired = tool.inputSchema?.required?.includes(paramName)
                                
                                return (
                                  <div key={paramName} className="space-y-2">
                                    <label className="text-sm font-medium">
                                      {paramName}
                                      {isRequired && <span className="text-red-500 ml-1">*</span>}
                                      {paramSchema.type && (
                                        <span className="text-xs text-muted-foreground ml-2">
                                          ({paramSchema.type})
                                        </span>
                                      )}
                                    </label>
                                    
                                    {paramSchema.description && (
                                      <p className="text-xs text-muted-foreground">
                                        {paramSchema.description}
                                      </p>
                                    )}
                                    
                                    {paramSchema.type === 'boolean' ? (
                                      <select
                                        className="w-full px-3 py-2 border rounded-md bg-background text-sm"
                                        value={toolInputs[tool.name]?.[paramName] || 'false'}
                                        onChange={(e) => handleInputChange(tool.name, paramName, e.target.value === 'true')}
                                      >
                                        <option value="false">false</option>
                                        <option value="true">true</option>
                                      </select>
                                    ) : paramSchema.enum ? (
                                      <select
                                        className="w-full px-3 py-2 border rounded-md bg-background text-sm"
                                        value={toolInputs[tool.name]?.[paramName] || ''}
                                        onChange={(e) => handleInputChange(tool.name, paramName, e.target.value)}
                                      >
                                        <option value="">Select...</option>
                                        {paramSchema.enum.map((option: string) => (
                                          <option key={option} value={option}>{option}</option>
                                        ))}
                                      </select>
                                    ) : (
                                      <input
                                        type={paramSchema.type === 'number' ? 'number' : 'text'}
                                        className="w-full px-3 py-2 border rounded-md bg-background text-sm"
                                        placeholder={paramSchema.default || `Enter ${paramName}...`}
                                        value={toolInputs[tool.name]?.[paramName] || ''}
                                        onChange={(e) => handleInputChange(tool.name, paramName, e.target.value)}
                                      />
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )}

                        {/* Execute Button */}
                        <div className="flex items-center justify-end space-x-3 pt-2">
                          <Button
                            variant="default"
                            onClick={() => handleExecuteTool(tool.name)}
                            disabled={isExecuting}
                          >
                            {isExecuting ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Executing...
                              </>
                            ) : (
                              <>
                                <Play className="w-4 h-4 mr-2" />
                                Execute Tool
                              </>
                            )}
                          </Button>
                        </div>

                        {/* Result */}
                        {result && (
                          <div className={`rounded-lg p-4 ${
                            result.success
                              ? 'bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800'
                              : 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
                          }`}>
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center space-x-2">
                                {result.success ? (
                                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                                ) : (
                                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                                )}
                                <h4 className={`text-sm font-medium ${
                                  result.success
                                    ? 'text-green-900 dark:text-green-100'
                                    : 'text-red-900 dark:text-red-100'
                                }`}>
                                  {result.success ? 'Success' : 'Error'}
                                </h4>
                              </div>
                              
                              {result.success && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => copyToClipboard(JSON.stringify(result.result, null, 2))}
                                  className="h-6"
                                >
                                  <Copy className="w-3 h-3" />
                                </Button>
                              )}
                            </div>
                            
                            <pre className={`text-xs overflow-x-auto p-3 rounded bg-black/10 dark:bg-white/10 ${
                              result.success
                                ? 'text-green-900 dark:text-green-100'
                                : 'text-red-900 dark:text-red-100'
                            }`}>
                              {result.success 
                                ? JSON.stringify(result.result, null, 2)
                                : result.error
                              }
                            </pre>
                            
                            <p className="text-xs text-muted-foreground mt-2">
                              {new Date(result.timestamp).toLocaleString()}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t bg-muted/50">
          <p className="text-sm text-muted-foreground">
            Click on a tool to see details and execute it
          </p>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}
