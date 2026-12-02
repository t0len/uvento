"use client";

import { useState, useTransition } from "react";
import { blockDocumentUrl } from "@/actions/blacklist";
import { useI18n } from "@/components/i18n/i18n-provider";
import { formatEventDate, formatEventTime } from "@/lib/format";
import { localeDate } from "@/lib/i18n/config";
import { visibleBlockReason, type BlockHistoryEntry } from "@/lib/block-reason";

function DocumentButton({ entryId, name, dark }: { entryId: string; name: string; dark: boolean }) {
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="mt-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await blockDocumentUrl(entryId);
            if ("error" in result) {
              setError(result.error);
              return;
            }
            window.open(result.url, "_blank", "noopener,noreferrer");
          });
        }}
        className={`inline-flex max-w-full items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-50 ${
          dark
            ? "border-white/15 bg-[#1a1b1b] text-white/80 hover:bg-white/10"
            : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
        }`}
      >
        <span className="truncate">{pending ? t.common.loading : name}</span>
      </button>
      {error ? <p className={`mt-1 text-xs ${dark ? "text-red-300" : "text-red-600"}`}>{error}</p> : null}
    </div>
  );
}

export function BlockHistory({
  entries,
  tone = "light",
}: {
  entries: BlockHistoryEntry[];
  tone?: "light" | "dark";
}) {
  const { locale, t } = useI18n();
  const dateLocale = localeDate[locale];
  const dark = tone === "dark";

  if (entries.length === 0) return null;

  return (
    <ol className="space-y-3">
      {entries.map((entry) => {
        const at = new Date(entry.createdAt);
        const blocked = entry.action === "BLOCK";
        const reason = visibleBlockReason(entry.reason);
        return (
          <li
            key={entry.id}
            className={
              dark
                ? "rounded-xl border border-white/10 bg-[#1a1b1b] px-4 py-3"
                : "rounded-xl border border-gray-200 bg-gray-50 px-4 py-3"
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  blocked
                    ? dark
                      ? "bg-red-500/15 text-red-300"
                      : "bg-red-100 text-red-700"
                    : dark
                      ? "bg-white/10 text-white/75"
                      : "bg-gray-200 text-gray-700"
                }`}
              >
                {blocked ? t.blacklist.blocked : t.blacklist.unblocked}
              </span>
              <time className={`text-sm ${dark ? "text-white/55" : "text-gray-500"}`}>
                {formatEventDate(at, dateLocale, { month: "short", day: "numeric", year: "numeric" })}
                {", "}
                {formatEventTime(at, dateLocale)}
              </time>
            </div>
            {reason ? (
              <p className={`mt-3 whitespace-pre-wrap text-sm leading-relaxed ${dark ? "text-white/85" : "text-gray-900"}`}>
                {reason}
              </p>
            ) : null}
            {entry.actorName ? (
              <p className={`mt-2 text-xs ${dark ? "text-white/45" : "text-gray-500"}`}>
                {t.blacklist.by.replaceAll("{name}", entry.actorName)}
              </p>
            ) : null}
            {entry.documentName ? <DocumentButton entryId={entry.id} name={entry.documentName} dark={dark} /> : null}
          </li>
        );
      })}
    </ol>
  );
}
