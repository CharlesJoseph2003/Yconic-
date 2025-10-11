'use client'

import React, { useState } from 'react'
import { Trash2, AlertTriangle, Loader2 } from 'lucide-react'

export function DataCleanup() {
  const [isDeleting, setIsDeleting] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const handleClearAllData = async () => {
    setIsDeleting(true)

    try {
      if (typeof window !== 'undefined' && window.electronAPI?.apiKeys) {
        // Get all providers
        const result = await window.electronAPI.apiKeys.list()
        
        if (result.success && result.providers) {
          // Delete each key
          for (const provider of result.providers) {
            await window.electronAPI.apiKeys.delete(provider.provider)
          }
        }

        // Clear localStorage
        localStorage.removeItem('hasSeenApiKeyOnboarding')

        alert('All API keys and data have been cleared.')
        setShowConfirm(false)
      }
    } catch (error) {
      console.error('Failed to clear data:', error)
      alert('Failed to clear data. Please try again.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="p-4 bg-card border border-border rounded-lg">
        <div className="flex items-start space-x-3">
          <Trash2 className="w-5 h-5 text-destructive mt-0.5" />
          <div className="flex-1">
            <h3 className="font-medium">Clear All API Keys</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Remove all stored API keys from secure storage. This action cannot be undone.
            </p>
            <button
              onClick={() => setShowConfirm(true)}
              className="mt-3 px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition-colors text-sm"
            >
              Clear All Data
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background border border-border rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-start space-x-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-destructive flex-shrink-0" />
              <div>
                <h3 className="text-lg font-semibold">Clear All API Keys?</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  This will permanently delete all stored API keys from secure storage. 
                  You will need to re-add your keys to use AI features.
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={isDeleting}
                className="px-4 py-2 hover:bg-accent rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleClearAllData}
                disabled={isDeleting}
                className="px-4 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition-colors flex items-center space-x-2"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Clearing...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Clear All</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
