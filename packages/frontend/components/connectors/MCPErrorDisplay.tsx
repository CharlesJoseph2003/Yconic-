'use client'

import React from 'react'
import { AlertCircle, RefreshCw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface MCPErrorDisplayProps {
  error: {
    message: string
    errorType: string
    suggestions?: string[]
    isRetryable?: boolean
  }
  serverId: string
  onRetry?: () => void
  onDismiss?: () => void
}

export function MCPErrorDisplay({ error, serverId, onRetry, onDismiss }: MCPErrorDisplayProps) {
  if (!error) return null

  return (
    <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-4 animate-in slide-in-from-top">
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3 flex-1">
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-2">
              <h4 className="font-medium text-red-900 dark:text-red-100">
                Connection Error
              </h4>
              <Badge variant="destructive" className="text-xs">
                {error.errorType}
              </Badge>
            </div>
            
            <p className="text-sm text-red-800 dark:text-red-200 mb-3">
              {error.message}
            </p>

            {error.suggestions && error.suggestions.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-red-900 dark:text-red-100">
                  Suggestions:
                </p>
                <ul className="text-xs text-red-800 dark:text-red-200 space-y-1 list-disc list-inside">
                  {error.suggestions.slice(0, 3).map((suggestion, index) => (
                    <li key={index}>{suggestion}</li>
                  ))}
                </ul>
              </div>
            )}

            {error.isRetryable && onRetry && (
              <div className="mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onRetry}
                  className="text-red-700 dark:text-red-300 border-red-300 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900"
                >
                  <RefreshCw className="w-3 h-3 mr-2" />
                  Retry Connection
                </Button>
              </div>
            )}
          </div>
        </div>

        {onDismiss && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onDismiss}
            className="text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900 flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
