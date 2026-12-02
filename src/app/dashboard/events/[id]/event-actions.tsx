"use client";

import { useTransition, useState } from "react";
import { publishEvent, cancelEvent, deleteEvent } from "@/actions/events";
import Link from "next/link";
import { useI18n } from "@/components/i18n/i18n-provider";
import { canCancelStatus, canPublishStatus } from "@/lib/participation";

export function EventActions({
  eventId,
  status,
  canDelete,
  showEdit = true,
}: {
  eventId: string;
  status: string;
  canDelete: boolean;
  showEdit?: boolean;
}) {
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleAction = (action: (id: string) => Promise<{ error: string } | void | undefined>) => {
    startTransition(async () => {
      setError(null);
      const result = await action(eventId);
      if (result?.error) setError(result.error);
    });
  };

  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
      <div className="flex flex-wrap gap-2 sm:justify-end">
        {showEdit ? (
          <Link
            href={`/dashboard/events/${eventId}/edit`}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            {t.dashboard.edit}
          </Link>
        ) : null}
        {canPublishStatus(status) && (
          <button
            onClick={() => handleAction(publishEvent)}
            disabled={isPending}
            className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {t.dashboard.publish}
          </button>
        )}
        {canCancelStatus(status) && (
          <button
            onClick={() => handleAction(cancelEvent)}
            disabled={isPending}
            className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {t.dashboard.cancel}
          </button>
        )}
        {canDelete && (
          <button
            onClick={() => {
              if (confirm(t.dashboard.deleteConfirm)) {
                handleAction(deleteEvent);
              }
            }}
            disabled={isPending}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            {t.dashboard.delete}
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
