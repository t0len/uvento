"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cancelRegistration } from "@/actions/registrations";
import { useI18n } from "@/components/i18n/i18n-provider";
import { personName } from "@/lib/person";
import { QRTicket } from "./qr-ticket";

export type TicketPass = {
  code: string;
  position: number;
  holderName: string;
  holderLastName: string;
  checkedInAt: string | null;
};

export type TicketItem = {
  id: string;
  status: string;
  statusLabel: string;
  title: string;
  slug: string;
  when: string;
  place: string;
  upcoming: boolean;
  quantity: number;
  passes: TicketPass[];
};

function CancelHold({ registrationId }: { registrationId: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await cancelRegistration(registrationId);
            if (result?.error) {
              setError(result.error);
              return;
            }
            router.refresh();
          });
        }}
        className="text-sm text-red-300 hover:text-red-200 disabled:opacity-50"
      >
        {pending ? t.common.loading : t.events.cancelRegistration}
      </button>
      {error ? <span className="mt-1 text-xs text-red-300">{error}</span> : null}
    </span>
  );
}

function fill(template: string, values: Record<string, string>) {
  return Object.entries(values).reduce((text, [key, value]) => text.replaceAll(`{${key}}`, value), template);
}

export function TicketList({ tickets }: { tickets: TicketItem[] }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const visible = tickets.filter((ticket) => (tab === "upcoming" ? ticket.upcoming : !ticket.upcoming));

  return (
    <div>
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={() => setTab("upcoming")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            tab === "upcoming" ? "bg-[#cfff04] text-black" : "bg-white/10 text-white/75"
          }`}
        >
          {t.myTickets.upcoming}
        </button>
        <button
          type="button"
          onClick={() => setTab("past")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium ${
            tab === "past" ? "bg-[#cfff04] text-black" : "bg-white/10 text-white/75"
          }`}
        >
          {t.myTickets.past}
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="mt-10 text-center text-white/55">{t.myTickets.empty}</p>
      ) : (
        <div className={`mt-6 space-y-4 ${tab === "past" ? "opacity-70" : ""}`}>
          {visible.map((ticket) => {
            const showQr = ticket.status === "CONFIRMED" || ticket.status === "CHECKED_IN";
            return (
              <article
                key={ticket.id}
                className="rounded-xl border border-white/12 bg-[#161717] p-5"
                style={{ backgroundColor: "#161717", color: "#ffffff" }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Link href={`/events/${ticket.slug}`} className="font-semibold text-white hover:text-[#cfff04]">
                    {ticket.title}
                  </Link>
                  <span className="rounded-full border border-[#cfff04]/40 px-2.5 py-0.5 text-xs font-medium text-[#cfff04]">
                    {ticket.statusLabel}
                  </span>
                </div>
                <p className="mt-1 text-sm text-white/55">{ticket.when}</p>
                <p className="text-sm text-white/55">{ticket.place}</p>
                {ticket.status === "PENDING" ? (
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <Link
                      href={`/events/${ticket.slug}/pay`}
                      className="text-sm font-medium text-[#cfff04] hover:underline"
                    >
                      {t.myTickets.paySubmit}
                    </Link>
                    <CancelHold registrationId={ticket.id} />
                  </div>
                ) : null}
                {showQr ? (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {ticket.passes.map((pass) => {
                      const holder = personName({ name: pass.holderName, lastName: pass.holderLastName });
                      const number = fill(t.myTickets.ticketNumber, {
                        n: String(pass.position),
                        total: String(ticket.quantity),
                      });
                      return (
                      <div key={pass.code} className="rounded-xl border border-white/10 bg-[#1a1b1b] p-4">
                        <QRTicket
                          ticketCode={pass.code}
                          eventTitle={ticket.title}
                          hint={holder || number}
                          caption={holder ? `${number} · ${t.myTickets.showAtEntrance}` : t.myTickets.showAtEntrance}
                          shareLabel={t.myTickets.share}
                          fileName={`${ticket.slug}-ticket-${pass.position}.png`}
                          used={Boolean(pass.checkedInAt)}
                          usedLabel={t.myTickets.used}
                        />
                      </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-4 flex min-h-24 items-center justify-center rounded-lg bg-[#1a1b1b] px-4 text-center text-sm text-white/55">
                    {t.myTickets.pendingNoQr}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
