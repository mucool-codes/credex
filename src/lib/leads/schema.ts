import { z } from "zod";

export const SPEND_BANDS = ["under_1k", "1k_5k", "5k_20k", "20k_100k", "over_100k", "not_sure"] as const;
export const SPEND_BAND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_1k: "Under $1,000 / month",
  "1k_5k": "$1,000 – $5,000 / month",
  "5k_20k": "$5,000 – $20,000 / month",
  "20k_100k": "$20,000 – $100,000 / month",
  over_100k: "Over $100,000 / month",
  not_sure: "Not sure",
};

/** Hard maximum lengths, enforced on the server. The form's maxLength attributes only mirror them. */
export const LEAD_LIMITS = { email: 254, company: 100, role: 100 } as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

/** Strict: unknown keys are rejected. `website` is a honeypot, humans leave it empty. */
export const leadSchema = z
  .object({
    email: z.string().trim().max(LEAD_LIMITS.email).pipe(z.email()),
    company: optionalText(LEAD_LIMITS.company),
    role: optionalText(LEAD_LIMITS.role),
    spendBand: z.enum(SPEND_BANDS).optional(),
    reportId: z
      .string()
      .regex(/^[A-Za-z0-9_-]{6,32}$/)
      .optional(),
    wantsPriceAlerts: z.boolean().optional(),
    website: z.string().max(200).optional(),
  })
  .strict();

export type LeadInput = z.infer<typeof leadSchema>;
