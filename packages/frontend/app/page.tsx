'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useApp } from '@/contexts/AppContext'
import { apiClient } from '@/lib/api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Bot, Loader2 } from 'lucide-react'

export default function HomePage() {
  const router = useRouter()
  const { userEmail, setUserEmail, setError, setLoading, isLoading } = useApp()
  const [email, setEmail] = useState('')
  const [localLoading, setLocalLoading] = useState(false)

  useEffect(() => {
    // If user already has email stored, redirect to chat
    if (userEmail) {
      router.push('/chat')
    }
  }, [userEmail, router])

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address')
      return
    }

    setLocalLoading(true)
    setError(null)

    try {
      const response = await apiClient.signup({ email: email.trim() })
      setUserEmail(email.trim())

      // Redirect to connectors to connect services first
      router.push('/connectors')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to sign up')
    } finally {
      setLocalLoading(false)
    }
  }

  // Show loading if already logged in
  if (userEmail) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-gradient-to-br from-background to-muted/20">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-primary rounded-full">
              <Bot className="w-12 h-12 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-4xl font-bold mb-2">Welcome to Yconic</h1>
          <p className="text-muted-foreground">
            Your AI-powered workspace assistant with Google integrations
          </p>
        </div>

        <form onSubmit={handleSignup} className="space-y-4 p-8 bg-card rounded-lg border shadow-lg">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email Address
            </label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={localLoading}
              required
            />
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={localLoading || !email.trim()}
          >
            {localLoading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Getting Started...
              </>
            ) : (
              'Get Started'
            )}
          </Button>

          <p className="text-xs text-muted-foreground text-center">
            By continuing, you agree to connect your Google services and use our AI assistant
          </p>
        </form>

        <div className="text-center text-sm text-muted-foreground">
          <p>Connect to Gmail, Calendar, Drive, Docs, Sheets & more</p>
        </div>
      </div>
    </div>
  )
}
