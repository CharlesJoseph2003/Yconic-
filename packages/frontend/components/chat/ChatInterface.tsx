'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Send, Mic, MicOff, Paperclip, Bot, User, Loader2 } from 'lucide-react'
import OpenAI from 'openai'
import { useApp } from '@/contexts/AppContext'

const openai = new OpenAI({
  apiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY,
  dangerouslyAllowBrowser: true,
})

export function ChatInterface() {
  const { tasks, addTask } = useApp()
  const [message, setMessage] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState<{ state: string; message?: string }>(
    {
      state: 'idle',
      message: 'Say "Hey Assistant" to wake the assistant.',
    },
  )
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const [audioChunks, setAudioChunks] = useState<Blob[]>([])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [tasks])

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

  const handleSendMessage = async (overrideMessage?: string) => {
    const outgoing = typeof overrideMessage === 'string' ? overrideMessage : message

    if (!outgoing.trim()) return

    setIsTyping(true)

    try {
      // Create a new task
      const newTask = {
        id: Date.now().toString(),
        title: outgoing,
        status: 'pending' as const,
        createdAt: new Date(),
      }

      addTask(newTask)
      setMessage('')
    } catch (error) {
      console.error('Failed to send message:', error)
    } finally {
      setIsTyping(false)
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
      <div className="p-4 border-b border-border">
        <h2 className="text-xl font-semibold">AI Assistant Chat</h2>
        <p className="text-sm text-muted-foreground">
          Ask me anything or give me a task to complete
        </p>
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-2">
          <span
            className={`inline-block h-2 w-2 rounded-full ${resolvedVoiceStatus.indicatorClass}`}
            aria-hidden="true"
          />
          <span>{resolvedVoiceStatus.label}</span>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-auto p-4 space-y-4">
        {tasks.length === 0 ? (
          <div className="text-center py-12 animate-in fade-in">
            <Bot className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Welcome to AI Assistant</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              I'm here to help you with various tasks. You can ask me questions,
              request actions, or connect to different services. What would you
              like to do?
            </p>
          </div>
        ) : (
          tasks.map((task) => (
            <div
              key={task.id}
              className="space-y-4 animate-in slide-in-from-bottom"
            >
              {/* User Message */}
              <div className="flex justify-end">
                <div className="max-w-[80%] p-4 bg-primary text-primary-foreground rounded-lg">
                  <div className="flex items-start space-x-3">
                    <div className="flex-1">
                      <p>{task.title}</p>
                      <p className="text-xs opacity-70 mt-2">
                        {new Date(task.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <User className="w-5 h-5 flex-shrink-0" />
                  </div>
                </div>
              </div>

              {/* AI Response */}
              <div className="flex justify-start">
                <div className="max-w-[80%] p-4 bg-card border border-border rounded-lg">
                  <div className="flex items-start space-x-3">
                    <Bot className="w-5 h-5 flex-shrink-0 text-primary" />
                    <div className="flex-1">
                      <span
                        className={`inline-block px-2 py-1 rounded text-xs mb-2 ${
                          task.status === 'completed'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : task.status === 'in-progress'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                        }`}
                      >
                        {task.status}
                      </span>
                      <p className="text-muted-foreground">
                        {task.status === 'pending'
                          ? 'Task received and queued'
                          : task.status === 'in-progress'
                            ? 'Working on your request...'
                            : 'Task completed successfully'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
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

          <button
            onClick={() => {
              void handleSendMessage()
            }}
            disabled={!message.trim() || isTyping}
            className="p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isTyping ? (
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
