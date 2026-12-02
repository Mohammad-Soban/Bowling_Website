import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets'
import type { Server, Socket } from 'socket.io'

@WebSocketGateway({ cors: { origin: '*' } })
export class ConfirmationGateway {
  @WebSocketServer()
  server!: Server

  @SubscribeMessage('captain:subscribe')
  handleCaptainSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { matchId: string },
  ) {
    if (payload?.matchId) {
      client.join(`confirm:${payload.matchId}`)
    }
    return { subscribed: payload?.matchId ?? null }
  }

  emitConfirmationPrompt(matchId: string, payload: { matchId: string; otpHint?: string }) {
    if (!this.server) return
    this.server.to(`confirm:${matchId}`).emit('match:confirmation-requested', payload)
    this.server.emit('match:confirmation-requested', payload)
  }

  emitMatchConfirmed(matchId: string, payload: unknown) {
    if (!this.server) return
    this.server.to(`confirm:${matchId}`).emit('match:confirmed', payload)
    this.server.emit('match:confirmed', payload)
  }
}
