import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Validates a returnTo URL to prevent open redirect attacks.
 * Allows only relative paths (starting with /) while blocking
 * protocol-relative URLs (//evil.com) and absolute URLs.
 */
export function safeReturnUrl(url: string | undefined | null, fallback: string): string {
  if (url && url.startsWith('/') && !url.startsWith('//')) return url
  return fallback
}
