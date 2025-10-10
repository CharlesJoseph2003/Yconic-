'use client'

import React, { useState } from 'react'
import { Plug, CheckCircle, XCircle, Globe, CreditCard, Bot, Zap, Cloud } from 'lucide-react'
import { useApp } from '@/contexts/AppContext'

const SERVICE_DEFINITIONS = [
  {
    id: 'google',
    name: 'Google Services',
    description: 'Connect to Google APIs including Gmail, Calendar, Drive, and more',
    icon: Globe,
    category: 'Productivity',
  },
  {
    id: 'stripe',
    name: 'Stripe Payments',
    description: 'Process payments, manage subscriptions, and handle billing',
    icon: CreditCard,
    category: 'Payments',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'Access GPT models and other AI capabilities',
    icon: Bot,
    category: 'AI',
  },
  {
    id: 'anthropic',
    name: 'Anthropic Claude',
    description: 'Connect to Claude AI models for advanced reasoning',
    icon: Zap,
    category: 'AI',
  },
  {
    id: 'custom',
    name: 'Custom API',
    description: 'Connect to your own API or third-party service',
    icon: Cloud,
    category: 'Custom',
  },
]

export function ServiceConnectors() {
  const { connectors, updateConnector } = useApp()

  const handleToggleConnector = (serviceId: string, enabled: boolean) => {
    updateConnector({
      id: serviceId,
      enabled,
    })
  }

  const getConnectorStatus = (serviceId: string) => {
    const connector = connectors.find(c => c.id === serviceId)
    return connector?.enabled || false
  }

  const groupedServices = SERVICE_DEFINITIONS.reduce((acc, service) => {
    if (!acc[service.category]) {
      acc[service.category] = []
    }
    acc[service.category].push(service)
    return acc
  }, {} as Record<string, typeof SERVICE_DEFINITIONS>)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold">Service Connectors</h2>
        <p className="text-muted-foreground">
          Connect to external services to expand your AI assistant's capabilities
        </p>
      </div>

      {/* Service Categories */}
      {Object.entries(groupedServices).map(([category, services]) => (
        <div key={category} className="space-y-4">
          <h3 className="text-lg font-medium text-foreground">{category}</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((service) => {
              const Icon = service.icon
              const isEnabled = getConnectorStatus(service.id)
              
              return (
                <div
                  key={service.id}
                  className={`p-4 bg-card border rounded-lg transition-all hover:shadow-md animate-in slide-in-from-bottom ${
                    isEnabled ? 'ring-2 ring-primary/20 bg-primary/5' : 'border-border'
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        isEnabled ? 'bg-primary text-primary-foreground' : 'bg-muted'
                      }`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-medium">{service.name}</h4>
                        <div className="flex items-center space-x-2 mt-1">
                          {isEnabled ? (
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          ) : (
                            <XCircle className="w-4 h-4 text-gray-400" />
                          )}
                          <span className={`text-xs px-2 py-1 rounded ${
                            isEnabled 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                          }`}>
                            {isEnabled ? 'Connected' : 'Not Connected'}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isEnabled}
                        onChange={(e) => handleToggleConnector(service.id, e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                    </label>
                  </div>
                  
                  <p className="text-sm text-muted-foreground">
                    {service.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
