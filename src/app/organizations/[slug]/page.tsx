import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/header";
import { LandingFrame } from "@/components/layout/landing-frame";
import { OrgMark } from "@/components/organizations/org-mark";
import { EventCover } from "@/components/events/event-cover";
import { getI18n, localeDate, tReplace } from "@/lib/i18n";
import { formatEventDate } from "@/lib/format";

export default async function OrganizationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: rawSlug } = await params;
  const slug = decodeURIComponent(rawSlug);
  const { locale, t } = await getI18n();

  const org = await prisma.organization.findUnique({
    where: { slug },
    include: {
      _count: { select: { members: true } },
      events: {
        where: { status: "PUBLISHED", endDate: { gte: new Date() } },
        orderBy: { startDate: "asc" },
      },
    },
  });

  if (!org) notFound();

  return (
    <LandingFrame>
      <Header tone="dark" />
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <Link href="/organizations" className="text-sm text-white/50 hover:text-white">
          ← {t.orgs.back}
        </Link>
        <div className="mt-6 flex items-start gap-4">
          {org.logoUrl ? (
            <img src={org.logoUrl} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
          ) : (
            <OrgMark name={org.name} tone="dark" />
          )}
          <div>
            <h1 className="text-3xl font-bold text-white">{org.name}</h1>
            {org.description && <p className="mt-2 text-sm text-white/60">{org.description}</p>}
            <p className="mt-2 text-xs text-white/40">
              {tReplace(t.orgs.members, { count: org._count.members })}
              {org.contactEmail ? ` · ${t.orgs.contact}: ${org.contactEmail}` : ""}
            </p>
          </div>
        </div>

        <h2 className="mb-4 mt-10 text-lg font-semibold text-white">{t.nav.events}</h2>
        {org.events.length === 0 ? (
          <p className="text-sm text-white/50">{t.orgs.noEvents}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {org.events.map((event) => (
              <Link
                key={event.id}
                href={`/events/${event.slug}`}
                className="overflow-hidden rounded-xl border border-white/10 bg-[#171818] hover:border-white/25"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-[#1a1c1c]">
                  <EventCover
                    url={event.coverImageUrl}
                    label={t.eventDetail.photo}
                    tone="dark"
                    className="absolute inset-0 h-full w-full"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-white">{event.title}</h3>
                  <p className="mt-1 text-sm text-white/55">
                    {formatEventDate(event.startDate, localeDate[locale])}
                    {" · "}
                    {event.location}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </LandingFrame>
  );
}
