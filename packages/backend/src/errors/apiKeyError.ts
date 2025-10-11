/**
 * API Key Error Types and Custom Error Class
 */

export enum APIKeyErrorType {
  INVALID_FORMAT = 'INVALID_FORMAT',
  STORAGE_UNAVAILABLE = 'STORAGE_UNAVAILABLE',
  ENCRYPTION_FAILED = 'ENCRYPTION_FAILED',
  DECRYPTION_FAILED = 'DECRYPTION_FAILED',
  KEY_NOT_FOUND = 'KEY_NOT_FOUND',
  VALIDATION_FAILED = 'VALIDATION_FAILED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  RATE_LIMITED = 'RATE_LIMITED',
  INSUFFICIENT_CREDITS = 'INSUFFICIENT_CREDITS',
  PROVIDER_NOT_SUPPORTED = 'PROVIDER_NOT_SUPPORTED',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export class APIKeyError extends Error {
  public type: APIKeyErrorType
  public details?: any
  public recoverable: boolean

  constructor(type: APIKeyErrorType, message: string, details?: any, recoverable: boolean = true) {
    super(message)
    this.name = 'APIKeyError'
    this.type = type
    this.details = details
    this.recoverable = recoverable

    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, APIKeyError)
    }
  }

  /**
   * Get user-friendly error message
   */
  getUserMessage(): string {
    switch (this.type) {
      case APIKeyErrorType.INVALID_FORMAT:
        return 'The API key format is invalid. Please check and try again.'
      case APIKeyErrorType.STORAGE_UNAVAILABLE:
        return 'Secure storage is not available. Please check your system settings.'
      case APIKeyErrorType.ENCRYPTION_FAILED:
        return 'Failed to encrypt API key. Please try again.'
      case APIKeyErrorType.DECRYPTION_FAILED:
        return 'Failed to decrypt API key. The key may be corrupted.'
      case APIKeyErrorType.KEY_NOT_FOUND:
        return 'API key not found. Please add your API key in settings.'
      case APIKeyErrorType.VALIDATION_FAILED:
        return 'API key validation failed. Please verify your key.'
      case APIKeyErrorType.NETWORK_ERROR:
        return 'Network error. Please check your internet connection.'
      case APIKeyErrorType.UNAUTHORIZED:
        return 'Invalid API key. Please verify your credentials.'
      case APIKeyErrorType.RATE_LIMITED:
        return 'Rate limit exceeded. Please try again later.'
      case APIKeyErrorType.INSUFFICIENT_CREDITS:
        return 'Insufficient credits. Please check your account balance.'
      case APIKeyErrorType.PROVIDER_NOT_SUPPORTED:
        return 'This AI provider is not supported.'
      default:
        return this.message || 'An unknown error occurred.'
    }
  }

  /**
   * Get recovery suggestions
   */
  getRecoverySuggestions(): string[] {
    switch (this.type) {
      case APIKeyErrorType.INVALID_FORMAT:
        return [
          'Check that you copied the entire API key',
          'Verify the key format matches the provider requirements',
          'Get a new API key from the provider dashboard',
        ]
      case APIKeyErrorType.STORAGE_UNAVAILABLE:
        return [
          'Check your system keychain/credential manager settings',
          'Restart the application',
          'Contact support if the issue persists',
        ]
      case APIKeyErrorType.KEY_NOT_FOUND:
        return [
          'Add your API key in the settings page',
          'Verify you have configured the correct provider',
        ]
      case APIKeyErrorType.UNAUTHORIZED:
        return [
          'Verify your API key is correct',
          'Check if the key has been revoked',
          'Generate a new API key from the provider',
        ]
      case APIKeyErrorType.RATE_LIMITED:
        return [
          'Wait a few minutes before trying again',
          'Check your rate limits in the provider dashboard',
          'Consider upgrading your plan',
        ]
      case APIKeyErrorType.INSUFFICIENT_CREDITS:
        return [
          'Add credits to your account',
          'Check your billing information',
          'Visit the provider dashboard to manage your account',
        ]
      case APIKeyErrorType.NETWORK_ERROR:
        return [
          'Check your internet connection',
          'Try again in a few moments',
          'Check if the provider service is operational',
        ]
      default:
        return ['Try again', 'Contact support if the issue persists']
    }
  }

  /**
   * Convert to JSON for transmission
   */
  toJSON() {
    return {
      name: this.name,
      type: this.type,
      message: this.message,
      userMessage: this.getUserMessage(),
      suggestions: this.getRecoverySuggestions(),
      details: this.details,
      recoverable: this.recoverable,
    }
  }

  /**
   * Create error from HTTP response
   */
  static fromHTTPError(status: number, message?: string): APIKeyError {
    switch (status) {
      case 401:
        return new APIKeyError(APIKeyErrorType.UNAUTHORIZED, message || 'Unauthorized')
      case 429:
        return new APIKeyError(APIKeyErrorType.RATE_LIMITED, message || 'Rate limit exceeded')
      case 402:
        return new APIKeyError(
          APIKeyErrorType.INSUFFICIENT_CREDITS,
          message || 'Insufficient credits'
        )
      case 403:
        return new APIKeyError(APIKeyErrorType.UNAUTHORIZED, message || 'Forbidden')
      default:
        return new APIKeyError(APIKeyErrorType.UNKNOWN_ERROR, message || `HTTP ${status}`)
    }
  }
}
