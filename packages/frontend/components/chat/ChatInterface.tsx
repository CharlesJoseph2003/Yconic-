'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Send, Mic, MicOff, Paperclip, Bot, User, Loader2, X, AlertCircle } from 'lucide-react'
import OpenAI from 'openai'
import { useApp } from '@/contexts/AppContext'
import { useImageAttachment } from '@/hooks/useImageAttachment'
import { Alert, AlertDescription } from '@/components/ui/alert'

// Lazy initialize OpenAI client only when needed
let openaiClient: OpenAI | null = null

const getOpenAIClient = () => {
  if (!openaiClient && process.env.NEXT_PUBLIC_OPENAI_API_KEY) {
    openaiClient = new OpenAI({
      apiKey: process.env.NEXT_PUBLIC_OPENAI_API_KEY,
      dangerouslyAllowBrowser: true,
    })
  }
  return openaiClient
}

export function ChatInterface() {
  const { tasks, addTask } = useApp()
  const [message, setMessage] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [recordingDuration, setRecordingDuration] = useState(0)
  const [voiceError, setVoiceError] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null)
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
  }, [tasks])

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current)
      }
    }
  }, [])

  const handleTranscription = async (chunks: Blob[]) => {
    if (chunks.length === 0) return

    const openai = getOpenAIClient()
    if (!openai) {
      setVoiceError('OpenAI API key not configured. Please add NEXT_PUBLIC_OPENAI_API_KEY to your environment variables.')
      return
    }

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
      setMessage(prev => prev + (prev ? ' ' : '') + transcription.text)
      setVoiceError(null)
    } catch (error) {
      console.error('Error transcribing audio:', error)
      setVoiceError('Failed to transcribe audio. Please try again.')
    } finally {
      setIsTyping(false)
    }
  }

  const handleStartRecording = async () => {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        setVoiceError(null)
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
          stream.getTracks().forEach(track => track.stop())
          // Clear timer
          if (recordingTimerRef.current) {
            clearInterval(recordingTimerRef.current)
            recordingTimerRef.current = null
          }
          setRecordingDuration(0)
        }

        mediaRecorder.start()
        setIsRecording(true)

        // Start duration timer
        recordingTimerRef.current = setInterval(() => {
          setRecordingDuration(prev => prev + 1)
        }, 1000)
      } catch (err) {
        console.error('Error accessing microphone:', err)
        setVoiceError('Could not access microphone. Please check permissions.')
      }
    } else {
      setVoiceError('Voice recording is not supported in this browser.')
    }
  }

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const handleCancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      // Stop without processing
      mediaRecorderRef.current.ondataavailable = null
      mediaRecorderRef.current.onstop = null
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      
      // Clear timer
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current)
        recordingTimerRef.current = null
      }
      setRecordingDuration(0)
    }
  }

  const handleMicClick = () => {
    if (isRecording) {
      handleStopRecording()
    } else {
      handleStartRecording()
    }
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      await addImages(files)
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSendMessage = async () => {
    if (!message.trim() && images.length === 0) return

    setIsTyping(true)

    try {
      // Create a new task with images
      const newTask = {
        id: Date.now().toString(),
        title: message || 'Image message',
        status: 'pending' as const,
        createdAt: new Date(),
        images: images.map(img => ({
          id: img.id,
          url: img.preview,
          filename: img.filename,
          size: img.size,
        })),
      }

      addTask(newTask)
      setMessage('')
      clearImages()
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

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + Shift + V for voice
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'V') {
        e.preventDefault()
        handleMicClick()
      }
      // Cmd/Ctrl + Shift + A for attachments
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'A') {
        e.preventDefault()
        fileInputRef.current?.click()
      }
      // Escape to cancel recording
      if (e.key === 'Escape' && isRecording) {
        e.preventDefault()
        handleCancelRecording()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isRecording])

  // Format duration
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="flex flex-col h-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-auto p-6 space-y-4">
        {tasks.length === 0 ? (
          <div className="text-center py-12 animate-in fade-in">
            <Bot className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Welcome to Julie</h3>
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
                    <div className="flex-1 space-y-2">
                      {/* Images */}
                      {task.images && task.images.length > 0 && (
                        <div className={`grid gap-2 ${
                          task.images.length === 1 ? 'grid-cols-1' :
                          task.images.length === 2 ? 'grid-cols-2' :
                          'grid-cols-2'
                        }`}>
                          {task.images.map((image: any) => (
                            <div
                              key={image.id}
                              className="relative rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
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
                      {task.title && <p>{task.title}</p>}

                      <p className="text-xs opacity-70">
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
      <div className="p-4 border-t border-border space-y-3">
        {/* Error Messages */}
        {(voiceError || imageError) && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{voiceError || imageError}</AlertDescription>
          </Alert>
        )}

        {/* Recording Indicator */}
        {isRecording && (
          <div className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-950 rounded-lg animate-in fade-in">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium text-red-700 dark:text-red-300">
                Recording {formatDuration(recordingDuration)}
              </span>
            </div>

            <button
              onClick={handleCancelRecording}
              className="text-sm text-red-700 dark:text-red-300 hover:underline"
            >
              Cancel (Esc)
            </button>
          </div>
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
                <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs p-1 truncate">
                  {image.filename}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Input Controls */}
        <div className="flex items-end space-x-2">
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            multiple
            onChange={handleFileSelect}
            className="hidden"
            aria-label="Attach images"
          />

          {/* Attachment button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 hover:bg-accent rounded-lg transition-colors"
            title="Attach images (Cmd/Ctrl + Shift + A)"
            aria-label="Attach images"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          {/* Text input */}
          <div className="flex-1">
            <textarea
              placeholder="Type your message or ask me to do something..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isRecording}
              className="w-full min-h-[60px] max-h-32 resize-none p-3 bg-muted/50 border-0 rounded-lg focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
              rows={2}
              aria-label="Message input"
            />
          </div>

          {/* Voice button */}
          <button
            onClick={handleMicClick}
            className={`p-2 rounded-lg transition-colors ${
              isRecording
                ? 'bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400 animate-pulse'
                : 'hover:bg-accent'
            }`}
            title={`${isRecording ? 'Stop' : 'Start'} recording (Cmd/Ctrl + Shift + V)`}
            aria-label={`${isRecording ? 'Stop' : 'Start'} voice recording`}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Send button */}
          <button
            onClick={handleSendMessage}
            disabled={(!message.trim() && images.length === 0) || isTyping}
            className="p-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            aria-label="Send message"
          >
            {isTyping ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Keyboard shortcuts hint */}
        <div className="text-xs text-muted-foreground text-center">
          Press <kbd className="px-1 py-0.5 bg-muted rounded">⌘/Ctrl + Shift + V</kbd> for voice,
          <kbd className="px-1 py-0.5 bg-muted rounded ml-1">⌘/Ctrl + Shift + A</kbd> for attachments
        </div>
      </div>
    </div>
  )
}
