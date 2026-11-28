export const EVENT_TIME_ZONE = "Asia/Almaty";
const ALMATY_OFFSET = "+05:00";

function formatTenge(amount: number, locale: string) {
  const numberLocale = locale === "en" ? "en-US" : locale === "kk" ? "kk-KZ" : "ru-RU";
  return `₸ ${new Intl.NumberFormat(numberLocale).format(amount)}`;
}

export function formatKzt(amount: number, freeLabel: string, locale = "ru") {
  if (amount <= 0) return freeLabel;
  return formatTenge(amount, locale);
}

/** Always a tenge amount, including ₸ 0. Use for revenue, not for a free ticket price. */
export function formatKztAmount(amount: number, locale = "ru") {
  return formatTenge(Number.isFinite(amount) ? amount : 0, locale);
}

/** Upcoming passes the person can still use: confirmed or already checked in. */
export function activeTicketCount(
  tickets: { upcoming: boolean; status: string; quantity: number }[],
) {
  return tickets
    .filter((ticket) => ticket.upcoming && (ticket.status === "CONFIRMED" || ticket.status === "CHECKED_IN"))
    .reduce((sum, ticket) => sum + ticket.quantity, 0);
}

export function countTickets(count: number, locale: string) {
  if (locale === "en") return `${count} ${count === 1 ? "ticket" : "tickets"}`;
  if (locale === "kk") return `${count} билет`;
  const abs = Math.abs(count) % 100;
  const last = abs % 10;
  const word =
    abs > 10 && abs < 20 ? "билетов" : last === 1 ? "билет" : last >= 2 && last <= 4 ? "билета" : "билетов";
  return `${count} ${word}`;
}

export function dateTimeParts(value: Date | null | undefined) {
  if (!value) return { date: "", time: "" };
  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: EVENT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    formatted.find((item) => item.type === type)?.value ?? "";
  return {
    date: `${part("year")}-${part("month")}-${part("day")}`,
    time: `${part("hour").padStart(2, "0")}:${part("minute").padStart(2, "0")}`,
  };
}

export function isClock(value: string) {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return false;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour <= 23 && minute <= 59;
}

export function combineLocalDateTime(date: string, time: string) {
  const normalized = time.length === 5 ? `${time}:00` : time;
  return `${date}T${normalized}${ALMATY_OFFSET}`;
}

export function addHoursLocal(date: string, time: string, hours: number) {
  const value = new Date(combineLocalDateTime(date, time));
  value.setTime(value.getTime() + hours * 60 * 60 * 1000);
  const parts = dateTimeParts(value);
  return combineLocalDateTime(parts.date, parts.time);
}

export function formatEventDate(
  value: Date | null | undefined,
  locale: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" },
) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale, { timeZone: EVENT_TIME_ZONE, ...options }).format(value);
}

export function formatEventTime(value: Date | null | undefined, locale: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale, {
    timeZone: EVENT_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}
