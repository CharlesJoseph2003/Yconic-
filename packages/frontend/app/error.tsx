'use client'

import { useEffect } from 'react'
import { AlertTriangle } from 'lucide-react'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Application error:', error)
  }, [error])

  return (
    <div className="flex items-center justify-center h-screen bg-background">
      <div className="max-w-md p-8 bg-card border border-border rounded-lg text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-destructive/10 rounded-full flex items-center justify-center">
          <AlertTriangle className="w-8 h-8 text-destructive" />
        </div>
        
        <h2 className="text-2xl font-semibold mb-2">Something went wrong!</h2>
        
        <p className="text-muted-foreground mb-6">
          An unexpected error occurred. Please try again or restart the application.
        </p>
        
        {error.message && (
          <div className="mb-6 p-3 bg-muted rounded text-left">
            <p className="text-sm font-mono text-destructive">{error.message}</p>
          </div>
        )}
        
        <div className="flex gap-3 justify-center">
          <button
            onClick={reset}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
          >
            Try again
          </button>
          
          <button
            onClick={() => window.location.href = '/'}
            className="px-4 py-2 bg-muted hover:bg-muted/80 rounded-lg transition-colors"
          >
            Go to home
          </button>
        </div>
      </div>
    </div>
  )
}
