import * as Sentry from '@sentry/node';
import { nodeProfilingIntegration } from '@sentry/profiling-node';

export function initSentry() {
  if (!process.env.SENTRY_DSN) {
    console.warn('⚠️  Sentry DSN not configured. Error tracking disabled.');
    return;
  }

  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    
    // Performance Monitoring
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    
    // Profiling
    profilesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    integrations: [
      nodeProfilingIntegration(),
    ],
    
    // Release tracking
    release: process.env.APP_VERSION || '1.0.0',
    
    // Error filtering
    beforeSend(event, hint) {
      // Filter out expected errors
      const error = hint.originalException;
      
      if (error && typeof error === 'object') {
        const errorMessage = (error as Error).message || '';
        
        // Don't send validation errors
        if (errorMessage.includes('validation') || errorMessage.includes('ValidationError')) {
          return null;
        }
        
        // Don't send 404 errors
        if (errorMessage.includes('404') || errorMessage.includes('Not Found')) {
          return null;
        }
      }
      
      return event;
    },
    
    // Ignore specific errors
    ignoreErrors: [
      'ECONNREFUSED',
      'ENOTFOUND',
      'ETIMEDOUT',
      'AbortError',
      'CancelledError',
    ],
  });

  console.log('✅ Sentry error tracking initialized');
}
