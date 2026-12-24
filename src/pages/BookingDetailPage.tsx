import { Link, useParams, useSearchParams } from "react-router-dom";
import { useMemo, useState } from "react";
import { getFormForToken } from "../forms";
import { useStore } from "../store";
import { applyTemplate, channelLabel, checkinUrl, formatDate, formatWhen, nights, parseFile, statusLabel, statusTone } from "../lib";
import { Button, Empty, Field, Modal, Pill, controlClass, useToast } from "../ui";
import type { Channel, Guest } from "../types";

export function BookingDetailPage() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const store = useStore();
  const booking = store.booking(id);
  const toast = useToast();
  const [shareOpen, setShareOpen] = useState(params.get("share") === "1");
  const [shareMode, setShareMode] = useState<"share" | "schedule">("share");
  const [note, setNote] = useState(booking?.reviewNote ?? "");
  const [flags, setFlags] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [coName, setCoName] = useState("");

  if (!booking) return <Empty title="Booking not found" body="It may belong to another workspace, or it was deleted." />;

  const property = store.property(booking.propertyId);
  const template = store.templates.find((item) => item.id === booking.templateId) ?? store.templates[0];
  const pending = booking.guests.filter((guest) => guest.status === "invited" || guest.status === "in_progress" || guest.status === "corrections");
  const lead = booking.guests.find((guest) => guest.role === "lead");

  function toggleFlag(guestId: string, fieldId: string) {
    setFlags((current) => {
      const list = current[guestId] ?? [];
      const next = list.includes(fieldId) ? list.filter((item) => item !== fieldId) : [...list, fieldId];
      return { ...current, [guestId]: next };
    });
  }

  function runReview(action: "approve" | "reject" | "corrections") {
    const message = store.review(booking!.id, action, note, flags);
    setError(message);
    setConfirmApprove(false);
    if (!message) toast(action === "approve" ? "Check-in approved" : action === "reject" ? "Check-in rejected" : "Correction sent to the guest");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <div>
        <Link to="/app/bookings" className="text-[13px] text-pine">All bookings</Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-4xl">{booking.leadName}</h1>
          <Pill tone={statusTone(booking.status)}>{statusLabel(booking.status)}</Pill>
        </div>
        <p className="mt-2 text-[15px] text-muted">
          {property?.name ?? "Property removed"} · {formatDate(booking.arrival)} – {formatDate(booking.departure)} · {nights(booking.arrival, booking.departure)} nights
        </p>
        <p className="mt-1 text-[14px] text-lagoon">{booking.leadEmail} · {booking.leadPhone}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => { setShareMode("share"); setShareOpen(true); }}>Share message</Button>
          <Button tone="ghost" onClick={() => { setShareMode("schedule"); setShareOpen(true); }}>Schedule send</Button>
          <Link to={`/checkin/${booking.checkinToken}`} className="inline-flex h-10 items-center rounded-full border border-mist bg-white px-4 text-[14px] text-pine" target="_blank">
            Open guest form
          </Link>
          {booking.status !== "approved" ? (
            <Link to={`/app/bookings/${booking.id}/edit`} className="inline-flex h-10 items-center rounded-full px-3 text-[14px] text-lagoon">
              Edit stay
            </Link>
          ) : null}
        </div>
        {booking.reviewNote ? (
          <p className="mt-4 rounded-2xl bg-[#fff4df] px-4 py-3 text-[14px] text-[#8a5a10]">Last note to the guest: {booking.reviewNote}</p>
        ) : null}

        <section className="mt-6 space-y-4">
          {booking.guests.map((guest) => (
            <GuestCard key={guest.id} guest={guest} bookingToken={booking.checkinToken} flags={flags[guest.id] ?? []} onFlag={(fieldId) => toggleFlag(guest.id, fieldId)} />
          ))}
        </section>

        {booking.status !== "approved" ? (
          <div className="mt-4 rounded-3xl border border-line bg-paper p-4">
            <p className="text-[13px] font-medium text-lagoon">Add a co-guest</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input className={`${controlClass} max-w-xs`} placeholder="Co-guest name" value={coName} onChange={(event) => setCoName(event.target.value)} />
              <Button
                tone="ghost"
                onClick={() => {
                  const result = store.addCoGuest(booking.id, coName);
                  if (result.error) setError(result.error);
                  else {
                    setCoName("");
                    toast(`Link ready for ${result.guest?.name}`);
                  }
                }}
              >
                Create their link
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      <aside className="space-y-4">
        <section className="rounded-3xl border border-line bg-paper p-5">
          <h2 className="font-display text-[28px]">Review</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Approve when the documents look genuine. If something is unclear, mark the photo and write what to fix. The guest sees that note on their link.
          </p>
          {!lead || (lead.status !== "submitted" && lead.status !== "corrections" && lead.status !== "approved") ? (
            <p className="mt-4 rounded-2xl bg-[#e7f2f7] px-3 py-3 text-[13px] text-lagoon">The lead guest has not submitted yet, so there is nothing to approve.</p>
          ) : (
            <>
              <textarea className={`${controlClass} mt-4 h-28 rounded-3xl py-3`} placeholder="Comment for the guest" value={note} onChange={(event) => setNote(event.target.value)} />
              {pending.length > 0 && booking.status !== "approved" ? (
                <p className="mt-3 text-[13px] text-[#8a5a10]">{pending.map((guest) => guest.name).join(", ")} still {pending.length === 1 ? "has" : "have"} not finished.</p>
              ) : null}
              {error ? <p className="mt-3 text-[13px] text-[#9c3b32]">{error}</p> : null}
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => (pending.length ? setConfirmApprove(true) : runReview("approve"))}>Approve</Button>
                <Button tone="ghost" onClick={() => runReview("corrections")}>Request correction</Button>
                <Button tone="danger" onClick={() => runReview("reject")}>Reject</Button>
              </div>
            </>
          )}
          {booking.status === "rejected" || booking.status === "approved" ? (
            <button type="button" className="mt-4 text-[13px] text-pine" onClick={() => store.reopen(booking.id)}>
              Reopen for review
            </button>
          ) : null}
          {booking.status !== "approved" ? (
            <button
              type="button"
              className="mt-3 block text-[13px] text-[#9c3b32]"
              onClick={() => {
                const message = store.deleteBooking(booking.id);
                if (message) setError(message);
                else window.history.back();
              }}
            >
              Delete booking
            </button>
          ) : null}
        </section>
        <section className="rounded-3xl border border-line bg-paper p-5">
          <h2 className="font-display text-[26px]">Activity</h2>
          <ul className="mt-3 space-y-3">
            {[...booking.activity].reverse().map((item) => (
              <li key={item.id}>
                <p className="text-[14px]">{item.text}</p>
                <p className="text-[12px] text-muted">{formatWhen(item.at)}</p>
              </li>
            ))}
          </ul>
        </section>
      </aside>

      {shareOpen && template ? (
        <ShareModal
          bookingId={booking.id}
          initial={shareMode}
          onClose={() => {
            setShareOpen(false);
            if (params.get("share")) setParams({});
          }}
        />
      ) : null}
      {confirmApprove ? (
        <Modal title="Approve with guests still pending?" onClose={() => setConfirmApprove(false)}>
          <p className="text-[14px] leading-relaxed text-muted">
            {pending.map((guest) => guest.name).join(", ")} {pending.length === 1 ? "has" : "have"} not submitted. You can approve the lead guest now, and their check-in will still show as approved.
          </p>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => runReview("approve")}>Approve anyway</Button>
            <Button tone="ghost" onClick={() => setConfirmApprove(false)}>Wait</Button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function GuestCard({
  guest,
  bookingToken,
  flags,
  onFlag,
}: {
  guest: Guest;
  bookingToken: string;
  flags: string[];
  onFlag: (fieldId: string) => void;
}) {
  const toast = useToast();
  const store = useStore();
  const form = store.forms.find((item) => item.id === guest.formId) ?? getFormForToken(store, bookingToken);
  const fields = (form?.fields ?? []).filter((field) => guest.role === "lead" || field.forRole === "all");
  const link = checkinUrl(bookingToken, guest.role === "co" ? guest.id : undefined);
  return (
    <article className="rounded-3xl border border-line bg-paper p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">{guest.name || "Guest"}</p>
          <p className="text-[12px] text-muted">{guest.role === "lead" ? "Lead guest" : "Co-guest"} · {statusLabel(guest.status === "invited" ? "invited" : guest.status === "in_progress" ? "in_progress" : guest.status === "submitted" ? "submitted" : guest.status === "corrections" ? "corrections" : guest.status === "approved" ? "approved" : "rejected")}</p>
        </div>
        <button
          type="button"
          className="text-[13px] text-pine"
          onClick={() => {
            navigator.clipboard.writeText(link);
            toast("Guest link copied");
          }}
        >
          Copy their link
        </button>
      </div>
      {guest.correctionNote ? <p className="mt-3 text-[13px] text-[#8a5a10]">{guest.correctionNote}</p> : null}
      {Object.keys(guest.answers).length === 0 ? (
        <p className="mt-4 text-[14px] text-muted">No details yet. Share the link and this card will fill in as they type.</p>
      ) : (
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {fields.map((field) => {
            const value = guest.answers[field.id];
            if (!value || field.type === "checkbox") return null;
            const file = field.type === "file" || field.type === "camera" ? parseFile(value) : null;
            return (
              <div key={field.id} className={file || field.type === "signature" ? "sm:col-span-2" : ""}>
                <dt className="text-[12px] text-muted">{field.label}</dt>
                {file ? (
                  <div className="mt-1">
                    <img src={file.dataUrl} alt={field.label} className="max-h-48 rounded-2xl border border-line object-cover" />
                    <label className="mt-2 flex items-center gap-2 text-[13px]">
                      <input type="checkbox" checked={flags.includes(field.id)} onChange={() => onFlag(field.id)} />
                      Ask them to upload this again
                    </label>
                  </div>
                ) : field.type === "signature" ? (
                  <img src={value} alt="Signature" className="mt-1 h-20 rounded-xl border border-line bg-white object-contain" />
                ) : (
                  <dd className="text-[14px]">{value}</dd>
                )}
              </div>
            );
          })}
        </dl>
      )}
    </article>
  );
}

export function ShareModal({
  bookingId,
  onClose,
  initial = "share",
}: {
  bookingId: string;
  onClose: () => void;
  initial?: "share" | "schedule";
}) {
  const store = useStore();
  const toast = useToast();
  const booking = store.booking(bookingId)!;
  const property = store.property(booking.propertyId);
  const [templateId, setTemplateId] = useState(booking.templateId || store.templates[0]?.id || "");
  const [mode, setMode] = useState(initial);
  const [day, setDay] = useState("");
  const [time, setTime] = useState("10:00");
  const [error, setError] = useState("");
  const template = store.templates.find((item) => item.id === templateId) ?? store.templates[0];
  const message = useMemo(() => {
    if (!template) return "";
    return applyTemplate(template.body, {
      guest_name: booking.leadName,
      property: property?.name ?? "your stay",
      arrival: formatDate(booking.arrival),
      departure: formatDate(booking.departure),
      host: store.hostName,
      checkin_link: checkinUrl(booking.checkinToken),
    });
  }, [booking, property?.name, store.hostName, template]);
  const subject = template?.subject
    ? applyTemplate(template.subject, {
        guest_name: booking.leadName,
        property: property?.name ?? "your stay",
        arrival: formatDate(booking.arrival),
        departure: formatDate(booking.departure),
        host: store.hostName,
        checkin_link: checkinUrl(booking.checkinToken),
      })
    : "";

  async function copy(text: string, label: string) {
    await navigator.clipboard.writeText(text);
    toast(label);
  }

  const channel = template?.channel ?? "whatsapp";

  function chooseChannel(next: Channel) {
    const match = store.templates.find((item) => item.channel === next);
    if (match) setTemplateId(match.id);
  }

  return (
    <Modal title={mode === "share" ? "Share message" : "Schedule send"} onClose={onClose}>
      <div className="mb-4 grid grid-cols-2 gap-2">
        <button type="button" className={`h-10 rounded-lg text-[14px] ${mode === "share" ? "bg-ink text-white" : "bg-cream text-ink"}`} onClick={() => setMode("share")}>Share message</button>
        <button type="button" className={`h-10 rounded-lg text-[14px] ${mode === "schedule" ? "bg-ink text-white" : "bg-cream text-ink"}`} onClick={() => setMode("schedule")}>Schedule send</button>
      </div>
      <p className="text-[13px] font-medium text-lagoon">Share check-in link</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {(["whatsapp", "sms", "email"] as Channel[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => chooseChannel(item)}
            className={`rounded-xl border px-3 py-3 text-[13px] ${channel === item ? "border-terra bg-[#eef3ff] text-terra" : "border-line bg-white text-ink"}`}
          >
            {channelLabel(item)}
          </button>
        ))}
      </div>
      <Field label="Template">
        <select className={`${controlClass} mt-2`} value={templateId} onChange={(event) => setTemplateId(event.target.value)}>
          {store.templates.filter((item) => item.channel === channel).map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
      </Field>
      {subject ? <p className="mt-3 text-[13px] text-lagoon">Subject: {subject}</p> : null}
      <p className="mt-4 text-[13px] font-medium">Message preview</p>
      <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-cream p-4 text-[13px] leading-relaxed">{message}</pre>
      {error ? <p className="mt-3 text-[13px] text-[#9c3b32]">{error}</p> : null}
      {mode === "share" ? (
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button tone="ghost" onClick={() => copy(message, "Message copied")}>Copy</Button>
          <Button
            onClick={() => {
              const messageError = store.shareNow(booking.id, templateId, channel);
              setError(messageError);
              if (!messageError) {
                toast(`Marked as sent on ${channelLabel(channel)}`);
                onClose();
              }
            }}
          >
            Send
          </Button>
        </div>
      ) : (
        <div className="mt-4">
          <MonthPicker value={day} onChange={setDay} />
          <Field label="Send time" hint="Must be in the future, and before arrival.">
            <input type="time" className={`${controlClass} mt-2`} value={time} onChange={(event) => setTime(event.target.value)} />
          </Field>
          {booking.scheduledSendAt ? <p className="mt-3 text-[13px] text-muted">Currently scheduled for {formatWhen(booking.scheduledSendAt)}.</p> : null}
          <div className="mt-4 flex justify-end gap-2">
            <Button tone="ghost" onClick={onClose}>Cancel</Button>
            <Button
              onClick={() => {
                const messageError = store.scheduleShare(booking.id, day ? `${day}T${time}` : "", templateId, channel);
                setError(messageError);
                if (!messageError) {
                  toast("Message scheduled");
                  onClose();
                }
              }}
            >
              Schedule send
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function MonthPicker({ value, onChange }: { value: string; onChange: (day: string) => void }) {
  const today = new Date();
  const [cursor, setCursor] = useState(() => {
    const base = value ? new Date(`${value}T00:00:00`) : today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const label = cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  return (
    <div className="rounded-xl border border-line p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" className="px-2 text-pine" onClick={() => setCursor(new Date(year, month - 1, 1))}>Prev</button>
        <p className="text-[14px] font-medium">{label}</p>
        <button type="button" className="px-2 text-pine" onClick={() => setCursor(new Date(year, month + 1, 1))}>Next</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[12px] text-muted">
        {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}
        {Array.from({ length: first }, (_, index) => <span key={`pad-${index}`} />)}
        {Array.from({ length: days }, (_, index) => {
          const date = index + 1;
          const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
          const selected = value === iso;
          return (
            <button key={iso} type="button" onClick={() => onChange(iso)} className={`h-8 rounded-lg ${selected ? "bg-terra text-white" : "hover:bg-cream"}`}>
              {date}
            </button>
          );
        })}
      </div>
    </div>
  );
}
