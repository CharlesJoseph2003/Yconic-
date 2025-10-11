'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { Logo } from '@/components/ui/logo'

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    // Automatically redirect to chat page
    router.push('/chat')
  }, [router])

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-gradient-to-br from-background to-muted/20">
      <div className="text-center space-y-6">
        <div className="flex justify-center mb-6">
          <Logo size={80} variant="icon-only" />
        </div>
        <h1 className="text-4xl font-bold mb-2">Welcome to Julie</h1>
        <div className="flex items-center justify-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin" />
          <p className="text-muted-foreground">Loading your assistant...</p>
        </div>
      </div>
    </div>
  )
}
