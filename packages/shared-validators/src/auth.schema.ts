import { z } from 'zod'

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91)?[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')

export const requestOtpSchema = z.object({
  phoneNumber: indianPhoneSchema,
})

export const verifyOtpSchema = z.object({
  phoneNumber: indianPhoneSchema,
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  fullName: z.string().trim().min(2).max(120).optional(),
  displayAbbr: z.string().trim().min(2).max(4).optional(),
})

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  displayAbbr: z.string().trim().min(2).max(4).optional(),
})

export const createSquadSchema = z.object({
  name: z.string().trim().min(2).max(80),
  logoUrl: z.string().trim().optional().nullable(),
  members: z
    .array(
      z.object({
        phoneNumber: indianPhoneSchema,
        fullName: z.string().trim().min(2).max(120),
        displayAbbr: z.string().trim().min(2).max(4).optional(),
      }),
    )
    .default([]),
})
