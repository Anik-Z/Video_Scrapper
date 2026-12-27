import { z } from 'zod';
import { FORMAT_IDS } from './formats.js';

export const resolveRequestSchema = z.object({
  url: z.string().min(1).max(2048),
});

export const jobCreateRequestSchema = z.object({
  url: z.string().min(1).max(2048),
  format_id: z.enum(FORMAT_IDS),
  resolve_id: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
});

export const reportCreateSchema = z
  .object({
    report_type: z.enum(['copyright', 'abuse', 'privacy', 'other']),
    content_url: z.string().min(1).max(2048).url(),
    job_id: z.string().uuid().optional(),
    reporter: z.object({
      name: z.string().trim().min(1).max(200),
      email: z.string().trim().email().max(254),
      organization: z.string().trim().max(200).optional(),
      relationship: z.string().trim().max(100).optional(),
      address: z.string().trim().max(500).optional(),
    }),
    description: z.string().trim().min(10).max(5000),
    good_faith_statement: z.literal(true),
    accuracy_statement: z.literal(true),
    signature: z.string().trim().min(1).max(200),
  })
  .superRefine((value, ctx) => {
    // docs/09, section 3: copyright notices need these fields.
    if (value.report_type === 'copyright') {
      if (!value.reporter.address) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['reporter', 'address'],
          message: 'Postal address is required for copyright notices',
        });
      }
      if (!value.reporter.relationship) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['reporter', 'relationship'],
          message: 'Your relationship to the work is required for copyright notices',
        });
      }
    }
  });

export type ReportCreateInput = z.infer<typeof reportCreateSchema>;
