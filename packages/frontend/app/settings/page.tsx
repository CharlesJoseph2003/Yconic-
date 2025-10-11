'use client'

import { Layout } from '@/components/layout'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { useTheme } from 'next-themes'
import { Moon, Sun, Monitor, Palette, Bell, Shield, Info } from 'lucide-react'
import { DataCleanup } from '@/components/api-keys'
import { useToast } from '@/hooks/use-toast'
import { useState, useEffect } from 'react'

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { toast } = useToast()
  const [mounted, setMounted] = useState(false)

  // Avoid hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  const handleSavePreferences = () => {
    toast({
      title: 'Preferences Saved',
      description: 'Your preferences have been saved successfully.',
    })
  }

  if (!mounted) {
    return null
  }

  return (
    <Layout>
      <div className="p-6 space-y-6">

        <Tabs defaultValue="appearance" className="space-y-4">
          <TabsList>
            <TabsTrigger value="appearance">
              <Palette className="mr-2 h-4 w-4" />
              Appearance
            </TabsTrigger>
            <TabsTrigger value="notifications">
              <Bell className="mr-2 h-4 w-4" />
              Notifications
            </TabsTrigger>
            <TabsTrigger value="security">
              <Shield className="mr-2 h-4 w-4" />
              Security
            </TabsTrigger>
            <TabsTrigger value="about">
              <Info className="mr-2 h-4 w-4" />
              About
            </TabsTrigger>
          </TabsList>

          {/* Appearance Tab */}
          <TabsContent value="appearance" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Theme</CardTitle>
                <CardDescription>
                  Choose how the application looks to you
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>Color Mode</Label>
                  <Select value={theme} onValueChange={setTheme}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select theme" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">
                        <div className="flex items-center">
                          <Sun className="mr-2 h-4 w-4" />
                          Light
                        </div>
                      </SelectItem>
                      <SelectItem value="dark">
                        <div className="flex items-center">
                          <Moon className="mr-2 h-4 w-4" />
                          Dark
                        </div>
                      </SelectItem>
                      <SelectItem value="system">
                        <div className="flex items-center">
                          <Monitor className="mr-2 h-4 w-4" />
                          System
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">
                    {theme === 'system' 
                      ? 'Automatically switch between light and dark mode based on your system preferences'
                      : theme === 'light'
                      ? 'Use light mode'
                      : 'Use dark mode'}
                  </p>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Theme Preview</Label>
                  <div className="grid grid-cols-3 gap-4">
                    <div
                      onClick={() => setTheme('light')}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && setTheme('light')}
                      className={`relative rounded-lg border-2 p-4 hover:border-primary cursor-pointer ${
                        theme === 'light' ? 'border-primary' : 'border-border'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="h-20 rounded bg-white shadow-sm" />
                        <div className="space-y-1">
                          <div className="h-2 w-3/4 rounded bg-gray-200" />
                          <div className="h-2 w-1/2 rounded bg-gray-200" />
                        </div>
                      </div>
                      <span className="absolute bottom-2 left-2 text-xs font-medium">Light</span>
                    </div>

                    <div
                      onClick={() => setTheme('dark')}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && setTheme('dark')}
                      className={`relative rounded-lg border-2 p-4 hover:border-primary cursor-pointer ${
                        theme === 'dark' ? 'border-primary' : 'border-border'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="h-20 rounded bg-gray-900 shadow-sm" />
                        <div className="space-y-1">
                          <div className="h-2 w-3/4 rounded bg-gray-700" />
                          <div className="h-2 w-1/2 rounded bg-gray-700" />
                        </div>
                      </div>
                      <span className="absolute bottom-2 left-2 text-xs font-medium">Dark</span>
                    </div>

                    <div
                      onClick={() => setTheme('system')}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => e.key === 'Enter' && setTheme('system')}
                      className={`relative rounded-lg border-2 p-4 hover:border-primary cursor-pointer ${
                        theme === 'system' ? 'border-primary' : 'border-border'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="h-20 rounded bg-gradient-to-r from-white to-gray-900 shadow-sm" />
                        <div className="space-y-1">
                          <div className="h-2 w-3/4 rounded bg-gray-400" />
                          <div className="h-2 w-1/2 rounded bg-gray-400" />
                        </div>
                      </div>
                      <span className="absolute bottom-2 left-2 text-xs font-medium">System</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>
                  Configure how you receive notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Desktop Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications on your desktop
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Enable
                  </Button>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Task Completion</Label>
                    <p className="text-sm text-muted-foreground">
                      Get notified when tasks are completed
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Enable
                  </Button>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>API Errors</Label>
                    <p className="text-sm text-muted-foreground">
                      Alert me when API calls fail
                    </p>
                  </div>
                  <Button variant="outline" size="sm">
                    Enable
                  </Button>
                </div>

                <Separator />

                <Button onClick={handleSavePreferences}>
                  Save Preferences
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>
                  Manage your security and privacy settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>API Key Storage</Label>
                  <p className="text-sm text-muted-foreground">
                    Your API keys are encrypted using your operating system's secure storage:
                  </p>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                    <li>macOS: Keychain</li>
                    <li>Windows: Credential Manager (DPAPI)</li>
                    <li>Linux: Secret Service API (libsecret)</li>
                  </ul>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Data Management</Label>
                  <DataCleanup />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* About Tab */}
          <TabsContent value="about" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>About Julie</CardTitle>
                <CardDescription>
                  Application information and details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Version</Label>
                  <p className="text-sm text-muted-foreground">1.0.0</p>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Platform</Label>
                  <p className="text-sm text-muted-foreground">
                    {typeof window !== 'undefined' && window.electronAPI?.app
                      ? window.electronAPI.app.getPlatform()
                      : 'Web'}
                  </p>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Features</Label>
                  <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
                    <li>Bring Your Own API Keys (BYOK)</li>
                    <li>Multi-provider AI support (OpenAI, Anthropic, Google AI)</li>
                    <li>Secure encrypted storage</li>
                    <li>Task management</li>
                    <li>Service connectors</li>
                  </ul>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>License</Label>
                  <p className="text-sm text-muted-foreground">MIT License</p>
                </div>

                <Separator />

                <div className="space-y-2">
                  <Label>Links</Label>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => window.open('https://github.com', '_blank', 'noopener,noreferrer')}
                    >
                      GitHub
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => window.open('https://github.com', '_blank', 'noopener,noreferrer')}
                    >
                      Documentation
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  )
}
