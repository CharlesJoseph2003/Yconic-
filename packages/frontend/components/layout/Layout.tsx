'use client'

import React from 'react'
import { AppSidebar } from './Sidebar'
import { Header } from './Header'
import { useApp } from '@/contexts/AppContext'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'

export function Layout({ children }: { children: React.ReactNode }) {
  const { isLoading, error } = useApp()

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-background text-foreground">
        <AppSidebar />
        
        <SidebarInset className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <Header />
          
          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            {error && (
              <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg text-destructive animate-in fade-in slide-in-from-top-2">
                <p className="font-medium">Error</p>
                <p className="text-sm">{error}</p>
              </div>
            )}
            
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              children
            )}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  )
}
