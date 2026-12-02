import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets'
import type { Server, Socket } from 'socket.io'

@WebSocketGateway({ cors: { origin: '*' } })
export class LiveScoreGateway {
  @WebSocketServer()
  server!: Server

  @SubscribeMessage('match:join')
  handleJoinMatch(@ConnectedSocket() client: Socket, @MessageBody() payload: { matchId: string }) {
    if (payload?.matchId) {
      client.join(`match:${payload.matchId}`)
    }
    return { joined: payload?.matchId ?? null }
  }

  broadcastMatchUpdated(matchId: string, payload: unknown) {
    if (!this.server) return
    this.server.to(`match:${matchId}`).emit('match:updated', payload)
    this.server.emit('feed:match-updated', payload)
  }

  broadcastKingOfAlley(alleyId: string, payload: unknown) {
    if (!this.server) return
    this.server.emit('alley:king-updated', { alleyId, ...((payload as object) ?? {}) })
  }
}
