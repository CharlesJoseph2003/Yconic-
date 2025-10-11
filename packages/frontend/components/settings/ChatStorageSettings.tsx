'use client'

import React, { useState, useEffect } from 'react'
import { Database, Download, Trash2, HardDrive } from 'lucide-react'
import { chatService } from '@/lib/chatService'
import type { StorageStats } from '@/types/chat'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useToast } from '@/hooks/use-toast'

export function ChatStorageSettings() {
  const [stats, setStats] = useState<StorageStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadStats()
  }, [])

  const loadStats = async () => {
    if (!chatService.isAvailable()) return

    try {
      setLoading(true)
      const storageStats = await chatService.getStorageStats()
      setStats(storageStats)
    } catch (error) {
      console.error('Failed to load storage stats:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCompact = async () => {
    try {
      await chatService.compactDatabase()
      await loadStats()
      toast({
        title: 'Database Compacted',
        description: 'Your chat database has been optimized.',
      })
    } catch (error: any) {
      toast({
        title: 'Compaction Failed',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  const handleExportAll = async () => {
    try {
      const blob = await chatService.exportAllData('json')
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `chat-export-${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)
      
      toast({
        title: 'Export Complete',
        description: 'All conversations have been exported.',
      })
    } catch (error: any) {
      toast({
        title: 'Export Failed',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  const handleDeleteAll = async () => {
    try {
      await chatService.deleteAllData()
      setDeleteDialogOpen(false)
      await loadStats()
      
      toast({
        title: 'All Data Deleted',
        description: 'All chat data has been permanently deleted.',
      })
    } catch (error: any) {
      toast({
        title: 'Deletion Failed',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  if (!chatService.isAvailable()) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Chat Storage</CardTitle>
        <CardDescription>
          Manage your local chat database and storage
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Storage Statistics */}
        <div className="space-y-3">
          <Label className="text-base">Storage Statistics</Label>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : stats ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border bg-muted/50 p-3">
                <div className="text-2xl font-bold">{stats.conversationCount}</div>
                <div className="text-xs text-muted-foreground">Conversations</div>
              </div>
              <div className="rounded-lg border bg-muted/50 p-3">
                <div className="text-2xl font-bold">{stats.messageCount}</div>
                <div className="text-xs text-muted-foreground">Messages</div>
              </div>
              <div className="rounded-lg border bg-muted/50 p-3">
                <div className="text-2xl font-bold">{formatBytes(stats.databaseSize)}</div>
                <div className="text-xs text-muted-foreground">Database Size</div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No data available</p>
          )}
        </div>

        <Separator />

        {/* Database Maintenance */}
        <div className="space-y-3">
          <Label className="text-base">Database Maintenance</Label>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5 flex-1">
              <Label>Compact Database</Label>
              <p className="text-sm text-muted-foreground">
                Optimize database to reduce file size
              </p>
            </div>
            <Button variant="outline" onClick={handleCompact}>
              <HardDrive className="w-4 h-4 mr-2" />
              Compact
            </Button>
          </div>
        </div>

        <Separator />

        {/* Export Data */}
        <div className="space-y-3">
          <Label className="text-base">Export Data</Label>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5 flex-1">
              <Label>Export All Conversations</Label>
              <p className="text-sm text-muted-foreground">
                Download all conversations as JSON
              </p>
            </div>
            <Button variant="outline" onClick={handleExportAll}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        <Separator />

        {/* Delete All Data */}
        <div className="space-y-3">
          <Label className="text-base">Danger Zone</Label>
          <div className="flex items-center justify-between">
            <div className="space-y-0.5 flex-1">
              <Label className="text-destructive">Delete All Chat Data</Label>
              <p className="text-sm text-muted-foreground">
                Permanently delete all conversations and messages
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete All
            </Button>
          </div>
        </div>
      </CardContent>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete All Chat Data?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all conversations, messages, and encryption keys.
              This action cannot be undone and you will lose all your chat history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAll}
              className="bg-destructive text-destructive-foreground"
            >
              Delete Everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
