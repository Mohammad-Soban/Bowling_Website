import { z } from 'zod'
import { ScoringMode } from '@repo/shared-types'
import { indianPhoneSchema } from './auth.schema'

export const frameSchema = z.object({
  firstRoll: z.number().int().min(0).max(10),
  secondRoll: z.number().int().min(0).max(10).optional(),
  thirdRoll: z.number().int().min(0).max(10).optional(),
})

export const matchPlayerInputSchema = z.object({
  userId: z.string().optional(),
  phoneNumber: indianPhoneSchema.optional(),
  fullName: z.string().trim().min(2).max(120),
  abbr: z.string().trim().min(2).max(4).transform((v) => v.toUpperCase()),
  teamIndex: z.number().int().min(0).max(7).optional(),
})

export const matchTeamInputSchema = z.object({
  squadId: z.string().optional().nullable(),
  teamName: z.string().trim().min(2).max(80),
})

export const createMatchSchema = z.object({
  alleyId: z.string().optional().nullable(),
  tournamentId: z.string().optional().nullable(),
  roundNumber: z.number().int().min(1).optional().nullable(),
  creatorLat: z.number().min(-90).max(90).optional().nullable(),
  creatorLng: z.number().min(-180).max(180).optional().nullable(),
  isTeamMatch: z.boolean().default(false),
  scoringMode: z.enum([ScoringMode.FRAME_BY_FRAME, ScoringMode.FINAL_TOTAL]),
  teams: z.array(matchTeamInputSchema).default([]),
  players: z.array(matchPlayerInputSchema).min(1).max(20),
})

export const updateParticipantScoreSchema = z.object({
  participantId: z.string().min(1),
  frameData: z.array(frameSchema).length(10).optional(),
  finalScore: z.number().int().min(0).max(300).optional(),
  strikesCount: z.number().int().min(0).max(12).optional(),
  sparesCount: z.number().int().min(0).max(11).optional(),
})

export const updateMatchScoresSchema = z.object({
  participants: z.array(updateParticipantScoreSchema).min(1),
  offlineScreenImageUrl: z.string().optional().nullable(),
  submitForConfirmation: z.boolean().default(false),
})

export const confirmMatchSchema = z.object({
  otp: z.string().trim().regex(/^\d{6}$/).optional(),
  confirmInApp: z.boolean().default(true),
})
