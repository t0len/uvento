import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/header";
import { LandingFrame } from "@/components/layout/landing-frame";
import { OrgMark } from "@/components/organizations/org-mark";
import { getI18n, tReplace } from "@/lib/i18n";

export default async function OrganizationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const { t } = await getI18n();
  const query = q?.trim();

  const organizations = await prisma.organization.findMany({
    where: query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: {
      _count: {
        select: {
          members: true,
          events: { where: { status: "PUBLISHED", endDate: { gte: new Date() } } },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <LandingFrame>
      <Header tone="dark" />
      <main className="mx-auto w-full max-w-7xl px-4 py-8">
        <h1 className="text-3xl font-bold text-white">{t.orgs.title}</h1>
        <p className="mt-2 max-w-xl text-sm text-white/55">{t.orgs.subtitle}</p>

        <form className="mt-6">
          <input
            type="text"
            name="q"
            defaultValue={query}
            placeholder={t.orgs.searchPlaceholder}
            className="uvento-ink w-full rounded-lg border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-[#cfff04]"
          />
        </form>

        <h2 className="mb-4 mt-8 text-lg font-semibold text-white">{t.orgs.all}</h2>

        {organizations.length === 0 ? (
          <p className="py-16 text-center text-white/50">{t.orgs.empty}</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {organizations.map((org) => (
              <Link
                key={org.id}
                href={`/organizations/${org.slug}`}
                className="block rounded-xl border border-white/12 bg-[#161717] p-5 text-white transition-colors hover:border-[#cfff04]/50"
                style={{ backgroundColor: "#161717", color: "#ffffff" }}
              >
                {org.logoUrl ? (
                  <img src={org.logoUrl} alt="" className="h-16 w-16 rounded-lg object-cover" />
                ) : (
                  <OrgMark name={org.name} tone="dark" />
                )}
                <h3 className="mt-4 font-semibold text-white">{org.name}</h3>
                <p className="mt-1 line-clamp-2 min-h-10 text-sm text-white/50">
                  {org.description}
                </p>
                <p className="mt-3 text-xs text-white/40">
                  {tReplace(t.orgs.events, { count: org._count.events })}
                  {" · "}
                  {tReplace(t.orgs.members, { count: org._count.members })}
                </p>
                <span className="mt-4 inline-flex text-sm font-medium text-[#cfff04]">
                  {t.orgs.view} →
                </span>
              </Link>
            ))}
          </div>
        )}
      </main>
    </LandingFrame>
  );
}
