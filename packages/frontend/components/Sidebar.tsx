'use client'

import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { 
  MessageSquare, 
  Settings, 
  Zap, 
  History, 
  Bot,
  Plug,
  Key
} from 'lucide-react'
import { useApp } from '@/contexts/AppContext'

const navigationItems = [
  { id: 'chat', path: '/chat', label: 'Chat', icon: MessageSquare },
  { id: 'tasks', path: '/tasks', label: 'Tasks', icon: History },
  { id: 'connectors', path: '/connectors', label: 'Connectors', icon: Plug },
  { id: 'api-keys', path: '/api-keys', label: 'API Keys', icon: Key },
  { id: 'settings', path: '/settings', label: 'Settings', icon: Settings },
]

export function Sidebar({ currentPath }: { currentPath: string }) {
  const { tasks, connectors } = useApp()
  const router = useRouter()

  const handleNewTask = () => {
    router.push('/chat')
  }

  return (
    <aside className="w-70 bg-sidebar border-r border-sidebar-border flex flex-col animate-in slide-in-from-left">
      {/* Logo/Brand */}
      <div className="p-6 border-b border-sidebar-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Bot className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-semibold text-sidebar-foreground">AI Assistant</h1>
            <p className="text-xs text-sidebar-foreground/60">Your personal agent</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navigationItems.map((item) => {
          const Icon = item.icon
          const isActive = currentPath === item.path
          
          // Get badge count for certain items
          let badgeCount = 0
          if (item.id === 'tasks') {
            badgeCount = tasks.filter(task => task.status === 'pending').length
          } else if (item.id === 'connectors') {
            badgeCount = connectors.filter(connector => connector.enabled).length
          }

          return (
            <Link
              key={item.id}
              href={item.path}
              className={`
                flex items-center w-full h-12 px-4 rounded-lg transition-all
                hover:translate-x-1
                ${
                  isActive 
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground' 
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                }
              `}
            >
              <Icon className="w-5 h-5 mr-3" />
              <span className="flex-1 text-left">{item.label}</span>
              {badgeCount > 0 && (
                <span className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full min-w-[20px] text-center">
                  {badgeCount}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Quick Actions */}
      <div className="p-4 border-t border-sidebar-border">
        <button 
          onClick={handleNewTask}
          className="w-full h-12 px-4 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center"
        >
          <Zap className="w-4 h-4 mr-2" />
          New Task
        </button>
      </div>
    </aside>
  )
}
