import type { Server as IOServer } from 'socket.io'

let io: IOServer | null = null

export function setIo(server: IOServer) {
  io = server
}

export function emitToJob(jobId: number, event: string, payload: unknown) {
  if (!io) return
  io.to(`job:${jobId}`).emit(event, payload)
}


