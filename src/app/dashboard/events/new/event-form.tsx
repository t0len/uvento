"use client";

import { useActionState, useRef, useState } from "react";
import { createEvent, updateEvent } from "@/actions/events";
import { useI18n } from "@/components/i18n/i18n-provider";
import { categoryLabel } from "@/lib/categories";
import { compressCover } from "@/lib/compress-cover";
import { combineLocalDateTime, isClock } from "@/lib/format";
import { EventPreview, type EventPreviewData } from "./event-preview";

type Category = { id: string; name: string; slug: string };

function clockValue(raw: string) {
  const match = /^(\d{2}):(\d{2})/.exec(raw);
  if (!match) return "";
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return "";
  return `${match[1]}:${match[2]}`;
}

function clockProblem(value: string) {
  if (!value) return null;
  if (!isClock(value)) return value.length >= 5 ? ("invalid" as const) : ("partial" as const);
  return null;
}

export type EventFormValues = {
  title: string;
  description: string;
  shortDescription: string;
  location: string;
  venue: string;
  date: string;
  endDate: string;
  startTime: string;
  endTime: string;
  capacity: number | null;
  price: number;
  participationType?: "OPEN" | "FREE" | "PAID";
  categoryIds: string[];
  coverImageUrl: string | null;
  updatedAt?: string;
};

