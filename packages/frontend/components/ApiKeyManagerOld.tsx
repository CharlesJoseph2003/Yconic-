'use client'

import React, { useState, useEffect } from 'react'
import { Plus, Eye, EyeOff, Trash2, Key, Shield, CheckCircle, AlertCircle, Loader2, ExternalLink } from 'lucide-react'
import { OnboardingWizard } from './OnboardingWizard'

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

  // Load API keys on mount
  useEffect(() => {
    loadApiKeys()
  }, [])

  // Check if we should show onboarding
  useEffect(() => {
    if (hasCheckedKeys && apiKeys.length === 0) {
      // Show onboarding only on first visit (check localStorage)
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
        } else {
          setTestResult({ success: false, message: result.error || 'Connection failed' })
        }
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || 'Failed to test connection' })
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
        } else {
          setError(result.error || 'Failed to save API key')
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save API key')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteApiKey = async (provider: string) => {
    if (!confirm(`Are you sure you want to delete the ${provider} API key?`)) {
      return
    }

    try {
      if (typeof window !== 'undefined' && window.electronAPI?.apiKeys) {
        const result = await window.electronAPI.apiKeys.delete(provider)
        
        if (result.success) {
          await loadApiKeys()
        } else {
          alert(result.error || 'Failed to delete API key')
        }
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete API key')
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
          <h2 className="text-2xl font-semibold">API Key Management</h2>
          <p className="text-muted-foreground">
            Securely store and manage your API keys for various services
          </p>
        </div>
        
        <button
          onClick={() => setShowAddDialog(true)}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add API Key</span>
        </button>
      </div>

      {/* Security Notice */}
      <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
        <div className="flex items-start space-x-3">
          <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
          <div>
            <h3 className="font-medium text-green-900 dark:text-green-100">
              Secure Storage Enabled
            </h3>
            <p className="text-sm text-green-700 dark:text-green-300 mt-1">
              All API keys are encrypted using your operating system's secure credential storage. 
              Keys are never stored in plain text and are only decrypted when needed.
            </p>
          </div>
        </div>
      </div>

      {/* API Keys List */}
      <div className="space-y-4">
        {apiKeys.length === 0 ? (
          <div className="p-6 bg-card border border-border rounded-lg text-center">
            <Key className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No API Keys Added</h3>
            <p className="text-muted-foreground mb-4">
              Add your first API key to start using AI services with your own credentials
            </p>
            <button
              onClick={() => setShowAddDialog(true)}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors inline-flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add Your First API Key</span>
            </button>
          </div>
        ) : (
          apiKeys.map((apiKey) => {
            const providerInfo = getProviderInfo(apiKey.provider)
            
            return (
              <div
                key={apiKey.provider}
                className="p-4 bg-card border border-border rounded-lg animate-in slide-in-from-bottom"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-2xl">
                      {providerInfo.icon}
                    </div>
                    <div>
                      <h4 className="font-medium">{providerInfo.displayName}</h4>
                      <p className="text-sm text-muted-foreground">{providerInfo.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <span className={`text-xs px-2 py-1 rounded ${
                      apiKey.isActive 
                        ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                        : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                    }`}>
                      {apiKey.isActive ? 'Active' : 'Inactive'}
                    </span>
                    
                    <button
                      onClick={() => handleDeleteApiKey(apiKey.provider)}
                      className="p-2 hover:bg-destructive/10 hover:text-destructive rounded transition-colors"
                      title="Delete API key"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div>
                    <label className="text-xs text-muted-foreground">API Key</label>
                    <div className="flex items-center space-x-2 mt-1">
                      <code className="flex-1 p-2 bg-muted rounded text-sm font-mono">
                        {apiKey.maskedKey}
                      </code>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Added: {new Date(apiKey.createdAt).toLocaleDateString()}</span>
                    {apiKey.lastTested && (
                      <span>Last tested: {new Date(apiKey.lastTested).toLocaleDateString()}</span>
                    )}
                  </div>
                  
                  {apiKey.testResult && (
                    <div className={`flex items-center space-x-2 text-xs p-2 rounded ${
                      apiKey.testResult.success
                        ? 'bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300'
                        : 'bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300'
                    }`}>
                      {apiKey.testResult.success ? (
                        <CheckCircle className="w-3 h-3" />
                      ) : (
                        <AlertCircle className="w-3 h-3" />
                      )}
                      <span>{apiKey.testResult.message}</span>
                    </div>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Add Dialog */}
      {showAddDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background border border-border rounded-lg p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-2">Add New API Key</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Add a new API key for AI services. Your keys are encrypted and stored securely.
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">AI Provider</label>
                <select
                  value={selectedProvider}
                  onChange={(e) => {
                    setSelectedProvider(e.target.value)
                    setKeyInput('')
                    setTestResult(null)
                    setError(null)
                  }}
                  className="w-full mt-1 p-2 bg-muted border-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="">Select a provider</option>
                  {SUPPORTED_PROVIDERS.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.icon} {provider.displayName}
                    </option>
                  ))}
                </select>
              </div>
              
              {selectedProvider && (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-sm font-medium">API Key</label>
                      <a
                        href={SUPPORTED_PROVIDERS.find(p => p.id === selectedProvider)?.docsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline flex items-center space-x-1"
                      >
                        <span>Get API Key</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="relative">
                      <input
                        type={showKey ? 'text' : 'password'}
                        placeholder={`Enter your ${SUPPORTED_PROVIDERS.find(p => p.id === selectedProvider)?.keyPrefix}... key`}
                        value={keyInput}
                        onChange={(e) => setKeyInput(e.target.value)}
                        className={`w-full p-2 pr-10 bg-muted border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-ring ${
                          isValidFormat === false ? 'border-red-500' : 
                          isValidFormat === true ? 'border-green-500' : 'border-transparent'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey(!showKey)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-accent rounded"
                      >
                        {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {isValidFormat === false && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1 flex items-center space-x-1">
                        <AlertCircle className="w-3 h-3" />
                        <span>Invalid key format for {SUPPORTED_PROVIDERS.find(p => p.id === selectedProvider)?.name}</span>
                      </p>
                    )}
                    {isValidFormat === true && (
                      <p className="text-xs text-green-600 dark:text-green-400 mt-1 flex items-center space-x-1">
                        <CheckCircle className="w-3 h-3" />
                        <span>Valid key format</span>
                      </p>
                    )}
                  </div>
                  
                  {/* Test Connection Button */}
                  <button
                    onClick={handleTestConnection}
                    disabled={!isValidFormat || isTesting}
                    className="w-full px-4 py-2 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {isTesting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Testing Connection...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span>Test Connection</span>
                      </>
                    )}
                  </button>
                  
                  {/* Test Result */}
                  {testResult && (
                    <div className={`flex items-start space-x-2 p-3 rounded-lg ${
                      testResult.success
                        ? 'bg-green-50 dark:bg-green-950'
                        : 'bg-red-50 dark:bg-red-950'
                    }`}>
                      {testResult.success ? (
                        <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" />
                      )}
                      <div className="text-sm">
                        <p className={`font-medium ${
                          testResult.success
                            ? 'text-green-900 dark:text-green-100'
                            : 'text-red-900 dark:text-red-100'
                        }`}>
                          {testResult.success ? 'Connection Successful' : 'Connection Failed'}
                        </p>
                        {testResult.message && (
                          <p className={`${
                            testResult.success
                              ? 'text-green-700 dark:text-green-300'
                              : 'text-red-700 dark:text-red-300'
                          }`}>
                            {testResult.message}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Error Message */}
                  {error && (
                    <div className="flex items-start space-x-2 p-3 bg-red-50 dark:bg-red-950 rounded-lg">
                      <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" />
                      <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
                    </div>
                  )}
                </>
              )}
              
              <div className="flex items-start space-x-2 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-blue-900 dark:text-blue-100">
                    Security Notice
                  </p>
                  <p className="text-blue-700 dark:text-blue-300">
                    Your API keys are encrypted using your system's secure storage 
                    and never transmitted in plain text.
                  </p>
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => {
                    setShowAddDialog(false)
                    resetForm()
                  }}
                  className="px-4 py-2 hover:bg-accent rounded-lg transition-colors"
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveApiKey}
                  disabled={!isValidFormat || isSaving}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Add API Key</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
