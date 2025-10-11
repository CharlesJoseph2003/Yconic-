/**
 * Secure Logger with API Key Sanitization
 */

import { sanitizeText, containsApiKey } from './validation'

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

class Logger {
  private minLevel: LogLevel = LogLevel.INFO

  setLevel(level: LogLevel) {
    this.minLevel = level
  }

  private shouldLog(level: LogLevel): boolean {
    const levels = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR]
    return levels.indexOf(level) >= levels.indexOf(this.minLevel)
  }

  private sanitize(message: string): string {
    // Check if message contains API keys
    if (containsApiKey(message)) {
      return sanitizeText(message)
    }
    return message
  }

  private formatMessage(level: LogLevel, message: string, data?: any): string {
    const timestamp = new Date().toISOString()
    let formatted = `[${timestamp}] [${level}] ${this.sanitize(message)}`

    if (data) {
      // Sanitize data object
      const sanitizedData = this.sanitizeObject(data)
      formatted += ` ${JSON.stringify(sanitizedData)}`
    }

    return formatted
  }

  private sanitizeObject(obj: any): any {
    if (typeof obj === 'string') {
      return this.sanitize(obj)
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.sanitizeObject(item))
    }

    if (obj && typeof obj === 'object') {
      const sanitized: any = {}
      for (const [key, value] of Object.entries(obj)) {
        // Skip keys that likely contain sensitive data
        if (
          key.toLowerCase().includes('key') ||
          key.toLowerCase().includes('token') ||
          key.toLowerCase().includes('secret') ||
          key.toLowerCase().includes('password')
        ) {
          sanitized[key] = '***REDACTED***'
        } else {
          sanitized[key] = this.sanitizeObject(value)
        }
      }
      return sanitized
    }

    return obj
  }

  debug(message: string, data?: any) {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.debug(this.formatMessage(LogLevel.DEBUG, message, data))
    }
  }

  info(message: string, data?: any) {
    if (this.shouldLog(LogLevel.INFO)) {
      console.info(this.formatMessage(LogLevel.INFO, message, data))
    }
  }

  warn(message: string, data?: any) {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn(this.formatMessage(LogLevel.WARN, message, data))
    }
  }

  error(message: string, error?: Error | any, data?: any) {
    if (this.shouldLog(LogLevel.ERROR)) {
      const errorData = error
        ? {
            message: error.message,
            stack: error.stack,
            ...data,
          }
        : data

      console.error(this.formatMessage(LogLevel.ERROR, message, errorData))
    }
  }
}

// Export singleton instance
export const logger = new Logger()

// Set log level based on environment
if (process.env.NODE_ENV === 'development') {
  logger.setLevel(LogLevel.DEBUG)
} else {
  logger.setLevel(LogLevel.INFO)
}
