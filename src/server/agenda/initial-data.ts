import { goals, habits, habitTargets, users } from "../db/schema.ts";
import type { Db } from "../db/client.ts";

/** Lunes de la semana del 1 de enero de 2027. */
const FIRST_WEEK = "2026-12-28";

type NewGoal = Pick<typeof goals.$inferInsert, "area" | "name" | "metric" | "monthlyAmount">;
type NewHabit = Pick<typeof habits.$inferInsert, "name" | "kind" | "unit"> & {
  amount: number;
  goodDays?: number;
};

/** Metas y hábitos de ejemplo con los que empieza 2027. Después se cambian en Ajustes. */
const INITIAL: (NewGoal & { habits: NewHabit[] })[] = [
  {
    area: "fisico",
    name: "Entrenar cada semana",
    habits: [
      { name: "Musculación", kind: "times", amount: 3 },
      { name: "Cardio", kind: "times", amount: 4 },
    ],
  },
  {
    area: "fisico",
    name: "Comer bien",
    habits: [{ name: "Nutrición", kind: "rating", amount: 6, goodDays: 7 }],
  },
  { area: "fisico", name: "Seguir el peso", metric: "weight", habits: [] },
  {
    area: "aprendizaje",
    name: "Mejorar el inglés",
    habits: [{ name: "Inglés", kind: "quantity", unit: "min", amount: 150 }],
  },
  {
    area: "aprendizaje",
    name: "Aprender ciberseguridad",
    habits: [{ name: "Ciberseguridad", kind: "quantity", unit: "min", amount: 60 }],
  },
  {
    area: "proyectos",
    name: "Avanzar en mis proyectos",
    habits: [{ name: "Proyectos", kind: "quantity", unit: "min", amount: 120 }],
  },
  { area: "ahorro", name: "Ahorrar cada mes", metric: "savings", monthlyAmount: 200, habits: [] },
  { area: "ahorro", name: "Invertir en el ETF", metric: "invested", habits: [] },
  { area: "ahorro", name: "Controlar los gastos", metric: "spending", monthlyAmount: 400, habits: [] },
];

/** Carga las metas y los hábitos una sola vez. Si ya hay metas, no toca nada. */
export async function loadInitialData(db: Db): Promise<"created" | "exists" | "no-user"> {
  return db.transaction(async (tx) => {
    // Bloquea el usuario: dos ejecuciones a la vez no duplican los datos.
    const [user] = await tx.select({ id: users.id }).from(users).limit(1).for("update");
    if (!user) return "no-user";
    const existing = await tx.select({ id: goals.id }).from(goals).limit(1);
    if (existing.length > 0) return "exists";

    for (const { habits: goalHabits, ...goal } of INITIAL) {
      const [{ insertId: goalId }] = await tx
        .insert(goals)
        .values({ ...goal, userId: user.id, year: 2027 });
      for (const { amount, goodDays, ...habit } of goalHabits) {
        const [{ insertId: habitId }] = await tx.insert(habits).values({ ...habit, goalId });
        await tx.insert(habitTargets).values({ habitId, fromDay: FIRST_WEEK, amount, goodDays });
      }
    }
    return "created";
  });
}
