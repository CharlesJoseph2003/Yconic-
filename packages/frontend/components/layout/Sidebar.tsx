'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  MessageSquare, 
  Settings, 
  Zap, 
  History, 
  Plug,
  Key
} from 'lucide-react'
import { LogoIcon } from '@/components/ui/logo'
import { useApp } from '@/contexts/AppContext'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/theme/theme-toggle'

const navigationItems = [
  { id: 'chat', path: '/chat', label: 'Chat', icon: MessageSquare },
  { id: 'tasks', path: '/tasks', label: 'Tasks', icon: History },
  { id: 'connectors', path: '/connectors', label: 'Connectors', icon: Plug },
  { id: 'api-keys', path: '/api-keys', label: 'API Keys', icon: Key },
  { id: 'settings', path: '/settings', label: 'Settings', icon: Settings },
]

export function AppSidebar() {
  const { tasks, connectors } = useApp()
  const pathname = usePathname()

  const getBadgeCount = (itemId: string) => {
    if (itemId === 'tasks') {
      return tasks.filter(task => task.status === 'pending').length
    } else if (itemId === 'connectors') {
      return connectors.filter(connector => connector.enabled).length
    }
    return 0
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center space-x-3 px-4 py-4 border-b border-border">
          <Link href="/chat" className="flex items-center space-x-3 hover:opacity-80 transition-opacity">
            <LogoIcon size={36} />
            <div className="group-data-[collapsible=icon]:hidden">
              <h1 className="font-bold text-lg">Julie</h1>
              <p className="text-xs text-muted-foreground">AI Assistant</p>
            </div>
          </Link>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigationItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.path
                const badgeCount = getBadgeCount(item.id)

                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                      <Link href={item.path}>
                        <Icon className="w-5 h-5" />
                        <span>{item.label}</span>
                        {badgeCount > 0 && (
                          <Badge className="ml-auto">{badgeCount}</Badge>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <div className="space-y-2 p-2">
          <Link href="/chat" className="group-data-[collapsible=icon]:hidden block">
            <Button className="w-full" size="lg">
              <Zap className="w-4 h-4 mr-2" />
              New Task
            </Button>
          </Link>
          <div className="flex items-center justify-center group-data-[collapsible=icon]:justify-center">
            <ThemeToggle />
          </div>
        </div>
      </SidebarFooter>
      
      <SidebarRail />
    </Sidebar>
  )
}
