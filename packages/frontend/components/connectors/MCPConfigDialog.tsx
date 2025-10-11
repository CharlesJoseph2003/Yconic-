'use client'

import React, { useState } from 'react'
import { X, Loader2, AlertCircle, FolderOpen, Key, Settings } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'

interface MCPConfigDialogProps {
  server: {
    id: string
    name: string
    displayName: string
    description: string
    requiresSetup?: boolean
    requiresAuth?: boolean
    authType?: string
    setupInstructions?: string
    setupFields?: Array<{
      name: string
      label: string
      type: 'text' | 'password' | 'path' | 'select'
      required: boolean
      placeholder?: string
      description?: string
      options?: string[]
    }>
  }
  isOpen: boolean
  onClose: () => void
  onConnect: (config: Record<string, any>) => Promise<void>
}

export function MCPConfigDialog({ server, isOpen, onClose, onConnect }: MCPConfigDialogProps) {
  const [config, setConfig] = useState<Record<string, any>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [isConnecting, setIsConnecting] = useState(false)

  if (!isOpen) return null

  const handleFieldChange = (fieldName: string, value: any) => {
    setConfig(prev => ({
      ...prev,
      [fieldName]: value
    }))
    // Clear error for this field
    if (errors[fieldName]) {
      setErrors(prev => {
        const next = { ...prev }
        delete next[fieldName]
        return next
      })
    }
  }

  const validateConfig = (): boolean => {
    const newErrors: Record<string, string> = {}
    
    server.setupFields?.forEach(field => {
      if (field.required && !config[field.name]) {
        newErrors[field.name] = `${field.label} is required`
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleConnect = async () => {
    if (!validateConfig()) {
      return
    }

    setIsConnecting(true)
    try {
      await onConnect(config)
      onClose()
    } catch (error) {
      console.error('Connection failed:', error)
    } finally {
      setIsConnecting(false)
    }
  }

  const handleSelectPath = async (fieldName: string) => {
    if (typeof window !== 'undefined' && window.electronAPI?.dialog) {
      const result = await window.electronAPI.dialog.showOpenDialog({
        properties: ['openDirectory']
      })
      
      if (!result.canceled && result.filePaths.length > 0) {
        handleFieldChange(fieldName, result.filePaths[0])
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 animate-in fade-in">
      <div className="bg-card border rounded-lg shadow-lg w-full max-w-md mx-4 animate-in slide-in-from-bottom">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold">{server.displayName} Setup</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Configure connection settings
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={isConnecting}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Setup Instructions */}
          {server.setupInstructions && (
            <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                <div className="text-sm text-blue-900 dark:text-blue-100">
                  {server.setupInstructions}
                </div>
              </div>
            </div>
          )}

          {/* Auth Type Badge */}
          {server.authType && (
            <div className="flex items-center space-x-2">
              <Key className="w-4 h-4 text-muted-foreground" />
              <Badge variant="secondary">{server.authType}</Badge>
            </div>
          )}

          {/* Setup Fields */}
          {server.setupFields?.map(field => (
            <div key={field.name} className="space-y-2">
              <Label htmlFor={field.name}>
                {field.label}
                {field.required && <span className="text-red-500 ml-1">*</span>}
              </Label>
              
              {field.type === 'path' ? (
                <div className="flex space-x-2">
                  <Input
                    id={field.name}
                    type="text"
                    value={config[field.name] || ''}
                    onChange={(e) => handleFieldChange(field.name, e.target.value)}
                    placeholder={field.placeholder}
                    className={errors[field.name] ? 'border-red-500' : ''}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSelectPath(field.name)}
                  >
                    <FolderOpen className="w-4 h-4" />
                  </Button>
                </div>
              ) : field.type === 'select' ? (
                <select
                  id={field.name}
                  value={config[field.name] || ''}
                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                  className={`w-full px-3 py-2 border rounded-md bg-background ${
                    errors[field.name] ? 'border-red-500' : 'border-input'
                  }`}
                >
                  <option value="">Select...</option>
                  {field.options?.map(option => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              ) : (
                <Input
                  id={field.name}
                  type={field.type}
                  value={config[field.name] || ''}
                  onChange={(e) => handleFieldChange(field.name, e.target.value)}
                  placeholder={field.placeholder}
                  className={errors[field.name] ? 'border-red-500' : ''}
                />
              )}
              
              {field.description && (
                <p className="text-xs text-muted-foreground">{field.description}</p>
              )}
              
              {errors[field.name] && (
                <p className="text-xs text-red-500">{errors[field.name]}</p>
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t bg-muted/50">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isConnecting}
          >
            Cancel
          </Button>
          <Button
            variant="default"
            onClick={handleConnect}
            disabled={isConnecting}
          >
            {isConnecting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <Settings className="w-4 h-4 mr-2" />
                Connect
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
