'use client'

import React, { useState } from 'react'
import { ArrowRight, Key, Shield, Sparkles, X } from 'lucide-react'

interface OnboardingWizardProps {
  onComplete: () => void
  onSkip: () => void
}

export function OnboardingWizard({ onComplete, onSkip }: OnboardingWizardProps) {
  const [step, setStep] = useState(0)

  const steps = [
    {
      title: 'Welcome to AI Assistant',
      description: 'Get started by adding your own API keys for AI services',
      icon: Sparkles,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            This application uses your own API keys to connect to AI services like OpenAI, Anthropic, and Google AI.
          </p>
          <div className="space-y-3">
            <div className="flex items-start space-x-3 p-3 bg-muted rounded-lg">
              <Key className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <h4 className="font-medium">Bring Your Own Keys</h4>
                <p className="text-sm text-muted-foreground">
                  Use your own API keys for full control over usage and costs
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3 p-3 bg-muted rounded-lg">
              <Shield className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <h4 className="font-medium">Secure Storage</h4>
                <p className="text-sm text-muted-foreground">
                  Keys are encrypted using your system's secure storage
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Choose Your AI Provider',
      description: 'Select which AI service you want to use',
      icon: Key,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            We support multiple AI providers. You can add keys for one or more services:
          </p>
          <div className="space-y-2">
            <div className="p-3 border border-border rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">🤖</span>
                <div>
                  <h4 className="font-medium">OpenAI</h4>
                  <p className="text-sm text-muted-foreground">GPT-4, GPT-3.5 Turbo</p>
                </div>
              </div>
            </div>
            <div className="p-3 border border-border rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">🧠</span>
                <div>
                  <h4 className="font-medium">Anthropic</h4>
                  <p className="text-sm text-muted-foreground">Claude 3 models</p>
                </div>
              </div>
            </div>
            <div className="p-3 border border-border rounded-lg">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">🔷</span>
                <div>
                  <h4 className="font-medium">Google AI</h4>
                  <p className="text-sm text-muted-foreground">Gemini models</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Get Your API Key',
      description: 'Follow these steps to obtain your API key',
      icon: Key,
      content: (
        <div className="space-y-4">
          <p className="text-muted-foreground">
            To get started, you'll need an API key from your chosen provider:
          </p>
          <div className="space-y-3">
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium flex-shrink-0">
                1
              </div>
              <div>
                <p className="font-medium">Visit the provider's website</p>
                <p className="text-sm text-muted-foreground">
                  Create an account if you don't have one
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium flex-shrink-0">
                2
              </div>
              <div>
                <p className="font-medium">Navigate to API settings</p>
                <p className="text-sm text-muted-foreground">
                  Look for "API Keys" or "Developer Settings"
                </p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <div className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium flex-shrink-0">
                3
              </div>
              <div>
                <p className="font-medium">Generate a new API key</p>
                <p className="text-sm text-muted-foreground">
                  Copy the key and paste it in the next step
                </p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
  ]

  const currentStep = steps[step]
  const Icon = currentStep.icon

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-background border border-border rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                <Icon className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">{currentStep.title}</h2>
                <p className="text-sm text-muted-foreground">{currentStep.description}</p>
              </div>
            </div>
            <button
              onClick={onSkip}
              className="p-2 hover:bg-accent rounded-lg transition-colors"
              title="Skip onboarding"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Progress */}
          <div className="flex space-x-2">
            {steps.map((_, index) => (
              <div
                key={index}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  index <= step ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">{currentStep.content}</div>

        {/* Footer */}
        <div className="p-6 border-t border-border flex items-center justify-between">
          <button
            onClick={onSkip}
            className="px-4 py-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            Skip for now
          </button>

          <div className="flex items-center space-x-2">
            {step > 0 && (
              <button
                onClick={() => setStep(step - 1)}
                className="px-4 py-2 hover:bg-accent rounded-lg transition-colors"
              >
                Back
              </button>
            )}
            <button
              onClick={() => {
                if (step < steps.length - 1) {
                  setStep(step + 1)
                } else {
                  onComplete()
                }
              }}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors flex items-center space-x-2"
            >
              <span>{step < steps.length - 1 ? 'Next' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
