export const timeZone = "America/Porto_Velho";
export const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export type ActivityCategory = { id: string; name: string; color: string };
export type Kind = "Rotina" | "Tarefa";
export type Activity = {
  id: string;
  title: string;
  description?: string;
  estimatedMinutes?: number;
  date: string;
  time: string;
  category: string;
  categoryId: string;
  categoryColor: string;
  kind: Kind;
  completed: boolean;
  routineId?: string;
  routineDays?: number[];
  routineTemplate?: { title: string; description?: string; estimatedMinutes?: number; time: string; categoryId: string };
  trackedSeconds?: number;
  timerStartedAt?: string;
};

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export const moneyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function dateKey(date: Date) {
  const parts = dateFormatter.formatToParts(date);
  return ["year", "month", "day"].map((type) =>
    parts.find((part) => part.type === type)?.value,
  ).join("-");
}

export function timeKey(date: Date) {
  return timeFormatter.format(date);
}

export function addDays(key: string, days: number) {
  const date = new Date(key + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekStart(key: string) {
  return addDays(key, -new Date(key + "T12:00:00Z").getUTCDay());
}

export function displayDate(key: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  }).format(new Date(key + "T12:00:00Z"));
}

export function getWeekProgress(activities: Activity[], start: string, kind: Kind | "Todas") {
  const end = addDays(start, 7);
  const selected = activities.filter(({ date, kind: activityKind }) =>
    date >= start && date < end && (kind === "Todas" || kind === activityKind),
  );
  const days = weekdays.map((label, index) => {
    const date = addDays(start, index);
    const scheduled = selected.filter((activity) => activity.date === date);
    const complete = scheduled.filter((activity) => activity.completed).length;
    return { label, date, planned: scheduled.length, complete };
  });

  return {
    days,
    selected,
    planned: selected.length,
    complete: days.reduce((sum, day) => sum + day.complete, 0),
  };
}

export function getUpcomingActivities(activities: Activity[], today: string, time: string) {
  return activities
    .filter((activity) => !activity.completed && activity.date === today && activity.time >= time)
    .sort((first, second) => first.time.localeCompare(second.time) || first.id.localeCompare(second.id));
}
