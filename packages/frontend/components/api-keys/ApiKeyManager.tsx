'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Eye, EyeOff, Trash2, Key, Shield, CheckCircle, AlertCircle, Loader2, ExternalLink } from 'lucide-react'
import { OnboardingWizard } from './OnboardingWizard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'

interface ProviderConfig {
  id: string
  name: string
  displayName: string
  description: string
  keyPattern: RegExp
  keyPrefix: string
  docsUrl: string
  icon: string
}

const SUPPORTED_PROVIDERS: ProviderConfig[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    displayName: 'OpenAI (GPT-4, GPT-3.5)',
    description: 'GPT models and AI services',
    keyPattern: /^sk-[A-Za-z0-9]{48}$/,
    keyPrefix: 'sk-',
    docsUrl: 'https://platform.openai.com/api-keys',
    icon: '🤖',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    displayName: 'Anthropic (Claude)',
    description: 'Claude AI models',
    keyPattern: /^sk-ant-[A-Za-z0-9-]{95}$/,
    keyPrefix: 'sk-ant-',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    icon: '🧠',
  },
  {
    id: 'google',
    name: 'Google AI',
    displayName: 'Google AI (Gemini)',
    description: 'Google Gemini models',
    keyPattern: /^AIza[A-Za-z0-9_-]{35}$/,
    keyPrefix: 'AIza',
    docsUrl: 'https://makersuite.google.com/app/apikey',
    icon: '🔷',
  },
  {
    id: 'custom',
    name: 'Custom API',
    displayName: 'Custom API',
    description: 'Your own API service',
    keyPattern: /.+/,  // Accept any non-empty string
    keyPrefix: '',
    docsUrl: '#',
    icon: '🔑',
  },
]

interface ApiKey {
  provider: string
  maskedKey: string
  isActive: boolean
  createdAt: Date
  lastTested?: Date
  testResult?: {
    success: boolean
    message?: string
  }
}

