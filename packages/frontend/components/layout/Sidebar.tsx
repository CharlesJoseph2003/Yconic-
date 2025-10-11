'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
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
        <div className="flex items-center space-x-3 px-2 py-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Bot className="w-5 h-5 text-primary-foreground" />
          </div>
          <div className="group-data-[collapsible=icon]:hidden">
            <h1 className="font-semibold text-sidebar-foreground">Julie</h1>
            <p className="text-xs text-sidebar-foreground/60">Your personal agent</p>
          </div>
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
        <Link href="/chat" className="group-data-[collapsible=icon]:hidden">
          <Button className="w-full" size="lg">
            <Zap className="w-4 h-4 mr-2" />
            New Task
          </Button>
        </Link>
      </SidebarFooter>
      
      <SidebarRail />
    </Sidebar>
  )
}
