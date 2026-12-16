export const timeZone = "America/Porto_Velho";
export const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export const categories = {
  Trabalho: "#bda8fa",
  Saúde: "#76deb8",
  Pessoal: "#f2bd91",
  Estudos: "#8da9f4",
};

export type Category = keyof typeof categories;
export type Kind = "Rotina" | "Tarefa";
export type Activity = {
  id: string;
  title: string;
  description?: string;
  estimatedMinutes?: number;
  date: string;
  time: string;
  category: Category;
  kind: Kind;
  completed: boolean;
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

export function makeExampleActivities(today: string, time: string): Activity[] {
  const currentWeek = weekStart(today);
  const [hours, minutes] = time.split(":").map(Number);
  const nowMinutes = hours * 60 + minutes;
  const todayExamples = [
    { title: "Revisar o planejamento", description: "Conferir as entregas e escolher as prioridades do dia.", estimatedMinutes: 20, category: "Trabalho", kind: "Rotina", time: "08:00" },
    { title: "Organizar as despesas", description: "Conferir os comprovantes e registrar os gastos do dia.", category: "Pessoal", kind: "Tarefa", time: "09:30" },
    { title: "Treino", description: "Fazer a sequência de exercícios planejada para hoje.", estimatedMinutes: 45, category: "Saúde", kind: "Rotina", time: "11:00" },
    { title: "Revisar as tarefas da semana", description: "Revisar o que falta e ajustar os prazos.", category: "Trabalho", kind: "Tarefa", time: "13:30" },
    { title: "Estudar React", description: "Revisar a documentação e praticar com um exemplo.", estimatedMinutes: 50, category: "Estudos", kind: "Rotina", time: "15:00" },
    { title: "Planejar o dia seguinte", description: "Anotar as próximas entregas e separar o que precisa estar pronto de manhã.", estimatedMinutes: 15, category: "Pessoal", kind: "Rotina", time: "20:30" },
  ] as const;

  const demoToday: Activity[] = todayExamples.map((activity, index) => ({
    ...activity,
    id: "today-" + index,
    date: today,
    completed: index < 3 && activity.time < time,
  }));

  const history: Activity[] = [];
  const categoryNames = Object.keys(categories) as Category[];
  for (let offset = -7; offset < 7; offset++) {
    const date = addDays(currentWeek, offset);
    if (date === today) continue;
    const day = (offset + 7) % 7;
    const planned = [3, 5, 5, 4, 7, 4, 0][day];
    const done = offset < 0 ? planned : date < today ? [3, 4, 5, 2, 6, 3, 0][day] : 0;
    for (let index = 0; index < planned; index++) {
      const category = categoryNames[(day + index) % categoryNames.length];
      history.push({
        id: date + "-" + index,
        title: ["Planejar o dia", "Revisar tarefas", "Caminhada", "Estudar", "Organizar a casa", "Registrar gastos", "Preparar a semana"][index],
        date,
        time: String(8 + index).padStart(2, "0") + ":00",
        category,
        kind: index % 2 ? "Tarefa" : "Rotina",
        completed: index < done,
      });
    }
  }

  if (!demoToday.some((activity) => !activity.completed && activity.time >= time) && nowMinutes < 1439) {
    demoToday.push({
      id: "today-review",
      title: "Revisar o dia",
      category: "Pessoal",
      kind: "Tarefa",
      date: today,
      time: "23:59",
      completed: false,
    });
  }

  return [...history, ...demoToday];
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
