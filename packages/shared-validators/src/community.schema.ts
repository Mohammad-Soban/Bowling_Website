import { z } from 'zod'
import { SubscriptionPlanTier } from '@repo/shared-types'

export const createCommunityPostSchema = z.object({
  content: z.string().trim().min(2).max(1000),
  mediaUrls: z.array(z.string()).max(4).default([]),
})

export const createScorekeeperBookingSchema = z.object({
  scorekeeperId: z.string().min(1),
  alleyId: z.string().min(1),
  tournamentId: z.string().optional().nullable(),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

export const reviewScorekeeperSchema = z.object({
  ratingGiven: z.number().int().min(1).max(5),
  reviewText: z.string().trim().min(2).max(500),
})

export const subscribePlusSchema = z.object({
  planTier: z.enum([SubscriptionPlanTier.INTRO_3M_100, SubscriptionPlanTier.REGULAR_3M_200]),
})
