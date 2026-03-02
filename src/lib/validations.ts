import { z } from 'zod';

// Leave Request Validation Schema
export const leaveRequestSchema = z.object({
  leaveType: z.enum(['full_day', 'multiple_days', 'specific_period'], {
    required_error: 'Zgjidhni llojin e lejes',
  }),
  startDate: z.date({
    required_error: 'Zgjidhni datën e fillimit',
  }),
  endDate: z.date().optional(),
  startPeriod: z.number().min(1).max(8).optional(),
  reason: z
    .string()
    .min(5, 'Arsyeja duhet të ketë të paktën 5 karaktere')
    .max(500, 'Arsyeja nuk mund të ketë më shumë se 500 karaktere')
    .trim(),
}).refine(
  (data) => {
    if (data.leaveType === 'multiple_days' && !data.endDate) {
      return false;
    }
    return true;
  },
  {
    message: 'Zgjidhni datën e mbarimit për leje shumë ditore',
    path: ['endDate'],
  }
).refine(
  (data) => {
    if (data.leaveType === 'multiple_days' && data.endDate && data.startDate > data.endDate) {
      return false;
    }
    return true;
  },
  {
    message: 'Data e mbarimit duhet të jetë pas datës së fillimit',
    path: ['endDate'],
  }
).refine(
  (data) => {
    if (data.leaveType === 'specific_period' && !data.startPeriod) {
      return false;
    }
    return true;
  },
  {
    message: 'Zgjidhni orën specifike',
    path: ['startPeriod'],
  }
);

export type LeaveRequestFormData = z.infer<typeof leaveRequestSchema>;

// Laboratory Booking Validation Schema
export const labBookingSchema = z.object({
  room_id: z.string().uuid('Zgjidhni laboratorin'),
  booking_date: z.string().min(1, 'Zgjidhni datën'),
  start_period: z.number().min(1, 'Periudha minimale është 1').max(8, 'Periudha maksimale është 8'),
  end_period: z.number().min(1, 'Periudha minimale është 1').max(8, 'Periudha maksimale është 8'),
  purpose: z
    .string()
    .min(5, 'Qëllimi duhet të ketë të paktën 5 karaktere')
    .max(200, 'Qëllimi nuk mund të ketë më shumë se 200 karaktere')
    .trim(),
}).refine(
  (data) => data.end_period >= data.start_period,
  {
    message: 'Ora e mbarimit duhet të jetë pas orës së fillimit',
    path: ['end_period'],
  }
);

export type LabBookingFormData = z.infer<typeof labBookingSchema>;

// Message Validation Schema
export const messageSchema = z.object({
  receiver_id: z.string().uuid('Zgjidhni marrësin'),
  subject: z
    .string()
    .min(2, 'Subjekti duhet të ketë të paktën 2 karaktere')
    .max(100, 'Subjekti nuk mund të ketë më shumë se 100 karaktere')
    .trim(),
  content: z
    .string()
    .min(5, 'Mesazhi duhet të ketë të paktën 5 karaktere')
    .max(2000, 'Mesazhi nuk mund të ketë më shumë se 2000 karaktere')
    .trim(),
});

export type MessageFormData = z.infer<typeof messageSchema>;

// Profile Update Validation Schema
export const profileSchema = z.object({
  full_name: z
    .string()
    .min(2, 'Emri duhet të ketë të paktën 2 karaktere')
    .max(100, 'Emri nuk mund të ketë më shumë se 100 karaktere')
    .trim(),
  email: z
    .string()
    .email('Email i pavlefshëm')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .regex(/^(\+355|0)?[0-9]{8,9}$/, 'Numri i telefonit i pavlefshëm')
    .optional()
    .or(z.literal('')),
  bio: z
    .string()
    .max(500, 'Bio nuk mund të ketë më shumë se 500 karaktere')
    .optional()
    .or(z.literal('')),
  department: z
    .string()
    .max(100, 'Departamenti nuk mund të ketë më shumë se 100 karaktere')
    .optional()
    .or(z.literal('')),
});

export type ProfileFormData = z.infer<typeof profileSchema>;

// Announcement Validation Schema
export const announcementSchema = z.object({
  title: z
    .string()
    .min(3, 'Titulli duhet të ketë të paktën 3 karaktere')
    .max(100, 'Titulli nuk mund të ketë më shumë se 100 karaktere')
    .trim(),
  content: z
    .string()
    .min(10, 'Përmbajtja duhet të ketë të paktën 10 karaktere')
    .max(1000, 'Përmbajtja nuk mund të ketë më shumë se 1000 karaktere')
    .trim(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']),
  expires_at: z.date().optional().nullable(),
});

export type AnnouncementFormData = z.infer<typeof announcementSchema>;
