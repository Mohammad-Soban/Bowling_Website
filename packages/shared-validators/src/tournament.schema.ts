import { z } from 'zod'
import { TournamentFormat } from '@repo/shared-types'

export const createTournamentSchema = z.object({
  title: z.string().trim().min(3).max(160),
  alleyId: z.string().min(1),
  assignedScorekeeperId: z.string().optional().nullable(),
  format: z.enum([TournamentFormat.ROUND_ROBIN, TournamentFormat.GROUP_STAGE]),
  isCumulativeScoring: z.boolean().default(true),
  teams: z
    .array(
      z.object({
        teamName: z.string().trim().min(2).max(80),
        squadId: z.string().optional().nullable(),
        groupName: z.string().trim().max(24).optional().nullable(),
      }),
    )
    .min(2)
    .max(32),
})

export const recordRoundScoreSchema = z.object({
  tournamentTeamId: z.string().min(1),
  roundNumber: z.number().int().min(1),
  roundScore: z.number().int().min(0).max(3000),
})

export const adjustPointsSchema = z.object({
  tournamentTeamId: z.string().min(1),
  roundNumber: z.number().int().min(1),
  penaltyOrBonusPoints: z.number().int().min(-500).max(500),
  adjustmentReason: z.string().trim().min(3).max(200),
})

export const advanceRoundSchema = z.object({
  advanceTopN: z.number().int().min(1).max(32).optional(),
  markAsFinal: z.boolean().default(false),
})

export const convertFormatSchema = z.object({
  atRound: z.number().int().min(1).optional(),
})
