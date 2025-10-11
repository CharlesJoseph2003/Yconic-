'use client'

import React, { useState } from 'react'
import { X, Loader2, Plus, AlertCircle, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'

interface AddCustomMCPDialogProps {
  isOpen: boolean
  onClose: () => void
  onAdd: (serverConfig: CustomServerConfig) => Promise<void>
}

interface CustomServerConfig {
  id: string
  name: string
  displayName: string
  description: string
  command: string
  args: string[]
  env: Record<string, string>
  category: string
}

export function AddCustomMCPDialog({ isOpen, onClose, onAdd }: AddCustomMCPDialogProps) {
  const { toast } = useToast()
  const [config, setConfig] = useState<Partial<CustomServerConfig>>({
    category: 'Custom'
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isValidating, setIsValidating] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [validationResult, setValidationResult] = useState<{
    success: boolean
    message: string
  } | null>(null)

  if (!isOpen) return null

  const handleFieldChange = (field: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [field]: value
    }))
    
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
    
    // Clear validation result when config changes
    setValidationResult(null)
  }

  const validateConfig = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    if (!config.name?.trim()) {
      newErrors.name = 'Server name is required'
    }
    
    if (!config.displayName?.trim()) {
      newErrors.displayName = 'Display name is required'
    }
    
    if (!config.command?.trim()) {
      newErrors.command = 'Command is required'
    }
    
    if (!config.description?.trim()) {
      newErrors.description = 'Description is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleTestConnection = async () => {
    if (!validateConfig()) {
      return
    }

    setIsValidating(true)
    setValidationResult(null)

    try {
      // Generate ID from name
      const serverId = config.name!.toLowerCase().replace(/[^a-z0-9]/g, '-')
      
      // Parse args (comma or space separated)
      const args = config.args || []
      
      // Build server config
      const serverConfig = {
        id: serverId,
        name: config.name!,
        displayName: config.displayName!,
        description: config.description!,
        command: config.command!,
        args: args,
        env: config.env || {},
        category: config.category || 'Custom'
      }

      // Test connection via IPC
      if (typeof window !== 'undefined' && window.electronAPI?.mcp) {
        const result = await window.electronAPI.mcp.connect(serverId, {
          command: serverConfig.command,
          args: serverConfig.args,
          env: serverConfig.env
        })

        if (result.success) {
          // Disconnect immediately after test
          await window.electronAPI.mcp.disconnect(serverId)
          
          setValidationResult({
            success: true,
            message: 'Connection test successful!'
          })
        } else {
          setValidationResult({
            success: false,
            message: result.error || 'Connection test failed'
          })
        }
      }
    } catch (error: any) {
      console.error('Validation failed:', error)
      setValidationResult({
        success: false,
        message: error.message || 'Failed to validate connection'
      })
    } finally {
      setIsValidating(false)
    }
  }

  const handleAdd = async () => {
    if (!validateConfig()) {
      return
    }

    setIsAdding(true)

    try {
      // Generate ID from name
      const serverId = config.name!.toLowerCase().replace(/[^a-z0-9]/g, '-')
      
      // Parse args
      const args = config.args || []
      
      // Build server config
      const serverConfig: CustomServerConfig = {
        id: serverId,
        name: config.name!,
        displayName: config.displayName!,
        description: config.description!,
        command: config.command!,
        args: args,
        env: config.env || {},
        category: config.category || 'Custom'
      }

      await onAdd(serverConfig)
      
      toast({
        title: 'Server Added!',
        description: `${serverConfig.displayName} has been added to your servers`,
      })
      
      // Reset form
      setConfig({ category: 'Custom' })
      setErrors({})
      setValidationResult(null)
      
      onClose()
    } catch (error: any) {
      console.error('Failed to add server:', error)
      toast({
        title: 'Failed to Add Server',
        description: error.message || 'Could not add custom server',
        variant: 'destructive',
      })
    } finally {
      setIsAdding(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-in fade-in">
      <div className="bg-card border rounded-lg shadow-lg w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-card z-10">
          <div>
            <h2 className="text-xl font-semibold">Add Custom MCP Server</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Configure a custom MCP server connection
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={isAdding || isValidating}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Info Box */}
          <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-blue-900 dark:text-blue-100">
                <p className="font-medium mb-1">Custom MCP Server</p>
                <p>Add your own MCP server by providing the command to run it. You can use npx, node, or any executable that implements the MCP protocol.</p>
              </div>
            </div>
          </div>

          {/* Server Name */}
          <div className="space-y-2">
            <Label htmlFor="name">
              Server Name (ID) <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              type="text"
              value={config.name || ''}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              placeholder="my-custom-server"
              className={errors.name ? 'border-red-500' : ''}
            />
            <p className="text-xs text-muted-foreground">
              Lowercase, alphanumeric with hyphens (used as unique identifier)
            </p>
            {errors.name && (
              <p className="text-xs text-red-500">{errors.name}</p>
            )}
          </div>

          {/* Display Name */}
          <div className="space-y-2">
            <Label htmlFor="displayName">
              Display Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="displayName"
              type="text"
              value={config.displayName || ''}
              onChange={(e) => handleFieldChange('displayName', e.target.value)}
              placeholder="My Custom Server"
              className={errors.displayName ? 'border-red-500' : ''}
            />
            <p className="text-xs text-muted-foreground">
              Human-readable name shown in the UI
            </p>
            {errors.displayName && (
              <p className="text-xs text-red-500">{errors.displayName}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">
              Description <span className="text-red-500">*</span>
            </Label>
            <Input
              id="description"
              type="text"
              value={config.description || ''}
              onChange={(e) => handleFieldChange('description', e.target.value)}
              placeholder="What does this server do?"
              className={errors.description ? 'border-red-500' : ''}
            />
            {errors.description && (
              <p className="text-xs text-red-500">{errors.description}</p>
            )}
          </div>

          {/* Command */}
          <div className="space-y-2">
            <Label htmlFor="command">
              Command <span className="text-red-500">*</span>
            </Label>
            <Input
              id="command"
              type="text"
              value={config.command || ''}
              onChange={(e) => handleFieldChange('command', e.target.value)}
              placeholder="npx"
              className={errors.command ? 'border-red-500' : ''}
            />
            <p className="text-xs text-muted-foreground">
              Command to execute (e.g., npx, node, python)
            </p>
            {errors.command && (
              <p className="text-xs text-red-500">{errors.command}</p>
            )}
          </div>

          {/* Arguments */}
          <div className="space-y-2">
            <Label htmlFor="args">Arguments</Label>
            <Input
              id="args"
              type="text"
              value={Array.isArray(config.args) ? config.args.join(' ') : ''}
              onChange={(e) => handleFieldChange('args', e.target.value.split(' ').filter(Boolean))}
              placeholder="-y @my-org/my-mcp-server"
            />
            <p className="text-xs text-muted-foreground">
              Space-separated arguments for the command
            </p>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <select
              id="category"
              value={config.category || 'Custom'}
              onChange={(e) => handleFieldChange('category', e.target.value)}
              className="w-full px-3 py-2 border rounded-md bg-background border-input"
            >
              <option value="Custom">Custom</option>
              <option value="Productivity">Productivity</option>
              <option value="Development">Development</option>
              <option value="Communication">Communication</option>
              <option value="Database">Database</option>
              <option value="Search">Search</option>
              <option value="Automation">Automation</option>
              <option value="AI">AI</option>
            </select>
          </div>

          {/* Validation Result */}
          {validationResult && (
            <div className={`rounded-lg p-4 ${
              validationResult.success 
                ? 'bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800'
                : 'bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800'
            }`}>
              <div className="flex items-start space-x-2">
                {validationResult.success ? (
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" />
                )}
                <p className={`text-sm ${
                  validationResult.success
                    ? 'text-green-900 dark:text-green-100'
                    : 'text-red-900 dark:text-red-100'
                }`}>
                  {validationResult.message}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t bg-muted/50">
          <Button
            variant="outline"
            onClick={handleTestConnection}
            disabled={isValidating || isAdding}
          >
            {isValidating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Testing...
              </>
            ) : (
              'Test Connection'
            )}
          </Button>
          
          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isAdding || isValidating}
            >
              Cancel
            </Button>
            <Button
              variant="default"
              onClick={handleAdd}
              disabled={isAdding || isValidating || !validationResult?.success}
            >
              {isAdding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Server
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
