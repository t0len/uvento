import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dateTimeParts } from "@/lib/format";
import { getI18n } from "@/lib/i18n";
import { EventForm } from "../../new/event-form";
import { EventActions } from "../event-actions";

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireRole("ORGANIZER");
  const { t } = await getI18n();

  const [event, categories] = await Promise.all([
    prisma.event.findUnique({
      where: { id },
      include: {
        organization: { include: { members: { select: { userId: true } } } },
        categories: { select: { categoryId: true } },
      },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!event) notFound();
  if (!event.organization.members.some((member) => member.userId === user.id)) notFound();

  const activeRegistrations = await prisma.registration.count({
    where: { eventId: event.id, status: { not: "CANCELLED" } },
  });

  const start = dateTimeParts(event.startDate);
  const end = dateTimeParts(event.endDate);

  return (
    <div className="w-full" style={{ maxWidth: 760, margin: "0 auto", padding: "20px 24px 36px" }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t.dashboard.edit}</h1>
          <p className="mt-1 text-sm text-gray-500">{event.title}</p>
        </div>
        <EventActions
          eventId={event.id}
          status={event.status}
          canDelete={event.status === "DRAFT" || activeRegistrations === 0}
          showEdit={false}
        />
      </div>
      <div className="mt-8">
        <EventForm
          categories={categories}
          eventId={event.id}
          organizationName={event.organization.name}
          published={event.status === "PUBLISHED"}
          initial={{
            title: event.title,
            description: event.description,
            shortDescription: event.shortDescription ?? "",
            location: event.location,
            venue: event.venue ?? "",
            date: start.date,
            endDate: end.date,
            startTime: start.time,
            endTime: end.time,
            capacity: event.capacity,
            price: event.price,
            participationType: event.participationType,
            updatedAt: event.updatedAt.toISOString(),
            categoryIds: event.categories.map((item) => item.categoryId),
            coverImageUrl: event.coverImageUrl,
          }}
        />
      </div>
    </div>
  );
}
