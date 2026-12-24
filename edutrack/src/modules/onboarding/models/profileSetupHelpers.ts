import type { AuthUser } from '@/modules/auth/models/AuthUser'
import type { ProfileSetupUser } from '@/modules/account/models/account.types'
import { validateUsernameFormat } from '@/modules/account/models/accountValidation'
import type { InterfaceLanguage } from '@/modules/i18n/models/i18n.types'

export interface UsernameCheckOutcome {
  normalized: string
  available: boolean
  error?: string
  source: 'validation' | 'own' | 'cache' | 'api' | 'error'
}

export type UsernameAvailabilityFetcher = (
  normalizedUsername: string,
) => Promise<{ available: boolean; message?: string }>

export function createUsernameAvailabilityChecker() {
  const cache = new Map<string, { available: boolean; error?: string }>()
  const inFlight = new Map<string, Promise<UsernameCheckOutcome>>()

  const check = async (params: {
    candidate: string
    ownUsername?: string
    language: InterfaceLanguage
    fetcher: UsernameAvailabilityFetcher
    defaultTakenMessage: string
    extractErrorMessage: (err: unknown) => string
  }): Promise<UsernameCheckOutcome> => {
    const {
      candidate,
      ownUsername,
      language,
      fetcher,
      defaultTakenMessage,
      extractErrorMessage,
    } = params

    const normalized = candidate.trim().toLowerCase()
    if (ownUsername && candidate === ownUsername) {
      return { normalized, available: true, source: 'own' }
    }
    const formatError = validateUsernameFormat(candidate, language)
    if (formatError) {
      return {
        normalized,
        available: false,
        error: formatError,
        source: 'validation',
      }
    }

    if (ownUsername && normalized === ownUsername.trim().toLowerCase()) {
      return {
        normalized,
        available: true,
        source: 'own',
      }
    }

    const cached = cache.get(normalized)
    if (cached) {
      return {
        normalized,
        available: cached.available,
        ...(cached.error ? { error: cached.error } : {}),
        source: 'cache',
      }
    }

    const existingPromise = inFlight.get(normalized)
    if (existingPromise) {
      return existingPromise
    }

    const requestPromise = (async (): Promise<UsernameCheckOutcome> => {
      try {
        const res = await fetcher(normalized)
        if (res.available) {
          cache.set(normalized, { available: true })
          return {
            normalized,
            available: true,
            source: 'api',
          }
        }

        const takenError = res.message || defaultTakenMessage
        cache.set(normalized, { available: false, error: takenError })
        return {
          normalized,
          available: false,
          error: takenError,
          source: 'api',
        }
      } catch (err) {
        return {
          normalized,
          available: false,
          error: extractErrorMessage(err),
          source: 'error',
        }
      } finally {
        inFlight.delete(normalized)
      }
    })()

    inFlight.set(normalized, requestPromise)
    return requestPromise
  }

  return { check }
}

export function mergeProfileSetupUser(currentUser: AuthUser, setupUser: ProfileSetupUser): AuthUser {
  return {
    ...currentUser,
    id: setupUser.id,
    fullName: setupUser.fullName,
    username: setupUser.username,
    userType: setupUser.userType,
    organization: setupUser.organization,
    fieldOfStudy: setupUser.fieldOfStudy,
    profileCompleted: setupUser.profileCompleted,
  }
}
