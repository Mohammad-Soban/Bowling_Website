'use client'

import { useEffect, useState } from 'react'
import { io, type Socket } from 'socket.io-client'

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000'

export function useSocket() {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    const client = io(WS_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    })

    client.on('connect', () => setConnected(true))
    client.on('disconnect', () => setConnected(false))
    setSocket(client)

    return () => {
      client.disconnect()
    }
  }, [])

  return { socket, connected }
}
