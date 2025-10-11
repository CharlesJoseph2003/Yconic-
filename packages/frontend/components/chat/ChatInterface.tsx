'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Send, Mic, MicOff, Paperclip, Bot, User, Loader2, X, StopCircle, Volume2, VolumeX } from 'lucide-react'
import { useApp } from '@/contexts/AppContext'
import { apiClient } from '@/lib/api/client'
import { useToast } from '@/hooks/use-toast'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
})

export function ChatInterface() {
  const { userEmail, currentSessionId, setSessionId, chatHistory, addChatMessage, setChatHistory } = useApp()
  const { toast } = useToast()
  const router = useRouter()
  const [message, setMessage] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [isTTSEnabled, setIsTTSEnabled] = useState(true)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState<{ state: string; message?: string }>(
    {
      state: 'idle',
      message: 'Say "Hey Assistant" to wake the assistant.',
    },
  )
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const [audioChunks, setAudioChunks] = useState<Blob[]>([])
  const abortControllerRef = useRef<AbortController | null>(null)
  const currentAudioRef = useRef<HTMLAudioElement | null>(null)

  // Redirect to home if no user email
  useEffect(() => {
    if (!userEmail) {
      router.push('/')
    }
  }, [userEmail, router])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [chatHistory])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined
    }

    const voiceApi = window.electronAPI?.voice
    if (!voiceApi?.onTranscript) {
      return undefined
    }

    const unsubscribe = voiceApi.onTranscript((transcript) => {
      const text = transcript ?? ''
      setMessage(text)

      if (text.trim()) {
        void handleSendMessage(text)
      }
    })

    return () => {
      if (unsubscribe) {
        unsubscribe()
      }
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined
    }

    const voiceApi = window.electronAPI?.voice
    if (!voiceApi?.onStatus) {
      return undefined
    }

    const unsubscribe = voiceApi.onStatus((payload) => {
      if (!payload || !payload.state) {
        setVoiceStatus({ state: 'idle', message: 'Say "Hey Assistant" to wake the assistant.' })
        return
      }

      setVoiceStatus(payload)
    })

    return () => {
      if (unsubscribe) {
        unsubscribe()
      }
    }
  }, [])

  const resolvedVoiceStatus = (() => {
    const statusCatalog: Record<
      string,
      { label: string; indicatorClass: string }
    > = {
      calibrating: {
        label: 'Calibrating microphone...',
        indicatorClass: 'bg-amber-500 animate-pulse',
      },
      listening_for_wake: {
        label: 'Listening for wake word...',
        indicatorClass: 'bg-slate-400',
      },
      listening_for_command: {
        label: 'Listening for your command...',
        indicatorClass: 'bg-emerald-500 animate-pulse',
      },
      command_complete: {
        label: 'Voice command captured.',
        indicatorClass: 'bg-blue-500',
      },
    }

    const fallback = {
      label: 'Voice control ready.',
      indicatorClass: 'bg-slate-400',
    }

    const catalogEntry = statusCatalog[voiceStatus.state] ?? fallback

    return {
      label: voiceStatus.message ?? catalogEntry.label,
      indicatorClass: catalogEntry.indicatorClass,
    }
  })()

  const handleTranscription = async (chunks: Blob[]) => {
    if (chunks.length === 0) return

    setIsTyping(true)
    const audioBlob = new Blob(chunks, { type: 'audio/webm' })
    const audioFile = new File([audioBlob], 'audio.webm', {
      type: 'audio/webm',
    })

    try {
      const transcription = await openai.audio.transcriptions.create({
        file: audioFile,
        model: 'whisper-1',
      })
      setMessage(transcription.text)
    } catch (error) {
      console.error('Error transcribing audio:', error)
    } finally {
      setAudioChunks([])
      setIsTyping(false)
    }
  }

  const handleStartRecording = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const mediaRecorder = new MediaRecorder(stream)
        mediaRecorderRef.current = mediaRecorder
        
        const localAudioChunks: Blob[] = []
        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            localAudioChunks.push(event.data)
          }
        }
        
        mediaRecorder.onstop = () => {
          handleTranscription(localAudioChunks)
          // Stop all tracks on the stream
          stream.getTracks().forEach(track => track.stop());
        }
        
        mediaRecorder.start()
        setIsRecording(true)
      } catch (err) {
        console.error('Error accessing microphone:', err)
      }
    }
  }

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const handleMicClick = () => {
    if (isRecording) {
      handleStopRecording()
    } else {
      handleStartRecording()
    }
  }

  const speakText = async (text: string) => {
    if (!isTTSEnabled || !text) return

    try {
      setIsSpeaking(true)

      // Stop any currently playing audio
      if (currentAudioRef.current) {
        currentAudioRef.current.pause()
        currentAudioRef.current = null
      }

      // Call OpenAI TTS API
      const response = await openai.audio.speech.create({
        model: 'tts-1',
        voice: 'nova', // You can change to: alloy, echo, fable, onyx, nova, shimmer
        input: text,
      })

      // Convert response to blob and create audio URL
      const audioBlob = await response.blob()
      const audioUrl = URL.createObjectURL(audioBlob)

      // Create and play audio
      const audio = new Audio(audioUrl)
      currentAudioRef.current = audio

      audio.onended = () => {
        setIsSpeaking(false)
        URL.revokeObjectURL(audioUrl)
        currentAudioRef.current = null
      }

      audio.onerror = () => {
        setIsSpeaking(false)
        URL.revokeObjectURL(audioUrl)
        currentAudioRef.current = null
        console.error('Error playing audio')
      }

      await audio.play()
    } catch (error) {
      console.error('Error with TTS:', error)
      setIsSpeaking(false)
    }
  }

  const stopSpeaking = () => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause()
      currentAudioRef.current = null
      setIsSpeaking(false)
    }
  }

  const handleCancelRequest = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
      setIsTyping(false)

      // Add a cancelled message to chat
      const cancelledMessage = {
        role: 'assistant' as const,
        content: '🛑 Request cancelled by user.',
      }
      addChatMessage(cancelledMessage)

      toast({
        title: 'Request Cancelled',
        description: 'The query has been stopped.',
      })
    }
  }

  const handleSendMessage = async (overrideMessage?: string) => {
    const outgoing = typeof overrideMessage === 'string' ? overrideMessage : message

    if (!outgoing.trim() || !userEmail) return

    // Cancel any existing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // Create new abort controller for this request
    abortControllerRef.current = new AbortController()

    // Add user message to chat history immediately
    const userMessage = {
      role: 'user' as const,
      content: outgoing.trim(),
    }
    addChatMessage(userMessage)
    setMessage('')
    setIsTyping(true)

    try {
      // Send message to backend with abort signal
      const response = await apiClient.sendChatMessage({
        email: userEmail,
        session_id: currentSessionId || undefined,
        message: outgoing.trim(),
      }, abortControllerRef.current.signal)

      // Update session ID if new session
      if (!currentSessionId && response.session_id) {
        setSessionId(response.session_id)
      }

      // Add assistant response to chat history
      const assistantMessage = {
        role: 'assistant' as const,
        content: response.response,
      }
      addChatMessage(assistantMessage)

      // Speak the response if TTS is enabled
      await speakText(response.response)
    } catch (error: any) {
      // Check if the error was due to abort
      if (error.name === 'AbortError') {
        console.log('Request was cancelled')
        return
      }

      console.error('Failed to send message:', error)

      // Add error message to chat
      const errorMessage = {
        role: 'assistant' as const,
        content: `Error: ${error instanceof Error ? error.message : 'Failed to send message. Please try again.'}`,
      }
      addChatMessage(errorMessage)

      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to send message',
        variant: 'destructive',
      })
    } finally {
      setIsTyping(false)
      abortControllerRef.current = null
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Chat Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">AI Assistant Chat</h2>
          <p className="text-sm text-muted-foreground">
            Ask me anything or give me a task to complete
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              if (isSpeaking) {
                stopSpeaking()
              }
              setIsTTSEnabled(!isTTSEnabled)
            }}
            className={`p-2 rounded-lg transition-colors ${
              isTTSEnabled
                ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                : 'bg-muted hover:bg-accent'
            }`}
            title={isTTSEnabled ? 'Disable voice output' : 'Enable voice output'}
          >
            {isTTSEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>
          {chatHistory.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setChatHistory([])
                setSessionId(null)
                stopSpeaking()
              }}
            >
              New Chat
            </Button>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-auto p-4 space-y-4">
        {chatHistory.length === 0 ? (
          <div className="text-center py-12 animate-in fade-in">
            <Bot className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Welcome to Yconic AI Assistant</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              I can help you with Gmail, Calendar, Drive, Docs, Sheets, Tasks, and more!
              Connect your services in the Connectors page, then start chatting.
            </p>
          </div>
        ) : (
          chatHistory.map((msg, index) => (
            <div
              key={index}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom`}
            >
              {msg.role === 'user' ? (
                /* User Message */
                <div className="max-w-[80%] p-4 bg-primary text-primary-foreground rounded-lg">
                  <div className="flex items-start space-x-3">
                    <div className="flex-1">
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                    <User className="w-5 h-5 flex-shrink-0" />
                  </div>
                </div>
              ) : (
                /* AI Response */
                <div className="max-w-[80%] p-4 bg-card border border-border rounded-lg">
                  <div className="flex items-start space-x-3">
                    <Bot className="w-5 h-5 flex-shrink-0 text-primary" />
                    <div className="flex-1">
                      <p className="whitespace-pre-wrap text-foreground">{msg.content}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}

        {isTyping && (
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
      <div className="p-4 border-t border-border">
        <div className="flex items-end space-x-2">
          <button className="p-2 hover:bg-accent rounded-lg transition-colors">
            <Paperclip className="w-4 h-4" />
          </button>

          <div className="flex-1">
            <textarea
              placeholder="Type your message or ask me to do something..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full min-h-[60px] max-h-32 resize-none p-3 bg-muted/50 border-0 rounded-lg focus:outline-none focus:ring-1 focus:ring-ring"
              rows={2}
            />
          </div>

          <button
            onClick={handleMicClick}
            className={`p-2 rounded-lg transition-colors ${
              isRecording
                ? 'bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400 animate-pulse'
                : 'hover:bg-accent'
            }`}
          >
            {isRecording ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>

          {isTyping ? (
            <button
              onClick={handleCancelRequest}
              className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors animate-in fade-in"
              title="Cancel request"
            >
              <StopCircle className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                void handleSendMessage()
              }}
              disabled={!message.trim()}
              className="p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
