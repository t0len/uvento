import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { personName } from "@/lib/person";
import { prisma } from "@/lib/prisma";
import { membershipOrganizations } from "@/lib/organizations";
import { getI18n } from "@/lib/i18n";
import { DashboardShell } from "@/components/dashboard/shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireRole("ORGANIZER");
  const { t } = await getI18n();
  const organizations = await membershipOrganizations(user.id);
  const orgIds = organizations.map((org) => org.id);
  const events = orgIds.length
    ? await prisma.event.findMany({
        where: { organizationId: { in: orgIds } },
        select: { id: true, title: true, startDate: true, endDate: true, status: true },
        orderBy: { startDate: "asc" },
      })
    : [];

  return (
    <Suspense>
    <DashboardShell
      user={{
        name: personName(user) || t.common.user,
        email: user.email,
        role: user.role,
      }}
      organizationName={organizations.map((org) => org.name).join(", ")}
      events={events.map((event) => ({
        id: event.id,
        title: event.title,
        startDate: event.startDate?.toISOString() ?? null,
        endDate: event.endDate?.toISOString() ?? null,
        status: event.status,
      }))}
    >
      {children}
    </DashboardShell>
    </Suspense>
  );
}
