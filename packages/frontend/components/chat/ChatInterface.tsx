'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Send, Mic, MicOff, Paperclip, Bot, User, Loader2, X, AlertCircle, Plus } from 'lucide-react'
import { useImageAttachment } from '@/hooks/useImageAttachment'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { chatService } from '@/lib/chatService'
import type { Message, Provider } from '@/types/chat'
import Link from 'next/link'

export function ChatInterface() {
  // State
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [providers, setProviders] = useState<Provider[]>([])
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null)
  const [showProviderSelect, setShowProviderSelect] = useState(false)
  
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Image attachments
  const {
    images,
    addImages,
    removeImage,
    clearImages,
    error: imageError,
  } = useImageAttachment()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Load providers on mount
  useEffect(() => {
    loadProviders()
  }, [])

  // Load available providers
  const loadProviders = async () => {
    if (!chatService.isAvailable()) {
      return
    }

    try {
      const availableProviders = await chatService.getAvailableProviders()
      setProviders(availableProviders)
      
      // Auto-select first configured provider
      const configured = availableProviders.find(p => p.configured)
      if (configured) {
        setSelectedProvider(configured.id)
      }
    } catch (error) {
      console.error('Failed to load providers:', error)
    }
  }

  // Load messages for current conversation
  const loadMessages = async (conversationId: string) => {
    setIsLoading(true)
    setError(null)
    
    try {
      const loadedMessages = await chatService.getMessages(conversationId)
      setMessages(loadedMessages)
    } catch (error: any) {
      console.error('Failed to load messages:', error)
      setError(error.message)
    } finally {
      setIsLoading(false)
    }
  }

  // Create new conversation
  const handleNewConversation = async () => {
    if (!selectedProvider) {
      setShowProviderSelect(true)
      return
    }

    try {
      const conversationId = await chatService.createConversation({
        title: 'New Conversation',
        provider: selectedProvider
      })
      
      setCurrentConversationId(conversationId)
      setMessages([])
      setMessage('')
      clearImages()
    } catch (error: any) {
      console.error('Failed to create conversation:', error)
      setError(error.message)
    }
  }

  // Send message
  const handleSendMessage = async () => {
    if ((!message.trim() && images.length === 0) || isSending) return

    // Create conversation if needed
    if (!currentConversationId) {
      await handleNewConversation()
      if (!currentConversationId) return
    }

    setIsSending(true)
    setError(null)

    try {
      const response = await chatService.sendMessage({
        conversationId: currentConversationId!,
        content: message,
        images: images.map(img => ({
          id: img.id,
          url: img.preview,
          filename: img.filename,
          size: img.size
        }))
      })

      // Reload messages to show the new ones
      await loadMessages(currentConversationId!)
      
      setMessage('')
      clearImages()
    } catch (error: any) {
      console.error('Failed to send message:', error)
      setError(error.message)
    } finally {
      setIsSending(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      await addImages(files)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Check if chat storage is available
  if (!chatService.isAvailable()) {
    return (
      <div className="flex items-center justify-center h-full p-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Chat storage is only available in the desktop app.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  // Check if providers are configured
  const hasConfiguredProvider = providers.some(p => p.configured)
  if (!hasConfiguredProvider && providers.length > 0) {
    return (
      <div className="flex items-center justify-center h-full p-6">
        <div className="text-center max-w-md">
          <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">No API Keys Configured</h3>
          <p className="text-muted-foreground mb-4">
            Please configure at least one AI provider API key to start chatting.
          </p>
          <Link href="/api-keys">
            <Button>Configure API Keys</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-auto p-6 space-y-4">
        {!currentConversationId ? (
          <div className="text-center py-12 animate-in fade-in">
            <Bot className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Welcome to Julie</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              Start a new conversation to chat with AI. Your conversations are encrypted and stored locally.
            </p>
            <Button onClick={handleNewConversation} size="lg">
              <Plus className="w-4 h-4 mr-2" />
              New Conversation
            </Button>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12">
            <Bot className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Send a message to start the conversation
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom`}
            >
              <div className={`max-w-[80%] p-4 rounded-lg ${
                msg.role === 'user' 
                  ? 'bg-primary text-primary-foreground' 
                  : 'bg-card border border-border'
              }`}>
                <div className="flex items-start space-x-3">
                  {msg.role === 'assistant' && (
                    <Bot className="w-5 h-5 flex-shrink-0 text-primary" />
                  )}
                  <div className="flex-1 space-y-2">
                    {/* Images */}
                    {msg.metadata?.images && msg.metadata.images.length > 0 && (
                      <div className={`grid gap-2 ${
                        msg.metadata.images.length === 1 ? 'grid-cols-1' :
                        msg.metadata.images.length === 2 ? 'grid-cols-2' :
                        'grid-cols-2'
                      }`}>
                        {msg.metadata.images.map((image: any) => (
                          <div
                            key={image.id}
                            className="relative rounded-lg overflow-hidden"
                          >
                            <img
                              src={image.url}
                              alt={image.filename}
                              className="w-full h-auto object-cover"
                              loading="lazy"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {/* Text */}
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    
                    <p className="text-xs opacity-70">
                      {new Date(msg.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                  {msg.role === 'user' && (
                    <User className="w-5 h-5 flex-shrink-0" />
                  )}
                </div>
              </div>
            </div>
          ))
        )}

        {isSending && (
          <div className="flex justify-start animate-in fade-in">
            <div className="p-4 bg-card border border-border rounded-lg">
              <div className="flex items-center space-x-3">
                <Bot className="w-5 h-5 text-primary" />
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-primary rounded-full animate-bounce" />
                  <div
                    className="w-2 h-2 bg-primary rounded-full animate-bounce"
                    style={{ animationDelay: '0.1s' }}
                  />
                  <div
                    className="w-2 h-2 bg-primary rounded-full animate-bounce"
                    style={{ animationDelay: '0.2s' }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-border space-y-3">
        {/* Error Messages */}
        {(error || imageError) && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error || imageError}</AlertDescription>
          </Alert>
        )}

        {/* Image Previews */}
        {images.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {images.map((image) => (
              <div
                key={image.id}
                className="relative group w-20 h-20 rounded-lg overflow-hidden border border-border"
              >
                <img
                  src={image.preview}
                  alt={image.filename}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => removeImage(image.id)}
                  className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label="Remove image"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Input Controls */}
        <div className="flex items-end space-x-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />
          
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 hover:bg-accent rounded-lg transition-colors"
            title="Attach images"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          
          <div className="flex-1">
            <textarea
              placeholder="Type your message..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isSending || !currentConversationId}
              className="w-full min-h-[60px] max-h-32 resize-none p-3 bg-muted/50 border-0 rounded-lg focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
              rows={2}
            />
          </div>
          
          <button
            onClick={handleSendMessage}
            disabled={(!message.trim() && images.length === 0) || isSending || !currentConversationId}
            className="p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
