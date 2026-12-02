import { redirect } from "next/navigation";

export default async function DashboardEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/dashboard/events/${id}/edit`);
}
