"use client";

export function RegistrationToolbar({
  q,
  status,
  event,
  payment,
  feed,
  events,
  searchLabel,
  allStatuses,
  allEvents,
  statuses,
}: {
  q?: string;
  status?: string;
  event?: string;
  payment?: string;
  feed?: string;
  events: { id: string; title: string }[];
  searchLabel: string;
  allStatuses: string;
  allEvents: string;
  statuses: { value: string; label: string }[];
}) {
  const field =
    "rounded-[10px] border border-[#012d6a] bg-white text-sm text-[#012d6a] outline-none placeholder:text-[#848fa4]";

  return (
    <form action="/dashboard/registrations" className="mt-5 flex flex-wrap items-center" style={{ gap: 12 }}>
      {payment ? <input type="hidden" name="payment" value={payment} /> : null}
      {feed ? <input type="hidden" name="feed" value={feed} /> : null}
      <input
        type="text"
        name="q"
        defaultValue={q}
        placeholder={searchLabel}
        className={field}
        style={{ height: 40, width: 210, padding: "0 14px" }}
      />
      <select
        name="status"
        defaultValue={status || ""}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className={field}
        style={{ height: 36, padding: "0 10px" }}
      >
        <option value="">{allStatuses}</option>
        {statuses.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
      {events.length > 1 ? (
        <select
          name="event"
          defaultValue={event || ""}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className={field}
          style={{ height: 36, maxWidth: 220, padding: "0 10px" }}
        >
          <option value="">{allEvents}</option>
          {events.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </select>
      ) : null}
    </form>
  );
}
