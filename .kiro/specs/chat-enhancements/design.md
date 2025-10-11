# Design Document: Chat Interface Enhancements

## Overview

This design outlines the implementation of voice input and image attachment features for Julie's chat interface. The solution uses Web Speech API for voice transcription, HTML5 File API for image handling, and integrates with vision-capable AI models for image analysis.

## Architecture

### Component Structure

```
ChatInterface
├── MessageList
│   ├── MessageBubble
│   │   ├── TextContent
│   │   ├── ImageContent
│   │   └── VoiceIndicator
│   └── TypingIndicator
├── InputArea
│   ├── AttachmentPreview
│   ├── VoiceRecorder
│   ├── TextInput
│   └── ActionButtons
└── ImageViewer (Modal)
```

### Data Flow

1. **Voice Input Flow:**
   ```
   User clicks mic → Start recording → Capture audio → 
   Stop recording → Transcribe → Populate input → Send
   ```

2. **Image Upload Flow:**
   ```
   User clicks attach → Select file → Validate → Preview → 
   Compress (if needed) → Send with message → Display in chat
   ```

3. **AI Processing Flow:**
   ```
   Message + Image → Backend → AI Provider (Vision) → 
   Response → Display in chat
   ```

## Components

### 1. VoiceRecorder Component

**Purpose:** Handle voice recording and transcription

**State:**
- `isRecording: boolean`
- `audioLevel: number`
- `recordingDuration: number`
- `transcript: string`
- `error: string | null`

**Methods:**
- `startRecording()` - Initialize MediaRecorder
- `stopRecording()` - Stop and process audio
- `transcribeAudio()` - Convert speech to text
- `cancelRecording()` - Discard recording

**APIs Used:**
- Web Speech API (SpeechRecognition)
- MediaRecorder API
- Optional: OpenAI Whisper API for better accuracy

### 2. ImageAttachment Component

**Purpose:** Handle image selection, preview, and upload

**State:**
- `attachedImages: File[]`
- `previews: string[]`
- `uploadProgress: number`
- `error: string | null`

**Methods:**
- `selectImages()` - Open file picker
- `validateImage()` - Check format and size
- `compressImage()` - Reduce file size if needed
- `removeImage()` - Remove from attachments
- `uploadImages()` - Send to backend

**Supported Formats:**
- JPEG, PNG, GIF, WebP
- Max size: 10MB per image
- Max count: 5 images per message

### 3. MessageBubble Component

**Purpose:** Display messages with text, images, and metadata

**Props:**
- `message: Message`
- `isUser: boolean`
- `onImageClick: (url: string) => void`

**Features:**
- Responsive image grid
- Lazy loading for images
- Image zoom on click
- Copy text functionality

### 4. ImageViewer Component

**Purpose:** Full-screen image viewing

**Features:**
- Zoom in/out
- Pan
- Download
- Close with Escape key

## Data Models

### Message Interface

```typescript
interface Message {
  id: string
  content: string
  images?: ImageAttachment[]
  isVoice?: boolean
  sender: 'user' | 'assistant'
  timestamp: Date
  status: 'sending' | 'sent' | 'error'
}

interface ImageAttachment {
  id: string
  url: string
  filename: string
  size: number
  mimeType: string
  thumbnail?: string
}
```

## Backend Integration

### IPC Messages

**Send Message with Images:**
```typescript
{
  type: 'chat-message',
  payload: {
    text: string,
    images: Array<{
      data: Buffer,
      filename: string,
      mimeType: string
    }>
  }
}
```

**Voice Transcription:**
```typescript
{
  type: 'transcribe-audio',
  payload: {
    audio: Buffer,
    format: string
  }
}
```

### AI Provider Integration

**Vision-Capable Models:**
- OpenAI: GPT-4 Vision
- Anthropic: Claude 3 (Opus, Sonnet)
- Google: Gemini Pro Vision

**Request Format:**
```typescript
{
  model: 'gpt-4-vision-preview',
  messages: [{
    role: 'user',
    content: [
      { type: 'text', text: 'What's in this image?' },
      { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,...' } }
    ]
  }]
}
```

## UI/UX Design

### Voice Recording States

1. **Idle:** Microphone icon, gray
2. **Recording:** Pulsing red circle, timer, audio waveform
3. **Processing:** Loading spinner, "Transcribing..."
4. **Complete:** Text appears in input

### Image Attachment States

1. **No Attachments:** Paperclip icon
2. **Attached:** Preview thumbnails with X button
3. **Uploading:** Progress bar
4. **Sent:** Images in chat bubble

### Visual Indicators

- Recording: Red pulsing dot + timer
- Audio level: Animated waveform
- Image loading: Skeleton loader
- Upload progress: Linear progress bar

## Error Handling

### Voice Errors

1. **No Microphone Permission:**
   - Show: "Microphone access required"
   - Action: Link to browser settings

2. **Transcription Failed:**
   - Show: "Couldn't transcribe audio"
   - Action: Retry or type manually

3. **Browser Not Supported:**
   - Show: "Voice input not supported"
   - Action: Use text input

### Image Errors

1. **File Too Large:**
   - Show: "Image exceeds 10MB limit"
   - Action: Compress or choose smaller image

2. **Unsupported Format:**
   - Show: "Supported formats: JPEG, PNG, GIF, WebP"
   - Action: Convert or choose different image

3. **Upload Failed:**
   - Show: "Upload failed"
   - Action: Retry button

## Performance Considerations

### Image Optimization

- Compress images >2MB before upload
- Generate thumbnails for chat display
- Lazy load images in chat history
- Use WebP format when supported

### Voice Recording

- Limit recording to 2 minutes
- Use compressed audio format (Opus)
- Stream transcription for long recordings
- Cancel recording if inactive

### Memory Management

- Clean up blob URLs after use
- Limit chat history to last 100 messages
- Paginate older messages
- Clear audio buffers after transcription

## Security

### Image Upload

- Validate file types on client and server
- Scan for malicious content
- Sanitize filenames
- Use secure upload URLs

### Voice Recording

- Don't store audio unless needed
- Encrypt audio data in transit
- Clear audio buffers after use
- Respect user privacy settings

## Accessibility

### Keyboard Navigation

- Tab through all controls
- Space/Enter to activate buttons
- Escape to cancel recording/close modals
- Arrow keys for image navigation

### Screen Reader Support

- ARIA labels for all buttons
- Live regions for status updates
- Alt text for images
- Descriptive error messages

### Visual Accessibility

- High contrast mode support
- Focus indicators
- Color-blind friendly indicators
- Scalable UI elements

## Testing Strategy

### Unit Tests

- Voice recording start/stop
- Image validation
- File compression
- Error handling

### Integration Tests

- End-to-end voice message flow
- Image upload and display
- AI response with images
- Error recovery

### Manual Tests

- Test on different browsers
- Test with various image formats
- Test microphone permissions
- Test keyboard shortcuts