export function EventForm({
  categories,
  eventId,
  initial,
  organizations = [],
  organizationName,
  published = false,
}: {
  categories: Category[];
  eventId?: string;
  initial?: EventFormValues;
  organizations?: { id: string; name: string }[];
  organizationName?: string;
  published?: boolean;
}) {
  const { t } = useI18n();
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(0);
  const [participation, setParticipation] = useState<"OPEN" | "FREE" | "PAID">(
    initial?.participationType ?? "FREE",
  );
  const [ticketPrice, setTicketPrice] = useState(String(initial?.price ?? 0));
  const showPrice = participation === "PAID";
  const needsCapacity = participation !== "OPEN";
  const [startClock, setStartClock] = useState(initial?.startTime ?? "");
  const [endClock, setEndClock] = useState(initial?.endTime ?? "");
  const [clockTried, setClockTried] = useState(false);
  const [preview, setPreview] = useState<string | null>(initial?.coverImageUrl ?? null);
  const [guestView, setGuestView] = useState<EventPreviewData | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [picked, setPicked] = useState<string[]>(initial?.categoryIds ?? []);
  const steps = [t.dashboard.stepBasics, t.dashboard.stepPlace, t.dashboard.stepTickets];
  const startProblem = clockProblem(startClock);
  const endProblem = clockProblem(endClock);
  const showStartClock = startProblem === "invalid" || (clockTried && Boolean(startProblem));
  const showEndClock = endProblem === "invalid" || (clockTried && Boolean(endProblem));
  const clockBlocked = showStartClock || showEndClock;
  const [state, formAction, isPending] = useActionState(
    async (_prev: { error?: string } | null, formData: FormData) => {
      const result = eventId ? await updateEvent(eventId, formData) : await createEvent(formData);
      return result ?? null;
    },
    null
  );

  function goNext(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (step === 0 && (startProblem || endProblem)) {
      setClockTried(true);
      return;
    }
    const panel = formRef.current?.querySelector(`[data-step="${step}"]`);
    const fields = panel?.querySelectorAll("input, textarea, select") ?? [];
    for (const field of fields) {
      if (
        (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) &&
        !field.checkValidity()
      ) {
        field.reportValidity();
        return;
      }
    }
    setStep((current) => Math.min(current + 1, steps.length - 1));
    formRef.current?.scrollIntoView({ block: "start" });
  }

  function openPreview() {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    const kind = String(data.get("participationType") || "FREE");
    const participationType = kind === "OPEN" || kind === "PAID" ? kind : "FREE";
    const date = String(data.get("date") || "");
    const endDate = String(data.get("endDate") || date);
    const startTime = String(data.get("startTime") || "");
    const endTime = String(data.get("endTime") || "");
    const orgId = String(data.get("organizationId") || "");
    const capacityRaw = String(data.get("capacity") || "");
    const capacity = capacityRaw === "" ? null : Number(capacityRaw);
    const selected = new Set(data.getAll("categoryIds").map(String));
    setGuestView({
      title: String(data.get("title") || ""),
      description: String(data.get("description") || ""),
      location: String(data.get("location") || ""),
      venue: String(data.get("venue") || ""),
      start: date ? new Date(combineLocalDateTime(date, startTime || "00:00")) : null,
      end: endDate ? new Date(combineLocalDateTime(endDate, endTime || "00:00")) : null,
      capacity: capacity != null && Number.isFinite(capacity) ? capacity : null,
      price: Number(data.get("price") || 0),
      participationType,
      categories: categories.filter((category) => selected.has(category.id)),
      cover: preview,
      organizationName: organizations.find((org) => org.id === orgId)?.name ?? organizationName ?? "",
      hasTime: Boolean(startTime && endTime),
    });
  }

  async function applyCover(file: File | undefined) {
    const input = document.getElementById("cover") as HTMLInputElement | null;
    setPreview((current) => {
      if (current?.startsWith("blob:")) URL.revokeObjectURL(current);
      return current;
    });
    if (!file) {
      if (input) input.value = "";
      setPreview(initial?.coverImageUrl ?? null);
      setImageError(null);
      return;
    }
    setCompressing(true);
    try {
      const small = await compressCover(file);
      if (input) {
        const transfer = new DataTransfer();
        transfer.items.add(small);
        input.files = transfer.files;
      }
      setPreview(URL.createObjectURL(small));
      setImageError(null);
    } catch {
      if (input) input.value = "";
      setPreview(initial?.coverImageUrl ?? null);
      setImageError(t.dashboard.imageSize);
    } finally {
      setCompressing(false);
    }
  }

  const fieldClass =
    "w-full rounded-[10px] border border-[#4d4d4d] bg-white px-4 text-sm text-black outline-none placeholder:text-[#a3a3a3] focus:border-black";
  const labelClass = "mb-2 block text-sm text-[#474747]";
  const nextButton =
    "uvento-press inline-flex items-center justify-center rounded-[5px] bg-[#cfff04] px-5 text-sm text-black hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50";
  const draftButton =
    "uvento-press inline-flex items-center justify-center rounded-[5px] border border-[#012d6a] bg-white px-5 text-sm text-[#012d6a] hover:bg-[#f7f7f7] disabled:cursor-not-allowed disabled:opacity-50";
  const backButton =
    "uvento-press inline-flex items-center justify-center rounded-[5px] border border-[#b7b7b7] bg-white px-5 text-sm text-black hover:bg-[#f7f7f7]";
  const pillOn =
    "uvento-pill inline-flex cursor-pointer items-center rounded-[20px] border border-black bg-[#cfff04] px-4 text-sm font-bold text-black";
  const pillOff =
    "uvento-pill inline-flex cursor-pointer items-center rounded-[20px] border border-[#4d4d4d] bg-white px-4 text-sm font-normal text-[#474747]";

  return (
    <form ref={formRef} action={formAction} className="relative">
      <style>{".uvento-pill,.uvento-press{transition:transform .16s ease,background-color .16s ease,border-color .16s ease,color .16s ease}.uvento-pill:active,.uvento-press:active:not(:disabled){transform:scale(.94)}"}</style>
      {isPending && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-xl bg-white/90">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
          <p className="text-sm font-medium text-gray-900">
            {eventId ? t.dashboard.formSaving : t.dashboard.formCreating}
          </p>
        </div>
      )}
      <div className="flex items-center" style={{ gap: 10 }}>
        <span
          className="flex shrink-0 items-center justify-center rounded-full bg-[#cfff04] font-medium text-black"
          style={{ width: 34, height: 34, fontSize: 16 }}
        >
          {step + 1}
        </span>
        <span className="font-semibold text-black" style={{ fontSize: 16 }}>
          {steps[step]}
        </span>
      </div>
      {state?.error && (
        <div className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</div>
      )}

      {organizations.length > 1 ? (
        <div className="mt-6">
          <label htmlFor="organizationId" className={labelClass}>
            {t.dashboard.formOrganization}
          </label>
          <select
            id="organizationId"
            name="organizationId"
            required
            defaultValue={organizations[0]?.id}
            className={fieldClass}
            style={{ height: 40 }}
          >
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        </div>
      ) : organizations.length === 1 ? (
        <input type="hidden" name="organizationId" value={organizations[0].id} />
      ) : null}
      {initial?.updatedAt ? <input type="hidden" name="updatedAt" value={initial.updatedAt} /> : null}
      <input type="hidden" name="endDate" defaultValue={initial?.endDate || ""} />

      <div data-step="0" className={step === 0 ? "mt-5 space-y-4" : "hidden"}>
        <div>
          <label htmlFor="title" className={labelClass}>
            {t.dashboard.formTitle}
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            className={fieldClass}
            style={{ height: 40 }}
            defaultValue={initial?.title}
            placeholder={t.dashboard.phTitle}
          />
        </div>
        <div>
          <label htmlFor="date" className={labelClass}>
            {t.dashboard.formDate} *
          </label>
          <input
            id="date"
            name="date"
            type="date"
            required
            defaultValue={initial?.date}
            className={fieldClass}
            style={{ height: 40 }}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="startTime" className={labelClass}>
              {t.dashboard.formTime} *
            </label>
            <input
              id="startTime"
              name="startTime"
              type="time"
              step={60}
              required
              value={startClock}
              aria-invalid={showStartClock}
              onChange={(event) => setStartClock(clockValue(event.target.value))}
              className={fieldClass}
              style={{ height: 40, borderColor: showStartClock ? "#dc2626" : undefined }}
            />
            {showStartClock ? <p className="mt-1 text-sm text-red-600">{t.dashboard.timeInvalid}</p> : null}
          </div>
          <div>
            <label htmlFor="endTime" className={labelClass}>
              {t.dashboard.formEndTime}
            </label>
            <input
              id="endTime"
              name="endTime"
              type="time"
              step={60}
              value={endClock}
              aria-invalid={showEndClock}
              onChange={(event) => setEndClock(clockValue(event.target.value))}
              className={fieldClass}
              style={{ height: 40, borderColor: showEndClock ? "#dc2626" : undefined }}
            />
            {showEndClock ? <p className="mt-1 text-sm text-red-600">{t.dashboard.timeInvalid}</p> : null}
          </div>
        </div>
      </div>

      <div data-step="1" className={step === 1 ? "mt-5 space-y-4" : "hidden"}>
        <div>
          <label htmlFor="location" className={labelClass}>
            {t.dashboard.formLocation} *
          </label>
          <input
            id="location"
            name="location"
            type="text"
            required
            className={fieldClass}
            style={{ height: 40 }}
            defaultValue={initial?.location}
            placeholder={t.dashboard.phLocation}
          />
        </div>
        {eventId ? (
          <div>
            <label htmlFor="venue" className={labelClass}>
              {t.dashboard.formVenue}
            </label>
            <input
              id="venue"
              name="venue"
              type="text"
              className={fieldClass}
              style={{ height: 40 }}
              defaultValue={initial?.venue}
              placeholder={t.dashboard.phVenue}
            />
          </div>
        ) : (
          <input type="hidden" name="venue" defaultValue={initial?.venue ?? ""} />
        )}
        <div>
          <label htmlFor="shortDescription" className={labelClass}>
            {t.dashboard.formShortDescription}
          </label>
          <input
            id="shortDescription"
            name="shortDescription"
            type="text"
            maxLength={300}
            className={fieldClass}
            style={{ height: 40 }}
            defaultValue={initial?.shortDescription}
            placeholder={t.dashboard.phShort}
          />
        </div>
        <div>
          <label htmlFor="description" className={labelClass}>
            {t.dashboard.formDescription}
          </label>
          <textarea
            id="description"
            name="description"
            rows={7}
            className={fieldClass}
            style={{ height: 150, paddingTop: 10, paddingBottom: 10 }}
            defaultValue={initial?.description}
            placeholder={t.dashboard.phDescription}
          />
        </div>
      </div>

      <div data-step="2" className={step === 2 ? "mt-5 space-y-4" : "hidden"}>
        <div>
          <label htmlFor="participationType" className={labelClass}>
            {t.dashboard.formParticipation}
          </label>
          <select
            id="participationType"
            name="participationType"
            value={participation}
            onChange={(event) => {
              const next = event.target.value;
              if (next === "OPEN" || next === "FREE" || next === "PAID") setParticipation(next);
            }}
            className={fieldClass}
            style={{ height: 40 }}
          >
            <option value="OPEN">{t.events.openEvent}</option>
            <option value="FREE">{t.events.freeEvent}</option>
            <option value="PAID">{t.events.paidEvent}</option>
          </select>
        </div>
        <div className={showPrice ? "grid gap-5 sm:grid-cols-2" : ""}>
          {showPrice ? (
            <div>
              <label htmlFor="price" className={labelClass}>
                {t.dashboard.formPrice}
              </label>
              <input
                id="price"
                name="price"
                type="number"
                min={0}
                value={ticketPrice}
                onChange={(event) => setTicketPrice(event.target.value)}
                className={fieldClass}
                style={{ height: 40 }}
                placeholder="0"
              />
            </div>
          ) : (
            <input type="hidden" name="price" value="0" />
          )}
          <div>
            <label htmlFor="capacity" className={labelClass}>
              {t.dashboard.formCapacity}
              {needsCapacity ? " *" : ""}
            </label>
            <input
              id="capacity"
              name="capacity"
              type="number"
              min={needsCapacity ? 1 : undefined}
              required={needsCapacity}
              defaultValue={initial?.capacity ?? ""}
              className={fieldClass}
              style={{ height: 40 }}
              placeholder="100"
            />
          </div>
        </div>

        {categories.length > 0 && (
          <div>
            <p className={labelClass}>{t.dashboard.formCategories}</p>
            <div className="flex flex-wrap" style={{ gap: 12 }}>
              {categories.map((cat) => {
                const on = picked.includes(cat.id);
                return (
                  <label key={cat.id} className={on ? pillOn : pillOff} style={{ height: 34, fontWeight: on ? 700 : 400 }}>
                    <input
                      type="checkbox"
                      name="categoryIds"
                      value={cat.id}
                      checked={on}
                      onChange={() =>
                        setPicked((current) =>
                          current.includes(cat.id) ? current.filter((id) => id !== cat.id) : [...current, cat.id],
                        )
                      }
                      className="sr-only"
                    />
                    {categoryLabel(t, cat)}
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <p className={labelClass}>{t.dashboard.formImage}</p>
          <p className="mb-2 text-[#474747]" style={{ fontSize: 13 }}>
            {t.dashboard.formImageTypes}
          </p>
          <label
            htmlFor="cover"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const file = event.dataTransfer.files?.[0];
              if (file) void applyCover(file);
            }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-[10px] border border-dashed border-black bg-white px-4 text-center text-sm text-[#474747]"
            style={{ minHeight: 148 }}
          >
            {preview ? <img src={preview} alt="" className="mb-3 max-h-28 rounded-lg object-contain" /> : null}
            {compressing ? <span>{t.dashboard.imageShrinking}</span> : <span>{t.dashboard.formImageDrop}</span>}
            {imageError ? <span className="mt-2 text-red-600">{imageError}</span> : null}
            <input
              id="cover"
              name="cover"
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              className="sr-only"
              onChange={(event) => void applyCover(event.target.files?.[0])}
            />
          </label>
        </div>
      </div>

      <div
        className={step > 0 ? "mt-6 flex flex-wrap items-center gap-3 border-t border-[#e4e4e4] pt-4" : "mt-6 flex flex-wrap items-center justify-end gap-3"}
      >
        {step > 0 ? (
          <button type="button" onClick={() => setStep((current) => current - 1)} className={backButton} style={{ height: 34 }}>
            {t.dashboard.stepBack}
          </button>
        ) : null}
        <div className="flex flex-wrap items-center justify-end gap-3" style={{ marginLeft: "auto", justifyContent: "flex-end" }}>
          {!eventId ? (
            <button
              type="submit"
              name="intent"
              value="draft"
              formNoValidate
              disabled={isPending || compressing || Boolean(startProblem || endProblem)}
              className={draftButton}
              style={{ height: 34 }}
            >
              {t.dashboard.saveDraft}
            </button>
          ) : null}
          {step < steps.length - 1 ? (
            <button key="next" type="button" onClick={goNext} disabled={clockBlocked} className={nextButton} style={{ height: 34 }}>
              {t.dashboard.stepNext}
            </button>
          ) : eventId ? (
            <button
              key="save"
              type="submit"
              disabled={isPending || compressing || Boolean(startProblem || endProblem)}
              className={nextButton}
              style={{ height: 34 }}
            >
              {isPending ? t.dashboard.formSaving : t.dashboard.saveChanges}
            </button>
          ) : (
            <button
              key="publish"
              type="submit"
              name="intent"
              value="publish"
              disabled={isPending || compressing || Boolean(startProblem || endProblem)}
              className={nextButton}
              style={{ height: 34 }}
            >
              {isPending ? t.dashboard.formCreating : t.dashboard.publishEvent}
            </button>
          )}
          {step === steps.length - 1 ? (
            <button type="button" onClick={openPreview} className={backButton} style={{ height: 34 }}>
              {t.dashboard.preview}
            </button>
          ) : null}
        </div>
      </div>
      {guestView ? (
        <EventPreview event={guestView} published={published} onClose={() => setGuestView(null)} />
      ) : null}
    </form>
  );
}
