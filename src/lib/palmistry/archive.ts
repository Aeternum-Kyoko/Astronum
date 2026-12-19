import { z } from "zod";
const text = z
  .string()
  .trim()
  .min(1)
  .max(3500)
  .refine((s) => !s.includes("data:image"));
export const reportSchema = z
  .object({
    hand: z.enum(["Left", "Right"]),
    dominant: z.enum(["Left", "Right", "Either"]),
    language: z.enum(["en", "hi"]),
    summary: text,
    sections: z
      .array(
        z
          .object({
            id: z.string().regex(/^[a-zA-Z0-9-]{1,50}$/),
            title: text,
            value: text,
            detail: text,
          })
          .strict(),
      )
      .min(1)
      .max(90),
  })
  .strict();
export type Report = z.infer<typeof reportSchema>;
export type Entry = { id: string; createdAt: string; data: Report };
