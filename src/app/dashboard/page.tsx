import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { membershipOrganizations } from "@/lib/organizations";
import { getI18n, localeDate } from "@/lib/i18n";
import { formatEventDate } from "@/lib/format";
import { occupiedSeatsByEvent } from "@/lib/seats";
import { forgetExpiredReservations } from "@/lib/reservations";
import { Countdown } from "@/components/dashboard/countdown";
import { EventBoard, type DashboardEventCard } from "@/components/dashboard/event-board";

function statusKey(status: string, endDate: Date | null, now: Date): DashboardEventCard["statusKey"] {
  if (status === "DRAFT") return "draft";
  if (status === "CANCELLED") return "cancelled";
  if (status === "COMPLETED" || (endDate != null && endDate < now)) return "completed";
  return "published";
}

export default async function DashboardPage() {
  const user = await requireRole("ORGANIZER");
  const { locale, t } = await getI18n();
  await forgetExpiredReservations();

  const organizations = await membershipOrganizations(user.id);
  const orgIds = organizations.map((org) => org.id);
  const now = new Date();
  const events = orgIds.length
    ? await prisma.event.findMany({
        where: { organizationId: { in: orgIds } },
        orderBy: { startDate: "asc" },
      })
    : [];
  const seats = await occupiedSeatsByEvent(events.map((event) => event.id));
  const dateLocale = localeDate[locale];

  const featured = events.find(
    (event) => event.status === "PUBLISHED" && (event.endDate == null || event.endDate >= now),
  );

  const cards: DashboardEventCard[] = events.map((event) => {
    const key = statusKey(event.status, event.endDate, now);
    const statusLabel =
      key === "published"
        ? t.status.PUBLISHED
        : key === "draft"
          ? t.status.DRAFT
          : key === "cancelled"
            ? t.status.CANCELLED
            : t.status.COMPLETED;
    return {
      id: event.id,
      title: event.title,
      dateLabel: formatEventDate(event.startDate, dateLocale),
      statusKey: key,
      statusLabel,
      filled: seats.get(event.id) ?? 0,
      capacity: event.capacity,
    };
  });

  return (
    <div className="mx-auto w-full max-w-6xl" style={{ padding: "20px 16px 32px" }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight text-black sm:text-[32px]">
          {t.dashboard.myEvents}
        </h1>
        <Link
          href="/dashboard/events/new"
          className="inline-flex w-fit shrink-0 items-center justify-center gap-1.5 rounded-full border border-black bg-[#cfff04] px-4 text-sm font-semibold text-black hover:brightness-95"
          style={{ height: 40 }}
        >
          <span aria-hidden className="text-lg leading-none">
            +
          </span>
          {t.dashboard.newEvent}
        </Link>
      </div>

      {featured ? (
        <section className="mt-6 rounded-[20px] border border-[#012d6a] p-5 md:p-7">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
            <div className="min-w-0 flex-1">
              <p className="text-[20px] font-medium text-black">
                {t.dashboard.nextUp.toUpperCase()}
                {featured.startDate
                  ? ` / ${formatEventDate(featured.startDate, dateLocale, { day: "numeric", month: "long" })}`
                  : ""}
              </p>
              <h2 className="mt-2 text-3xl font-bold text-[#012d6a] uppercase md:text-[40px]">
                {featured.title}
              </h2>
              <div className="mt-2">
                <Countdown target={featured.startDate?.toISOString() ?? null} label={t.dashboard.countdown} />
              </div>
              <Link
                href={`/dashboard/events/${featured.id}/edit`}
                className="mt-5 inline-flex h-[58px] items-center gap-3 rounded-[10px] border border-black bg-[#cfff04] px-5 text-[22px] font-semibold text-black hover:brightness-95"
              >
                {t.dashboard.manageEvent}
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
                  <path d="M5 11h12M12 6l5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>
            </div>
            <div className="flex h-44 items-center justify-center overflow-hidden rounded-md bg-[#d9d9d9] lg:h-[212px] lg:w-[min(100%,420px)]">
              {featured.coverImageUrl ? (
                <img
                  src={featured.coverImageUrl}
                  alt={featured.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-[18px] font-light text-black">{t.home.eventPhoto}</span>
              )}
            </div>
          </div>
        </section>
      ) : null}

      <EventBoard cards={cards} />
    </div>
  );
}
