'use client'

import React, { useState } from 'react'
import { 
  Sun, 
  Moon, 
  Monitor, 
  User, 
  Bell,
  Search,
  Minimize2,
  Maximize2,
  X,
  ChevronDown
} from 'lucide-react'
import { useApp } from '@/contexts/AppContext'

export function Header() {
  const { theme, setTheme, user } = useApp()
  const [searchQuery, setSearchQuery] = useState('')
  const [showThemeMenu, setShowThemeMenu] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)

  const themeOptions = [
    { value: 'light' as const, label: 'Light', icon: Sun },
    { value: 'dark' as const, label: 'Dark', icon: Moon },
    { value: 'system' as const, label: 'System', icon: Monitor },
  ]

  const currentThemeIcon = themeOptions.find(option => option.value === theme)?.icon || Monitor
  const ThemeIcon = currentThemeIcon

  const [isElectronApp, setIsElectronApp] = useState(false)

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsElectronApp(window.electronAPI !== undefined)
    }
  }, [])

  return (
    <header className="h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center justify-between h-full px-6">
        {/* Search */}
        <div className="flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search tasks, connectors, or ask a question..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-muted/50 border-0 rounded-lg focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center space-x-2">
          {/* Notifications */}
          <button className="relative p-2 hover:bg-accent rounded-lg transition-colors">
            <Bell className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-primary rounded-full text-[10px] text-primary-foreground flex items-center justify-center">
              2
            </span>
          </button>

          {/* Theme Toggle */}
          <div className="relative">
            <button 
              onClick={() => setShowThemeMenu(!showThemeMenu)}
              className="p-2 hover:bg-accent rounded-lg transition-colors"
            >
              <ThemeIcon className="w-4 h-4" />
            </button>
            {showThemeMenu && (
              <div className="absolute right-0 mt-2 w-40 bg-popover border border-border rounded-lg shadow-lg z-50">
                {themeOptions.map((option) => {
                  const Icon = option.icon
                  return (
                    <button
                      key={option.value}
                      onClick={() => {
                        setTheme(option.value)
                        setShowThemeMenu(false)
                      }}
                      className={`w-full flex items-center px-3 py-2 hover:bg-accent transition-colors first:rounded-t-lg last:rounded-b-lg ${
                        theme === option.value ? 'bg-accent' : ''
                      }`}
                    >
                      <Icon className="w-4 h-4 mr-2" />
                      <span className="text-sm">{option.label}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* User Menu */}
          <div className="relative">
            <button 
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="p-2 hover:bg-accent rounded-full transition-colors"
            >
              {user?.avatar ? (
                <img 
                  src={user.avatar} 
                  alt={user.name} 
                  className="w-8 h-8 rounded-full"
                />
              ) : (
                <User className="w-4 h-4" />
              )}
            </button>
            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-popover border border-border rounded-lg shadow-lg z-50">
                <div className="px-3 py-2 border-b border-border">
                  <p className="text-sm font-medium">{user?.name || 'Guest User'}</p>
                  <p className="text-xs text-muted-foreground">{user?.email || 'No email set'}</p>
                </div>
                <button className="w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors">
                  Profile Settings
                </button>
                <button className="w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors">
                  Preferences
                </button>
                <div className="border-t border-border">
                  <button className="w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors rounded-b-lg">
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Window Controls (Electron only) */}
          {isElectronApp && (
            <div className="flex items-center space-x-1 ml-2">
              <button className="w-8 h-8 hover:bg-accent rounded transition-colors flex items-center justify-center">
                <Minimize2 className="w-3 h-3" />
              </button>
              <button className="w-8 h-8 hover:bg-accent rounded transition-colors flex items-center justify-center">
                <Maximize2 className="w-3 h-3" />
              </button>
              <button className="w-8 h-8 hover:bg-destructive hover:text-destructive-foreground rounded transition-colors flex items-center justify-center">
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
