"use client";

export function RegistrationToolbar({
  q,
  onQueryChange,
  status,
  attendance,
  payment,
  feed,
  event,
  searchLabel,
  allStatuses,
  attendanceLabel,
  checkedInLabel,
  notCheckedInLabel,
  exportHref,
  exportLabel,
  statuses,
}: {
  q?: string;
  onQueryChange: (value: string) => void;
  status?: string;
  attendance?: string;
  payment?: string;
  feed?: string;
  event?: string;
  searchLabel: string;
  allStatuses: string;
  attendanceLabel: string;
  checkedInLabel: string;
  notCheckedInLabel: string;
  exportHref: string;
  exportLabel: string;
  statuses: { value: string; label: string }[];
}) {
  const field =
    "rounded-[10px] border border-[#012d6a] bg-white text-sm text-[#012d6a] outline-none placeholder:text-[#848fa4]";

  return (
    <form action="/dashboard/registrations" className="mt-5 flex w-full flex-wrap items-center" style={{ gap: 12 }}>
      {payment ? <input type="hidden" name="payment" value={payment} /> : null}
      {feed ? <input type="hidden" name="feed" value={feed} /> : null}
      {event ? <input type="hidden" name="event" value={event} /> : null}
      <input
        type="text"
        name="q"
        value={q ?? ""}
        placeholder={searchLabel}
        onChange={(event) => onQueryChange(event.target.value)}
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
      <select
        name="attendance"
        defaultValue={attendance || ""}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className={field}
        style={{ height: 36, padding: "0 10px" }}
      >
        <option value="">{attendanceLabel}</option>
        <option value="in">{checkedInLabel}</option>
        <option value="out">{notCheckedInLabel}</option>
      </select>
      <a
        href={exportHref}
        download
        className="ml-auto inline-flex items-center rounded-[10px] bg-[#012d6a] px-4 text-sm font-medium text-white hover:brightness-110"
        style={{ height: 36 }}
      >
        {exportLabel}
      </a>
    </form>
  );
}
