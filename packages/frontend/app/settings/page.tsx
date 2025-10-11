'use client'

import { Layout } from '@/components/layout'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { useTheme } from 'next-themes'
import { Moon, Sun, Monitor, Palette, Bell, Shield, Info, Check } from 'lucide-react'
import { DataCleanup } from '@/components/api-keys'
import { useToast } from '@/hooks/use-toast'
import { useState, useEffect } from 'react'

export default function SettingsPage() {
  const { theme, setTheme } = useTheme()
  const { toast } = useToast()
  const [mounted, setMounted] = useState(false)
  const [notifications, setNotifications] = useState({
    desktop: false,
    taskCompletion: true,
    apiErrors: true,
  })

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

  const themeOptions = [
    {
      value: 'light',
      label: 'Light',
      icon: Sun,
      description: 'Clean and bright interface',
      preview: (
        <div className="space-y-2">
          <div className="h-16 rounded-md bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200" />
          <div className="space-y-1.5">
            <div className="h-2 w-3/4 rounded-full bg-gray-300" />
            <div className="h-2 w-1/2 rounded-full bg-gray-200" />
          </div>
        </div>
      ),
    },
    {
      value: 'dark',
      label: 'Dark',
      icon: Moon,
      description: 'Easy on the eyes',
      preview: (
        <div className="space-y-2">
          <div className="h-16 rounded-md bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-800" />
          <div className="space-y-1.5">
            <div className="h-2 w-3/4 rounded-full bg-gray-700" />
            <div className="h-2 w-1/2 rounded-full bg-gray-800" />
          </div>
        </div>
      ),
    },
    {
      value: 'system',
      label: 'System',
      icon: Monitor,
      description: 'Matches your device',
      preview: (
        <div className="space-y-2">
          <div className="h-16 rounded-md bg-gradient-to-r from-gray-100 via-gray-400 to-gray-900 border border-gray-300" />
          <div className="space-y-1.5">
            <div className="h-2 w-3/4 rounded-full bg-gradient-to-r from-gray-300 to-gray-700" />
            <div className="h-2 w-1/2 rounded-full bg-gradient-to-r from-gray-200 to-gray-800" />
          </div>
        </div>
      ),
    },
  ]

  return (
    <Layout>
      <div className="h-full overflow-auto">
        <div className="max-w-4xl mx-auto p-6 space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground mt-2">
              Manage your application preferences and settings
            </p>
          </div>

          <Tabs defaultValue="appearance" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="appearance" className="gap-2">
                <Palette className="h-4 w-4" />
                <span className="hidden sm:inline">Appearance</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="gap-2">
                <Bell className="h-4 w-4" />
                <span className="hidden sm:inline">Notifications</span>
              </TabsTrigger>
              <TabsTrigger value="security" className="gap-2">
                <Shield className="h-4 w-4" />
                <span className="hidden sm:inline">Security</span>
              </TabsTrigger>
              <TabsTrigger value="about" className="gap-2">
                <Info className="h-4 w-4" />
                <span className="hidden sm:inline">About</span>
              </TabsTrigger>
            </TabsList>

            {/* Appearance Tab */}
            <TabsContent value="appearance" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Theme</CardTitle>
                  <CardDescription>
                    Choose how the application looks to you
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <Label className="text-base">Color Mode</Label>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {themeOptions.map((option) => {
                        const Icon = option.icon
                        const isSelected = theme === option.value
                        
                        return (
                          <button
                            key={option.value}
                            onClick={() => setTheme(option.value)}
                            className={`relative flex flex-col gap-4 rounded-lg border-2 p-4 transition-all hover:border-primary/50 ${
                              isSelected
                                ? 'border-primary bg-primary/5'
                                : 'border-border hover:bg-accent/50'
                            }`}
                          >
                            {isSelected && (
                              <div className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary">
                                <Check className="h-3 w-3 text-primary-foreground" />
                              </div>
                            )}
                            
                            <div className="flex items-center gap-3">
                              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                                isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted'
                              }`}>
                                <Icon className="h-5 w-5" />
                              </div>
                              <div className="flex-1 text-left">
                                <div className="font-semibold">{option.label}</div>
                                <div className="text-xs text-muted-foreground">
                                  {option.description}
                                </div>
                              </div>
                            </div>
                            
                            <div className="mt-2">
                              {option.preview}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {theme === 'system' 
                        ? 'Automatically switches between light and dark mode based on your system preferences'
                        : theme === 'light'
                        ? 'Using light mode for a clean and bright interface'
                        : 'Using dark mode for reduced eye strain'}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Notifications Tab */}
            <TabsContent value="notifications" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Notification Preferences</CardTitle>
                  <CardDescription>
                    Configure how you receive notifications
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 flex-1">
                      <Label className="text-base">Desktop Notifications</Label>
                      <p className="text-sm text-muted-foreground">
                        Receive notifications on your desktop
                      </p>
                    </div>
                    <Switch
                      checked={notifications.desktop}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, desktop: checked })
                      }
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 flex-1">
                      <Label className="text-base">Task Completion</Label>
                      <p className="text-sm text-muted-foreground">
                        Get notified when tasks are completed
                      </p>
                    </div>
                    <Switch
                      checked={notifications.taskCompletion}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, taskCompletion: checked })
                      }
                    />
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 flex-1">
                      <Label className="text-base">API Errors</Label>
                      <p className="text-sm text-muted-foreground">
                        Alert me when API calls fail
                      </p>
                    </div>
                    <Switch
                      checked={notifications.apiErrors}
                      onCheckedChange={(checked) =>
                        setNotifications({ ...notifications, apiErrors: checked })
                      }
                    />
                  </div>

                  <Separator />

                  <Button onClick={handleSavePreferences} className="w-full sm:w-auto">
                    Save Preferences
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Security & Privacy</CardTitle>
                  <CardDescription>
                    Manage your security and privacy settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-3">
                    <Label className="text-base">API Key Storage</Label>
                    <div className="rounded-lg border bg-muted/50 p-4">
                      <p className="text-sm text-muted-foreground mb-3">
                        Your API keys are encrypted using your operating system's secure storage
                      </p>
                      <ul className="text-sm space-y-2">
                        <li className="flex items-center gap-2">
                          <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                          <span><strong>macOS:</strong> Keychain</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                          <span><strong>Windows:</strong> Credential Manager (DPAPI)</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                          <span><strong>Linux:</strong> Secret Service API (libsecret)</span>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <Label className="text-base">Data Management</Label>
                    <DataCleanup />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* About Tab */}
            <TabsContent value="about" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>About Julie</CardTitle>
                  <CardDescription>
                    Application information and details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label className="text-base">Version</Label>
                      <p className="text-sm text-muted-foreground">1.0.0</p>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-base">Platform</Label>
                      <p className="text-sm text-muted-foreground">
                        {typeof window !== 'undefined' && window.electronAPI?.app
                          ? window.electronAPI.app.getPlatform()
                          : 'Web'}
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <Label className="text-base">Features</Label>
                    <ul className="text-sm space-y-2">
                      <li className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                        <span>Bring Your Own API Keys (BYOK)</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                        <span>Multi-provider AI support (OpenAI, Anthropic, Google AI)</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                        <span>Secure encrypted storage</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                        <span>Task management</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                        <span>MCP server connectors</span>
                      </li>
                    </ul>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <Label className="text-base">License</Label>
                    <p className="text-sm text-muted-foreground">MIT License</p>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <Label className="text-base">Links</Label>
                    <div className="flex flex-wrap gap-2">
                      <Button 
                        variant="outline"
                        onClick={() => window.open('https://github.com', '_blank', 'noopener,noreferrer')}
                      >
                        GitHub
                      </Button>
                      <Button 
                        variant="outline"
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
      </div>
    </Layout>
  )
}
