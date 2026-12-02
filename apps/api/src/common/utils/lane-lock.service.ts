import { Injectable } from '@nestjs/common'

interface LockEntry {
  ownerUserId: string
  expiresAt: number
}

/**
 * In-memory distributed lock simulator (5-minute TTL) mirroring Redis SETNX behavior.
 * Swap with Upstash/IORedis client in multi-node production.
 */
@Injectable()
export class LaneLockService {
  private readonly locks = new Map<string, LockEntry>()
  private readonly defaultTtlMs = 5 * 60 * 1000

  private buildKey(alleyId: string, date: string, startTime: string, laneNumber: number): string {
    return `lane-lock:${alleyId}:${date}:${startTime}:${laneNumber}`
  }

  private pruneExpired() {
    const now = Date.now()
    for (const [key, entry] of this.locks.entries()) {
      if (entry.expiresAt <= now) {
        this.locks.delete(key)
      }
    }
  }

  acquireLanes(
    alleyId: string,
    date: string,
    startTime: string,
    laneNumbers: number[],
    ownerUserId: string,
    ttlMs = this.defaultTtlMs,
  ): { acquired: boolean; conflictedLanes: number[] } {
    this.pruneExpired()
    const now = Date.now()
    const conflictedLanes: number[] = []

    for (const lane of laneNumbers) {
      const key = this.buildKey(alleyId, date, startTime, lane)
      const existing = this.locks.get(key)
      if (existing && existing.expiresAt > now && existing.ownerUserId !== ownerUserId) {
        conflictedLanes.push(lane)
      }
    }

    if (conflictedLanes.length > 0) {
      return { acquired: false, conflictedLanes }
    }

    for (const lane of laneNumbers) {
      const key = this.buildKey(alleyId, date, startTime, lane)
      this.locks.set(key, { ownerUserId, expiresAt: now + ttlMs })
    }

    return { acquired: true, conflictedLanes: [] }
  }

  releaseLanes(alleyId: string, date: string, startTime: string, laneNumbers: number[]): void {
    for (const lane of laneNumbers) {
      this.locks.delete(this.buildKey(alleyId, date, startTime, lane))
    }
  }

  getActiveLockedLanes(alleyId: string, date: string, startTime: string): number[] {
    this.pruneExpired()
    const prefix = `lane-lock:${alleyId}:${date}:${startTime}:`
    const lanes: number[] = []
    for (const key of this.locks.keys()) {
      if (key.startsWith(prefix)) {
        const lane = Number.parseInt(key.slice(prefix.length), 10)
        if (Number.isInteger(lane)) lanes.push(lane)
      }
    }
    return lanes
  }
}
