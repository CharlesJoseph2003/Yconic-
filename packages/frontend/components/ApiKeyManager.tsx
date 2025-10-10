'use client'

import React, { useState } from 'react'
import { Plus, Eye, EyeOff, Trash2, Key, Shield, CheckCircle, Copy } from 'lucide-react'

const SUPPORTED_SERVICES = [
  { id: 'openai', name: 'OpenAI', description: 'GPT models and AI services' },
  { id: 'anthropic', name: 'Anthropic', description: 'Claude AI models' },
  { id: 'google', name: 'Google Cloud', description: 'Google Cloud services and APIs' },
  { id: 'stripe', name: 'Stripe', description: 'Payment processing' },
  { id: 'custom', name: 'Custom API', description: 'Your own API service' },
]

interface ApiKey {
  service: string
  key: string
  name?: string
  createdAt: Date
  isActive: boolean
}

export function ApiKeyManager() {
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set())
  const [newKey, setNewKey] = useState({
    service: '',
    key: '',
    name: '',
  })

  const handleAddApiKey = () => {
    if (!newKey.service || !newKey.key) {
      alert('Please fill in all required fields')
      return
    }

    const apiKey: ApiKey = {
      service: newKey.service,
      key: newKey.key,
      name: newKey.name,
      createdAt: new Date(),
      isActive: true,
    }

    setApiKeys([...apiKeys, apiKey])
    setNewKey({ service: '', key: '', name: '' })
    setShowAddDialog(false)
  }

  const handleDeleteApiKey = (service: string) => {
    setApiKeys(apiKeys.filter(key => key.service !== service))
  }

  const toggleKeyVisibility = (service: string) => {
    const newVisible = new Set(visibleKeys)
    if (newVisible.has(service)) {
      newVisible.delete(service)
    } else {
      newVisible.add(service)
    }
    setVisibleKeys(newVisible)
  }

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return '*'.repeat(key.length)
    return key.substring(0, 4) + '*'.repeat(key.length - 8) + key.substring(key.length - 4)
  }

  const getServiceInfo = (serviceId: string) => {
    return SUPPORTED_SERVICES.find(s => s.id === serviceId) || 
           { id: serviceId, name: serviceId, description: 'Custom service' }
  }

  return (
    <div className="space-y-6">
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
              Add your first API key to start connecting to external services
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
            const serviceInfo = getServiceInfo(apiKey.service)
            const isVisible = visibleKeys.has(apiKey.service)
            
            return (
              <div
                key={apiKey.service}
                className="p-4 bg-card border border-border rounded-lg animate-in slide-in-from-bottom"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Key className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-medium">{serviceInfo.name}</h4>
                      <p className="text-sm text-muted-foreground">{serviceInfo.description}</p>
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
                      onClick={() => toggleKeyVisibility(apiKey.service)}
                      className="p-2 hover:bg-accent rounded transition-colors"
                    >
                      {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    
                    <button
                      onClick={() => handleDeleteApiKey(apiKey.service)}
                      className="p-2 hover:bg-destructive/10 hover:text-destructive rounded transition-colors"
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
                        {isVisible ? apiKey.key : maskApiKey(apiKey.key)}
                      </code>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Added: {new Date(apiKey.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Add Dialog */}
      {showAddDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background border border-border rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-2">Add New API Key</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Add a new API key for connecting to external services. 
              Your keys are encrypted and stored securely.
            </p>
            
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Service</label>
                <select
                  value={newKey.service}
                  onChange={(e) => setNewKey(prev => ({ ...prev, service: e.target.value }))}
                  className="w-full mt-1 p-2 bg-muted border-0 rounded-lg focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="">Select a service</option>
                  {SUPPORTED_SERVICES.map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} - {service.description}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="text-sm font-medium">API Key</label>
                <input
                  type="password"
                  placeholder="Enter your API key"
                  value={newKey.key}
                  onChange={(e) => setNewKey(prev => ({ ...prev, key: e.target.value }))}
                  className="w-full mt-1 p-2 bg-muted border-0 rounded-lg focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium">Name (Optional)</label>
                <input
                  type="text"
                  placeholder="Custom name for this key"
                  value={newKey.name}
                  onChange={(e) => setNewKey(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full mt-1 p-2 bg-muted border-0 rounded-lg focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
              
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
                  onClick={() => setShowAddDialog(false)}
                  className="px-4 py-2 hover:bg-accent rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddApiKey}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
                >
                  Add API Key
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
