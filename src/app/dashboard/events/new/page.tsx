import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { membershipOrganizations } from "@/lib/organizations";
import { getI18n } from "@/lib/i18n";
import { EventForm } from "./event-form";

export default async function NewEventPage() {
  const user = await requireRole("ORGANIZER");
  const { t } = await getI18n();
  const [categories, organizations] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    membershipOrganizations(user.id),
  ]);

  return (
    <div className="w-full" style={{ maxWidth: 760, margin: "0 auto", padding: "20px 24px 36px" }}>
      <p className="font-light text-[#575454]" style={{ fontSize: 14 }}>
        {t.dashboard.myEvents} / {t.dashboard.createEvent}
      </p>

      <section className="mt-4 overflow-hidden rounded-[16px] bg-[#012d6a]" style={{ padding: "20px 28px 0" }}>
        <p className="font-medium text-[#cfff04]" style={{ fontSize: 14 }}>
          {t.dashboard.createEyebrow}
        </p>
        <h1 className="mt-2 font-bold text-white" style={{ fontSize: 28, lineHeight: 1.15 }}>
          {t.dashboard.createHeroTitle}
        </h1>
        <p className="mt-1 text-white" style={{ fontSize: 15 }}>
          {t.dashboard.createHeroText}
        </p>
        <img
          src="/dashboard/checkerboard.svg"
          alt=""
          width={672}
          height={64}
          className="mx-auto mt-4 block w-auto max-w-full"
          style={{ marginLeft: "auto", marginRight: "auto", height: 44 }}
        />
      </section>

      <div className="mt-6">
        {organizations.length === 0 ? (
          <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{t.dashboard.noOrganization}</p>
        ) : (
          <EventForm categories={categories} organizations={organizations} />
        )}
      </div>
    </div>
  );
}
