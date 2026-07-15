import { z } from "zod";

export const MOODS = ["rough", "okay", "good", "great", "amazing"] as const;
export const ENERGIES = ["drained", "low", "medium", "high"] as const;

export const moodSchema = z.enum(MOODS);
export const energySchema = z.enum(ENERGIES);

const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected HH:mm");

export const todoSchema = z.object({
  id: z.string(),
  text: z.string(),
  done: z.boolean(),
});

export const scheduleBlockSchema = z.object({
  id: z.string(),
  label: z.string(),
  start: timeString,
  end: timeString,
});

export const dayEntrySchema = z.object({
  mood: moodSchema.optional(),
  energy: energySchema.optional(),
  whatHappened: z.string().optional(),
  gratefulFor: z.string().optional(),
  meals: z
    .object({
      breakfast: z.string().optional(),
      lunch: z.string().optional(),
      dinner: z.string().optional(),
      snacks: z.string().optional(),
    })
    .optional(),
  habits: z.record(z.string(), z.boolean()).optional(),
  sleep: z
    .object({
      bedtime: z.string().optional(),
      wakeTime: z.string().optional(),
      morningFeeling: z.string().optional(),
    })
    .optional(),
  watchNotes: z.string().optional(),
  todos: z.array(todoSchema).optional(),
  schedule: z.array(scheduleBlockSchema).optional(),
  mealPlan: z
    .object({
      breakfast: z.string().optional(),
      lunch: z.string().optional(),
      dinner: z.string().optional(),
    })
    .optional(),
  notesForToday: z.string().optional(),
  updatedAt: z.string(),
});

export const habitSchema = z.object({
  id: z.string(),
  name: z.string(),
  archived: z.boolean(),
  createdAt: z.string(),
});

export const settingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
  updatedAt: z.string(),
});

const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");

export const journalSchema = z.object({
  version: z.literal(1),
  settings: settingsSchema,
  habits: z.array(habitSchema),
  habitsUpdatedAt: z.string(),
  days: z.record(dayKey, dayEntrySchema),
  // Reserved for future features — kept in schema, never rendered.
  sideQuests: z.array(z.unknown()),
  commonplace: z.array(z.unknown()),
  kitchenInventory: z.array(z.unknown()),
  monthlyReflections: z.record(z.string(), z.unknown()),
  goals: z.record(z.string(), z.unknown()),
});

export type Mood = z.infer<typeof moodSchema>;
export type Energy = z.infer<typeof energySchema>;
export type Todo = z.infer<typeof todoSchema>;
export type ScheduleBlock = z.infer<typeof scheduleBlockSchema>;
export type DayEntry = z.infer<typeof dayEntrySchema>;
export type Habit = z.infer<typeof habitSchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type Journal = z.infer<typeof journalSchema>;

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createSeedJournal(now = new Date().toISOString()): Journal {
  return {
    version: 1,
    settings: { theme: "system", updatedAt: now },
    habits: [
      { id: newId(), name: "Drinking cranberry juice", archived: false, createdAt: now },
      { id: newId(), name: "Laundry", archived: false, createdAt: now },
    ],
    habitsUpdatedAt: now,
    days: {},
    sideQuests: [],
    commonplace: [],
    kitchenInventory: [],
    monthlyReflections: {},
    goals: {},
  };
}

/** Parse + validate an unknown value as a Journal. Throws ZodError when invalid. */
export function parseJournal(value: unknown): Journal {
  return journalSchema.parse(value);
}

/** True when a day entry has any user-entered content (ignoring updatedAt). */
export function dayHasContent(entry: DayEntry | undefined): boolean {
  if (!entry) return false;
  const { updatedAt, ...rest } = entry;
  void updatedAt;
  return Object.entries(rest).some(([, v]) => {
    if (v === undefined) return false;
    if (typeof v === "string") return v.trim().length > 0;
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === "object" && v !== null) {
      return Object.values(v).some((inner) =>
        typeof inner === "string" ? inner.trim().length > 0 : inner !== undefined,
      );
    }
    return true;
  });
}
