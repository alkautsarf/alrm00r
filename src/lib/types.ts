import { z } from "zod";

export const RecurrenceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("once"), date: z.string() }),
  z.object({ kind: z.literal("daily") }),
  z.object({ kind: z.literal("weekdays") }),
  z.object({ kind: z.literal("weekends") }),
  z.object({
    kind: z.literal("days"),
    weekdays: z.array(z.number().int().min(0).max(6)).min(1),
  }),
]);
export type Recurrence = z.infer<typeof RecurrenceSchema>;

export const ChallengeSchema = z.object({
  type: z.literal("words"),
  wordCount: z.number().int().min(1).max(200).default(10),
});
export type Challenge = z.infer<typeof ChallengeSchema>;

export const AlarmSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  hour: z.number().int().min(0).max(23),
  minute: z.number().int().min(0).max(59),
  recurrence: RecurrenceSchema,
  enabled: z.boolean().default(true),
  challenge: ChallengeSchema.default({ type: "words", wordCount: 10 }),
  sound: z.string().optional(),
  outputDevice: z.string().optional(),
  createdAt: z.string(),
});
export type Alarm = z.infer<typeof AlarmSchema>;

export const ConfigSchema = z.object({
  sound: z.string().default("fire-alarm"),
  outputDevice: z.string().default("MacBook Pro Speakers"),
  defaultChallenge: ChallengeSchema.default({ type: "words", wordCount: 25 }),
  forceVolume: z.boolean().default(true),
  volumeLevel: z.number().int().min(1).max(100).default(100),
});
export type Config = z.infer<typeof ConfigSchema>;

export const LogEventSchema = z.object({
  alarmId: z.string(),
  event: z.enum(["fire", "dismiss", "skip", "test"]),
  ts: z.string(),
  durationMs: z.number().int().optional(),
  note: z.string().optional(),
});
export type LogEvent = z.infer<typeof LogEventSchema>;

export const AlarmsFileSchema = z.object({
  version: z.literal(1),
  alarms: z.array(AlarmSchema),
});
export type AlarmsFile = z.infer<typeof AlarmsFileSchema>;