export function ApiKeyManager() {
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [hasCheckedKeys, setHasCheckedKeys] = useState(false)
  const [selectedProvider, setSelectedProvider] = useState<string>('')
  const [keyInput, setKeyInput] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [isValidFormat, setIsValidFormat] = useState<boolean | null>(null)
  const [isTesting, setIsTesting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [testResult, setTestResult] = useState<{ success: boolean; message?: string } | null>(null)
  const { toast } = useToast()

  // Load API keys on mount
  useEffect(() => {
    loadApiKeys()
  }, [])

  // Check if we should show onboarding
  useEffect(() => {
    if (hasCheckedKeys && apiKeys.length === 0) {
      const hasSeenOnboarding = localStorage.getItem('hasSeenApiKeyOnboarding')
      if (!hasSeenOnboarding) {
        setShowOnboarding(true)
      }
    }
  }, [hasCheckedKeys, apiKeys])

  // Validate key format in real-time
  useEffect(() => {
    if (!keyInput || !selectedProvider) {
      setIsValidFormat(null)
      return
    }

    const provider = SUPPORTED_PROVIDERS.find(p => p.id === selectedProvider)
    if (provider) {
      setIsValidFormat(provider.keyPattern.test(keyInput))
    }
  }, [keyInput, selectedProvider])

  const loadApiKeys = async () => {
    try {
      if (typeof window !== 'undefined' && window.electronAPI?.apiKeys) {
        const result = await window.electronAPI.apiKeys.list()
        if (result.success && result.providers) {
          setApiKeys(result.providers)
        }
        setHasCheckedKeys(true)
      }
    } catch (err) {
      console.error('Failed to load API keys:', err)
      setHasCheckedKeys(true)
    }
  }

  const handleOnboardingComplete = () => {
    localStorage.setItem('hasSeenApiKeyOnboarding', 'true')
    setShowOnboarding(false)
    setShowAddDialog(true)
  }

  const handleOnboardingSkip = () => {
    localStorage.setItem('hasSeenApiKeyOnboarding', 'true')
    setShowOnboarding(false)
  }

  const handleTestConnection = async () => {
    if (!selectedProvider || !keyInput) return

    setIsTesting(true)
    setTestResult(null)
    setError(null)

    try {
      if (typeof window !== 'undefined' && window.electronAPI?.apiKeys) {
        const result = await window.electronAPI.apiKeys.test(selectedProvider, keyInput)
        
        if (result.success) {
          setTestResult({ success: true, message: 'Connection successful!' })
          toast({
            title: 'Success',
            description: 'API key connection test passed!',
          })
        } else {
          setTestResult({ success: false, message: result.error || 'Connection failed' })
          toast({
            title: 'Connection Failed',
            description: result.error || 'Could not connect with this API key',
            variant: 'destructive',
          })
        }
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || 'Failed to test connection' })
      toast({
        title: 'Error',
        description: err.message || 'Failed to test connection',
        variant: 'destructive',
      })
    } finally {
      setIsTesting(false)
    }
  }

  const handleSaveApiKey = async () => {
    if (!selectedProvider || !keyInput || !isValidFormat) {
      setError('Please enter a valid API key')
      return
    }

    setIsSaving(true)
    setError(null)

    try {
      if (typeof window !== 'undefined' && window.electronAPI?.apiKeys) {
        const result = await window.electronAPI.apiKeys.set(selectedProvider, keyInput)
        
        if (result.success) {
          await loadApiKeys()
          setShowAddDialog(false)
          resetForm()
          toast({
            title: 'API Key Saved',
            description: `Your ${SUPPORTED_PROVIDERS.find(p => p.id === selectedProvider)?.name} API key has been saved securely.`,
          })
        } else {
          setError(result.error || 'Failed to save API key')
          toast({
            title: 'Save Failed',
            description: result.error || 'Failed to save API key',
            variant: 'destructive',
          })
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save API key')
      toast({
        title: 'Error',
        description: err.message || 'Failed to save API key',
        variant: 'destructive',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteApiKey = async (provider: string) => {
    try {
      if (typeof window !== 'undefined' && window.electronAPI?.apiKeys) {
        const result = await window.electronAPI.apiKeys.delete(provider)
        
        if (result.success) {
          await loadApiKeys()
          toast({
            title: 'API Key Deleted',
            description: `Your ${provider} API key has been removed.`,
          })
        } else {
          toast({
            title: 'Delete Failed',
            description: result.error || 'Failed to delete API key',
            variant: 'destructive',
          })
        }
      }
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'Failed to delete API key',
        variant: 'destructive',
      })
    }
  }

  const resetForm = () => {
    setSelectedProvider('')
    setKeyInput('')
    setShowKey(false)
    setIsValidFormat(null)
    setTestResult(null)
    setError(null)
  }

  const getProviderInfo = (providerId: string) => {
    return SUPPORTED_PROVIDERS.find(p => p.id === providerId) || 
           { id: providerId, name: providerId, displayName: providerId, description: 'Custom service', icon: '🔑' }
  }

  return (
    <div className="space-y-6">
      {/* Onboarding Wizard */}
      {showOnboarding && (
        <OnboardingWizard
          onComplete={handleOnboardingComplete}
          onSkip={handleOnboardingSkip}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">API Key Management</h2>
          <p className="text-muted-foreground">
            Securely store and manage your API keys for various services
          </p>
        </div>
        
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add API Key
        </Button>
      </div>

      {/* Security Notice */}
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          All API keys are encrypted using your operating system's secure credential storage. 
          Keys are never stored in plain text and are only decrypted when needed.
        </AlertDescription>
      </Alert>

      {/* API Keys List */}
      <div className="grid gap-4">
        {apiKeys.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-10">
              <Key className="h-12 w-12 text-muted-foreground mb-4" />
              <CardTitle className="mb-2">No API Keys Added</CardTitle>
              <CardDescription className="text-center mb-4">
                Add your first API key to start using AI services with your own credentials
              </CardDescription>
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Your First API Key
              </Button>
            </CardContent>
          </Card>
        ) : (
          apiKeys.map((apiKey) => {
            const providerInfo = getProviderInfo(apiKey.provider)
            
            return (
              <Card key={apiKey.provider}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="text-3xl">{providerInfo.icon}</div>
                      <div>
                        <CardTitle>{providerInfo.displayName}</CardTitle>
                        <CardDescription>{providerInfo.description}</CardDescription>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Badge variant={apiKey.isActive ? 'default' : 'secondary'}>
                        {apiKey.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                      
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteApiKey(apiKey.provider)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-2">
                  <div>
                    <Label className="text-xs text-muted-foreground">API Key</Label>
                    <code className="block mt-1 p-2 bg-muted rounded text-sm font-mono">
                      {apiKey.maskedKey}
                    </code>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Added: {new Date(apiKey.createdAt).toLocaleDateString()}</span>
                    {apiKey.lastTested && (
                      <span>Last tested: {new Date(apiKey.lastTested).toLocaleDateString()}</span>
                    )}
                  </div>
                  
                  {apiKey.testResult && (
                    <Alert variant={apiKey.testResult.success ? 'default' : 'destructive'}>
                      {apiKey.testResult.success ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <AlertCircle className="h-4 w-4" />
                      )}
                      <AlertDescription>{apiKey.testResult.message}</AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Add Dialog */}
      <Dialog open={showAddDialog} onOpenChange={(open) => {
        setShowAddDialog(open)
        if (!open) {
          resetForm()
        }
      }}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New API Key</DialogTitle>
            <DialogDescription>
              Add a new API key for AI services. Your keys are encrypted and stored securely.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="provider">AI Provider</Label>
              <Select value={selectedProvider} onValueChange={(value) => {
                setSelectedProvider(value)
                setKeyInput('')
                setTestResult(null)
                setError(null)
              }}>
                <SelectTrigger id="provider">
                  <SelectValue placeholder="Select a provider" />
                </SelectTrigger>
                <SelectContent className="z-[200]">
                  {SUPPORTED_PROVIDERS.filter(p => p.id !== 'custom').map((provider) => (
                    <SelectItem key={provider.id} value={provider.id}>
                      {provider.icon} {provider.displayName}
                    </SelectItem>
                  ))}
                  <SelectSeparator />
                  {SUPPORTED_PROVIDERS.filter(p => p.id === 'custom').map((provider) => (
                    <SelectItem key={provider.id} value={provider.id}>
                      {provider.icon} {provider.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {selectedProvider && (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="apiKey">API Key</Label>
                    <a
                      href={SUPPORTED_PROVIDERS.find(p => p.id === selectedProvider)?.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center"
                    >
                      Get API Key
                      <ExternalLink className="ml-1 h-3 w-3" />
                    </a>
                  </div>
                  <div className="relative">
                    <Input
                      id="apiKey"
                      type={showKey ? 'text' : 'password'}
                      placeholder={`Enter your ${SUPPORTED_PROVIDERS.find(p => p.id === selectedProvider)?.keyPrefix}... key`}
                      value={keyInput}
                      onChange={(e) => setKeyInput(e.target.value)}
                      className={
                        isValidFormat === false ? 'border-destructive' : 
                        isValidFormat === true ? 'border-green-500' : ''
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0"
                      onClick={() => setShowKey(!showKey)}
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  {isValidFormat === false && (
                    <p className="text-xs text-destructive flex items-center">
                      <AlertCircle className="mr-1 h-3 w-3" />
                      Invalid key format for {SUPPORTED_PROVIDERS.find(p => p.id === selectedProvider)?.name}
                    </p>
                  )}
                  {isValidFormat === true && (
                    <p className="text-xs text-green-600 flex items-center">
                      <CheckCircle className="mr-1 h-3 w-3" />
                      Valid key format
                    </p>
                  )}
                </div>
                
                <Button
                  onClick={handleTestConnection}
                  disabled={!isValidFormat || isTesting}
                  variant="secondary"
                  className="w-full"
                >
                  {isTesting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Testing Connection...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Test Connection
                    </>
                  )}
                </Button>
                
                {testResult && (
                  <Alert variant={testResult.success ? 'default' : 'destructive'}>
                    {testResult.success ? (
                      <CheckCircle className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    <AlertDescription>{testResult.message}</AlertDescription>
                  </Alert>
                )}
                
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
              </>
            )}
            
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                Your API keys are encrypted using your system's secure storage 
                and never transmitted in plain text.
              </AlertDescription>
            </Alert>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowAddDialog(false)
                resetForm()
              }}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveApiKey}
              disabled={!isValidFormat || isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Add API Key
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
