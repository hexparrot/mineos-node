import { io } from 'socket.io-client'

const sockets = new Map()

export function createSocket(namespace = '/') {
  const key = namespace === '/' ? 'root' : namespace

  if (!sockets.has(key)) {
    const target = namespace === '/' ? undefined : namespace
    sockets.set(
      key,
      io(target, {
        path: '/socket.io',
        transports: ['websocket'],
        autoConnect: true
      })
    )
  }

  return sockets.get(key)
}

export function createServerSocket(serverName) {
  return createSocket(`/${String(serverName).trim()}`)
}
