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

const mealsShape = z.object({
  breakfast: z.string().optional(),
  lunch: z.string().optional(),
  dinner: z.string().optional(),
  snacks: z.string().optional(),
});

const mealPlanShape = z.object({
  breakfast: z.string().optional(),
  lunch: z.string().optional(),
  dinner: z.string().optional(),
});

export const dayEntrySchema = z.object({
  mood: moodSchema.optional(),
  energy: energySchema.optional(),
  whatHappened: z.string().optional(),
  gratefulFor: z.string().optional(),
  meals: mealsShape.optional(), // what was actually eaten today
  habits: z.record(z.string(), z.boolean()).optional(),
  todos: z.array(todoSchema).optional(),
  /** Plan for this day — set the night before, editable any time after. */
  schedulePlan: z.array(scheduleBlockSchema).optional(),
  /** What actually happened this day — logged at night, editable any time after. */
  scheduleActual: z.array(scheduleBlockSchema).optional(),
  mealPlan: mealPlanShape.optional(), // set the night before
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

/**
 * Not an account/login profile — a personal "about me" page: things that
 * don't change day to day but are nice to have written down somewhere.
 */
export const profileSchema = z.object({
  name: z.string().optional(),
  pronouns: z.string().optional(),
  tagline: z.string().optional(),
  aboutMe: z.string().optional(),
  likes: z.string().optional(),
  dislikes: z.string().optional(),
  updatedAt: z.string(),
});

/** The journal's decorative title/cover page — a polaroid photo and a title. */
export const coverSchema = z.object({
  title: z.string().optional(),
  photoDataUrl: z.string().optional(),
  updatedAt: z.string(),
});

const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
const monthKey = z.string().regex(/^\d{4}-\d{2}$/, "Expected YYYY-MM");

export const financeEntrySchema = z.object({
  id: z.string(),
  date: dayKey,
  amount: z.number().positive(),
  category: z.string().min(1),
  note: z.string().optional(),
});

export const financeMonthSchema = z.object({
  entries: z.array(financeEntrySchema),
  updatedAt: z.string(),
});

export const journalSchema = z.object({
  version: z.literal(1),
  settings: settingsSchema,
  profile: profileSchema,
  cover: coverSchema,
  habits: z.array(habitSchema),
  habitsUpdatedAt: z.string(),
  days: z.record(dayKey, dayEntrySchema),
  finance: z.record(monthKey, financeMonthSchema),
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
export type Profile = z.infer<typeof profileSchema>;
export type Cover = z.infer<typeof coverSchema>;
export type FinanceEntry = z.infer<typeof financeEntrySchema>;
export type FinanceMonth = z.infer<typeof financeMonthSchema>;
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
    profile: { updatedAt: now },
    cover: { updatedAt: now },
    habits: [
      { id: newId(), name: "Drinking cranberry juice", archived: false, createdAt: now },
      { id: newId(), name: "Laundry", archived: false, createdAt: now },
    ],
    habitsUpdatedAt: now,
    days: {},
    finance: {},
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
