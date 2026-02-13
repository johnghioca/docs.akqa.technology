import { GITHUB_TOKEN } from './config';

/**
 * Sanitizes error messages by redacting the GitHub token
 * to prevent accidental exposure in logs
 */
export function sanitizeError(error: unknown): string {
  let errorMessage: string;

  if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === 'string') {
    errorMessage = error;
  } else {
    errorMessage = JSON.stringify(error);
  }

  // Replace all occurrences of the token with a placeholder
  if (GITHUB_TOKEN) {
    return errorMessage.replaceAll(GITHUB_TOKEN, '[REDACTED]');
  }
  return errorMessage;
}
