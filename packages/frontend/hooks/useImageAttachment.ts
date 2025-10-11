'use client'

import { useState, useCallback } from 'react'

export interface ImageAttachment {
  id: string
  file: File
  preview: string
  filename: string
  size: number
  mimeType: string
}

interface UseImageAttachmentReturn {
  images: ImageAttachment[]
  addImages: (files: FileList | File[]) => Promise<void>
  removeImage: (id: string) => void
  clearImages: () => void
  error: string | null
}

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
const MAX_IMAGES = 5
const SUPPORTED_FORMATS = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

export function useImageAttachment(): UseImageAttachmentReturn {
  const [images, setImages] = useState<ImageAttachment[]>([])
  const [error, setError] = useState<string | null>(null)

  // Validate image file
  const validateImage = useCallback((file: File): string | null => {
    if (!SUPPORTED_FORMATS.includes(file.type)) {
      return `Unsupported format. Please use: JPEG, PNG, GIF, or WebP`
    }

    if (file.size > MAX_FILE_SIZE) {
      return `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB`
    }

    return null
  }, [])

  // Compress image if needed
  const compressImage = useCallback(async (file: File): Promise<File> => {
    // If file is small enough, return as is
    if (file.size <= 2 * 1024 * 1024) {
      return file
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      
      reader.onload = (e) => {
        const img = new Image()
        img.src = e.target?.result as string
        
        img.onload = () => {
          const canvas = document.createElement('canvas')
          let width = img.width
          let height = img.height
          
          // Calculate new dimensions (max 1920px)
          const maxDimension = 1920
          if (width > height && width > maxDimension) {
            height = (height * maxDimension) / width
            width = maxDimension
          } else if (height > maxDimension) {
            width = (width * maxDimension) / height
            height = maxDimension
          }
          
          canvas.width = width
          canvas.height = height
          
          const ctx = canvas.getContext('2d')
          ctx?.drawImage(img, 0, 0, width, height)
          
          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressedFile = new File([blob], file.name, {
                  type: file.type,
                  lastModified: Date.now(),
                })
                resolve(compressedFile)
              } else {
                reject(new Error('Failed to compress image'))
              }
            },
            file.type,
            0.85 // Quality
          )
        }
        
        img.onerror = () => reject(new Error('Failed to load image'))
      }
      
      reader.onerror = () => reject(new Error('Failed to read file'))
    })
  }, [])

  // Add images
  const addImages = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files)
    
    // Check total count
    if (images.length + fileArray.length > MAX_IMAGES) {
      setError(`Maximum ${MAX_IMAGES} images allowed per message`)
      return
    }

    setError(null)

    for (const file of fileArray) {
      // Validate
      const validationError = validateImage(file)
      if (validationError) {
        setError(validationError)
        continue
      }

      try {
        // Compress if needed
        const processedFile = await compressImage(file)
        
        // Create preview
        const preview = URL.createObjectURL(processedFile)
        
        const attachment: ImageAttachment = {
          id: `${Date.now()}-${Math.random()}`,
          file: processedFile,
          preview,
          filename: file.name,
          size: processedFile.size,
          mimeType: file.type,
        }

        setImages(prev => [...prev, attachment])
      } catch (err) {
        console.error('Failed to process image:', err)
        setError('Failed to process image')
      }
    }
  }, [images.length, validateImage, compressImage])

  // Remove image
  const removeImage = useCallback((id: string) => {
    setImages(prev => {
      const image = prev.find(img => img.id === id)
      if (image) {
        URL.revokeObjectURL(image.preview)
      }
      return prev.filter(img => img.id !== id)
    })
    setError(null)
  }, [])

  // Clear all images
  const clearImages = useCallback(() => {
    images.forEach(img => URL.revokeObjectURL(img.preview))
    setImages([])
    setError(null)
  }, [images])

  return {
    images,
    addImages,
    removeImage,
    clearImages,
    error,
  }
}
