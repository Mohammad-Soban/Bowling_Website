import { z } from 'zod'
import { AlleyAddonCategory } from '@repo/shared-types'
import { indianPhoneSchema } from './auth.schema'

export const selectedAddonSchema = z.object({
  addonId: z.string().min(1),
  quantity: z.number().int().min(1).max(20),
  shoeSize: z.string().trim().max(12).optional(),
})

export const createBookingSchema = z.object({
  alleyId: z.string().min(1),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format'),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM time format'),
  durationHours: z.number().int().min(1).max(6),
  selectedLanes: z.array(z.number().int().min(1).max(64)).min(1).max(6),
  playerCount: z.number().int().min(1).max(10),
  selectedAddons: z.array(selectedAddonSchema).default([]),
  isSplitPayment: z.boolean().default(false),
})

export const createSplitLinksSchema = z.object({
  participants: z
    .array(
      z.object({
        payerName: z.string().trim().min(2).max(100),
        payerPhone: indianPhoneSchema,
      }),
    )
    .min(2)
    .max(10),
})

export const blockLanesSchema = z.object({
  laneNumbers: z.array(z.number().int().min(1).max(64)).min(1),
  blockDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  reason: z.string().trim().min(2).max(140),
})

export const verifyQrSchema = z.object({
  qrTicketCode: z.string().trim().min(4).max(80),
})

export const createPricingRuleSchema = z.object({
  ruleName: z.string().trim().min(2).max(100),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).min(1),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  discountedHourlyRate: z.number().positive(),
  isActive: z.boolean().default(true),
})

export const partnerLeadSchema = z.object({
  alleyName: z.string().trim().min(2).max(160),
  city: z.string().trim().min(2).max(80),
  laneCount: z.number().int().min(1).max(100),
  contactName: z.string().trim().min(2).max(120),
  contactPhone: indianPhoneSchema,
  contactEmail: z.string().email().optional().or(z.literal('')),
})

export const createAddonSchema = z.object({
  category: z.enum([AlleyAddonCategory.SHOE_RENTAL, AlleyAddonCategory.FOOD_COMBO]),
  name: z.string().trim().min(2).max(120),
  price: z.number().nonnegative(),
  metadata: z.record(z.unknown()).default({}),
})
