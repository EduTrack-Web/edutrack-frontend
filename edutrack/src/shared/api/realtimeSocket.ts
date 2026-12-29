import { io, type Socket } from 'socket.io-client'

import { API_ORIGIN, renewSession } from '@/shared/api/httpClient'

const AUTH_ERRORS: ReadonlySet<string> = new Set(['AUTHENTICATION_REQUIRED', 'INVALID_ACCESS_TOKEN', 'UNAUTHORIZED'])
const RETRY_DELAYS_MS = [1_000, 3_000, 10_000, 30_000] as const

// Socket.IO never reconnects by itself after a rejected handshake or a server-side disconnect.
export const keepSocketAlive = <T extends Socket>(socket: T): T => {
  const open = socket.connect.bind(socket)
  const close = socket.disconnect.bind(socket)
  let isWanted = false
  let attempt = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const retry = (immediately = false) => {
    if (!isWanted) return
    const delay = immediately ? 0 : RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]
    attempt += 1
    clearTimeout(timer)
    timer = setTimeout(() => { if (isWanted) open() }, delay)
  }

  socket.on('connect', () => { attempt = 0 })
  socket.on('disconnect', (reason) => {
    if (reason === 'io server disconnect') retry()
  })
  socket.on('connect_error', (error) => {
    if (socket.active || !AUTH_ERRORS.has(error.message)) return
    void renewSession().then((result) => {
      if (result !== 'rejected') retry(result === 'renewed' && attempt === 0)
    })
  })

  socket.connect = () => {
    isWanted = true
    open()
    return socket
  }
  socket.disconnect = () => {
    isWanted = false
    clearTimeout(timer)
    close()
    return socket
  }
  return socket
}

export const createRealtimeSocket = (namespace = ''): Socket => keepSocketAlive(io(
  `${API_ORIGIN || window.location.origin}${namespace}`,
  {
    path: '/api/v1/socket.io',
    withCredentials: true,
    autoConnect: false,
    transports: ['websocket', 'polling'],
    tryAllTransports: true,
  },
))
