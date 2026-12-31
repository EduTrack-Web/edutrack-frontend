import { API_ERROR_MESSAGES_EN } from '@/shared/api/apiErrorMessages'
import { readInterfaceLanguage } from '@/modules/i18n/services/languageStorage'
import { translate } from '@/modules/i18n/services/translator'
import { canRenewSession, markSessionRenewed, sessionRenewedAt } from '@/shared/api/sessionActivity'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
  ?? import.meta.env.VITE_API_URL
  ?? 'http://localhost:8888/api/v1'
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '')

export const formatAvatarUrl = (url?: string | null): string | undefined => {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url
  }
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`
}

let csrfToken: string | undefined

export type SessionRenewal = 'renewed' | 'rejected' | 'unavailable'
let renewalPromise: Promise<SessionRenewal> | null = null

export class ApiError extends Error {
  public readonly status: number
  public readonly code: string
  public readonly fieldErrors?: Readonly<Record<string, string>>

  public constructor(
    status: number,
    code: string,
    message: string,
    fieldErrors?: Readonly<Record<string, string>>,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors
  }
}

interface ErrorResponse {
  success: false
  code: string
  message: string
  fieldErrors?: Record<string, string>
}

interface CsrfResponse {
  success: true
  data: { csrfToken: string }
}

const localizedApiError = (status: number, body: { code: string; message: string; fieldErrors?: Record<string, string> }) => {
  if (readInterfaceLanguage() !== 'EN') return new ApiError(status, body.code, body.message, body.fieldErrors)
  const message = API_ERROR_MESSAGES_EN[body.code] ?? translate('EN', 'common.api.unknownError')
  const fieldErrors = body.fieldErrors
    && Object.fromEntries(Object.keys(body.fieldErrors).map((field) => [field, message]))
  return new ApiError(status, body.code, message, fieldErrors)
}

const isErrorResponse = (value: unknown): value is ErrorResponse => {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const candidate = value as Record<string, unknown>
  return candidate.success === false && typeof candidate.code === 'string' && typeof candidate.message === 'string'
}

const readBody = async (response: Response): Promise<unknown> => {
  const contentType = response.headers.get('content-type') ?? ''
  return contentType.includes('application/json') ? response.json() : undefined
}

const readCsrfCookie = (): string | undefined => {
  if (typeof document === 'undefined') return undefined
  const match = document.cookie.match(/(?:^|;\s*)edutrack_csrf=([^;]+)/)
  const rawValue = match?.[1]
  return rawValue ? decodeURIComponent(rawValue) : undefined
}

export const ensureCsrfToken = async (force = false): Promise<string> => {
  if (!force) {
    const cookieVal = readCsrfCookie()
    if (cookieVal) {
      csrfToken = cookieVal
      return cookieVal
    }
    if (csrfToken) return csrfToken
  }

  const response = await fetch(`${API_BASE_URL}/auth/csrf-token`, { credentials: 'include' })
  const body: unknown = await readBody(response)
  if (!response.ok || typeof body !== 'object' || body === null || !('data' in body)) {
    throw new ApiError(
      response.status,
      'CSRF_INITIALIZATION_FAILED',
      translate(readInterfaceLanguage(), 'common.api.csrfInitFailed'),
    )
  }
  csrfToken = (body as CsrfResponse).data.csrfToken
  return csrfToken
}

export const clearCsrfToken = (): void => {
  csrfToken = undefined
}

const patchSession = (token: string): Promise<Response> =>
  fetch(`${API_BASE_URL}/auth/sessions/current`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'x-csrf-token': token },
  })

const renewOnce = async (failedAt: number): Promise<SessionRenewal> => {
  if (sessionRenewedAt() >= failedAt) return 'renewed'
  try {
    let response = await patchSession(await ensureCsrfToken())
    if (response.status === 403) response = await patchSession(await ensureCsrfToken(true))
    if (response.ok) {
      markSessionRenewed()
      return 'renewed'
    }
    return response.status === 401 ? 'rejected' : 'unavailable'
  } catch {
    return 'unavailable'
  }
}

// The lock stops two tabs from rotating the same refresh token at once.
const runRenewal = (failedAt: number): Promise<SessionRenewal> => {
  if (!canRenewSession()) return Promise.resolve('rejected')
  return typeof navigator !== 'undefined' && navigator.locks
    ? navigator.locks.request('edutrack:renew-session', () => renewOnce(failedAt))
    : renewOnce(failedAt)
}

export const renewSession = (failedAt = Date.now() - 2_000): Promise<SessionRenewal> => {
  renewalPromise ??= runRenewal(failedAt)
    .then((result) => {
      if (result === 'rejected' && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('edutrack:session-expired'))
      }
      return result
    })
    .finally(() => { renewalPromise = null })
  return renewalPromise
}

// Logging out during a renewal would leave the new session behind.
export const waitForRenewal = async (): Promise<void> => { await renewalPromise }

const isAuthExempt = (path: string, method: string): boolean =>
  path === '/auth/sessions' ||
  (path === '/auth/sessions/current' && method !== 'GET') ||
  path.startsWith('/auth/registrations') ||
  path.startsWith('/auth/registration-verifications') ||
  path.startsWith('/auth/password-reset-requests') ||
  path.startsWith('/auth/password-resets')

const sendRequest = async (
  path: string,
  init?: RequestInit,
  isRetry = false,
): Promise<Response> => {
  const method = init?.method?.toUpperCase() ?? 'GET'
  const needsCsrf = !['GET', 'HEAD', 'OPTIONS'].includes(method)
  const token = needsCsrf ? await ensureCsrfToken() : undefined
  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData

  const sentAt = Date.now()
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init?.body === undefined || isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { 'x-csrf-token': token } : {}),
      ...init?.headers,
    },
  })

  if (response.status === 403 && needsCsrf && !isRetry) {
    const errorBody: unknown = await readBody(response.clone())
    if (
      isErrorResponse(errorBody) &&
      (errorBody.code === 'CSRF_TOKEN_MISSING' || errorBody.code === 'CSRF_TOKEN_INVALID')
    ) {
      await ensureCsrfToken(true)
      return sendRequest(path, init, true)
    }
  }

  if (response.status === 401 && !isAuthExempt(path, method) && !isRetry) {
    if (await renewSession(sentAt) === 'renewed') {
      return sendRequest(path, init, true)
    }
  }

  if (!response.ok) {
    const body: unknown = await readBody(response)
    if (isErrorResponse(body)) {
      throw localizedApiError(response.status, body)
    }

    throw new ApiError(
      response.status,
      'UNKNOWN_API_ERROR',
      translate(readInterfaceLanguage(), 'common.api.unknownError'),
    )
  }

  return response
}

export const request = async <T>(path: string, init?: RequestInit): Promise<T> =>
  (await readBody(await sendRequest(path, init))) as T

export const requestBlob = async (path: string): Promise<Blob> => (await sendRequest(path)).blob()
