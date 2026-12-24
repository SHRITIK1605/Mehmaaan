import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { getFormForToken, rulesForField } from "../forms";
import { useStore } from "../store";
import type { FormField, Guest } from "../types";
import { SECTION_LABEL, SECTION_ORDER, checkinUrl, fileToDataUrl, formatDate, isPhone, nights, parseFile } from "../lib";
import { controlClass, useToast } from "../ui";

export function GuestCheckinPage() {
  const { token = "" } = useParams();
  const [params] = useSearchParams();
  const store = useStore();
  const booking = store.bookingByToken(token);
  if (!booking) {
    return (
      <Shell accent="#2F6BFF">
        <h1 className="text-center font-display text-4xl text-[#2F6BFF]">This link does not match a stay</h1>
        <p className="mt-3 text-center text-[15px] text-muted">Ask your host for a new check-in link. Links are unique to each booking.</p>
      </Shell>
    );
  }
  const form = getFormForToken(store, token);
  if (!form) return <Shell accent="#24566A"><h1 className="text-center font-display text-4xl">Check-in form unavailable</h1><p className="mt-3 text-center">Please ask your host to configure the form for this stay.</p></Shell>;
  const guestId = params.get("guest");
  const guest = guestId ? booking.guests.find((item) => item.id === guestId) : booking.guests.find((item) => item.role === "lead");
  if (!guest) {
    return (
      <Shell accent={form.accent}>
        <h1 className="text-center font-display text-4xl" style={{ color: form.accent }}>This guest link has expired</h1>
        <p className="mt-3 text-center text-[15px] text-muted">The host may have removed this co-guest. Ask them to send a fresh link.</p>
      </Shell>
    );
  }
  return <GuestFlow key={guest.id} token={token} guest={guest} />;
}

function GuestFlow({ token, guest }: { token: string; guest: Guest }) {
  const store = useStore();
  const booking = store.bookingByToken(token)!;
  const property = store.property(booking.propertyId);
  const toast = useToast();
  const form = getFormForToken(store, token)!;
  const accent = form.accent;
  const [editing, setEditing] = useState(guest.status === "corrections" || guest.status === "in_progress" || guest.status === "invited");
  const [answers, setAnswers] = useState<Record<string, string>>({
    arrival: booking.arrival,
    departure: booking.departure,
    phone: guest.phone || booking.leadPhone,
    ...guest.answers,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState(0);
  const [coName, setCoName] = useState("");
  const [coError, setCoError] = useState("");

  const fields = form.fields.filter((field) => guest.role === "lead" || field.forRole === "all");
  const sections = SECTION_ORDER.filter((section) => fields.some((field) => field.section === section));
  const steps = ["welcome", ...sections, ...(guest.role === "lead" ? ["party" as const] : []), "review" as const];
  const current = steps[step];

  if (booking.status === "approved" || guest.status === "approved") {
    return (
      <Shell accent={accent}>
        <p className="text-center text-[12px] tracking-[0.16em] uppercase" style={{ color: accent }}>{form.brandName}</p>
        <h1 className="mt-2 text-center font-display text-4xl">You’re checked in</h1>
        <p className="mt-3 text-center text-[15px] text-muted">
          {property?.name ?? "Your stay"} · {formatDate(booking.arrival)} – {formatDate(booking.departure)}. Arrive after {property?.checkInTime ?? "check-in"}.
        </p>
        {booking.reviewNote ? <p className="mx-auto mt-4 max-w-md rounded-2xl bg-white px-4 py-3 text-center text-[14px]">{booking.reviewNote}</p> : null}
      </Shell>
    );
  }

  if ((booking.status === "rejected" || guest.status === "rejected") && !editing) {
    return (
      <Shell accent={accent}>
        <h1 className="text-center font-display text-4xl" style={{ color: accent }}>Check-in was not accepted</h1>
        <p className="mx-auto mt-4 max-w-md text-center text-[15px] leading-relaxed">{guest.correctionNote || booking.reviewNote || "Please contact your host."}</p>
      </Shell>
    );
  }

  if (guest.status === "submitted" && !editing) {
    return (
      <Shell accent={accent}>
        <h1 className="text-center font-display text-4xl">Sent to {form.brandName}</h1>
        <p className="mx-auto mt-3 max-w-md text-center text-[15px] text-muted">Your host is reviewing the details. If something needs a change, they’ll send this link back with a note.</p>
        <div className="mt-6 text-center">
          <button type="button" className="h-10 rounded-full px-5 text-white" style={{ background: accent }} onClick={() => setEditing(true)}>
            Update submission
          </button>
        </div>
      </Shell>
    );
  }

  function setAnswer(id: string, value: string) {
    setAnswers((currentAnswers) => ({ ...currentAnswers, [id]: value }));
    setErrors((currentErrors) => ({ ...currentErrors, [id]: "" }));
  }

  function validate(scope?: string) {
    const next: Record<string, string> = {};
    const list = scope ? fields.filter((field) => field.section === scope) : fields;
    for (const field of list) {
      if (field.id === "whatsapp" && answers.whatsappSame === "yes") continue;
      if (!field.required) continue;
      const value = answers[field.id] ?? "";
      if (field.type === "rules" && value !== "accepted") next[field.id] = "Accept the house rules to continue.";
      else if ((field.type === "file" || field.type === "camera" || field.type === "signature") && !value) next[field.id] = "This is required.";
      else if (field.type === "phone" && !isPhone(value)) next[field.id] = "Enter a 10-digit mobile number.";
      else if (!String(value).trim()) next[field.id] = "This is required.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function goNext() {
    if (current !== "welcome" && current !== "party" && current !== "review" && !validate(current)) return;
    setStep((value) => Math.min(steps.length - 1, value + 1));
  }

  function submit() {
    if (!validate()) {
      const firstBad = fields.find((field) => {
        if (field.id === "whatsapp" && answers.whatsappSame === "yes") return false;
        if (!field.required) return false;
        const value = answers[field.id] ?? "";
        if (field.type === "rules") return value !== "accepted";
        if (field.type === "phone") return !isPhone(value);
        return !value;
      });
      if (firstBad) {
        const index = steps.indexOf(firstBad.section);
        if (index >= 0) setStep(index);
      }
      toast("A few required details are still missing");
      return;
    }
    const payload = { ...answers };
    if (payload.whatsappSame === "yes") payload.whatsapp = payload.phone ?? "";
    const message = store.saveGuest(token, guest.id, payload, true);
    if (message) toast(message);
    else setEditing(false);
  }

  return (
    <Shell accent={accent}>
      <p className="text-center text-[12px] tracking-[0.16em] uppercase" style={{ color: accent }}>{form.brandName}</p>
      <h1 className="mt-2 text-center font-display text-[28px] leading-tight sm:text-[34px]" style={{ color: accent }}>{form.headline}</h1>
      <p className="mx-auto mt-3 max-w-lg text-center text-[13px] text-muted">
        Step {step + 1} of {steps.length}
        {guest.role === "co" ? ` · Checking in ${guest.name}` : ""}
      </p>
      {guest.status === "corrections" && (guest.correctionNote || guest.docFlags.length) ? (
        <div className="mt-4 rounded-3xl bg-[#fff4df] px-4 py-3 text-[14px] text-[#8a5a10]">
          <p className="font-medium">Your host asked for a correction</p>
          <p className="mt-1">{guest.correctionNote}</p>
          {guest.docFlags.length ? (
            <p className="mt-1">
              Please replace: {guest.docFlags.map((id) => fields.find((field) => field.id === id)?.label ?? id).join(", ")}.
            </p>
          ) : null}
        </div>
      ) : null}

      {current === "welcome" ? (
        <section className="card mt-6">
          <p className="text-[15px] leading-relaxed">{form.intro}</p>
          <dl className="mt-4 text-[14px]">
            <div className="flex justify-between gap-4 border-b border-line py-2"><dt className="text-muted">Property</dt><dd className="text-right">{property?.name ?? "Confirmed stay"}{property ? `, ${property.city}` : ""}</dd></div>
            <div className="flex justify-between gap-4 border-b border-line py-2"><dt className="text-muted">Dates</dt><dd className="text-right">{formatDate(booking.arrival)} – {formatDate(booking.departure)} · {nights(booking.arrival, booking.departure)} nights</dd></div>
            <div className="flex justify-between gap-4 py-2"><dt className="text-muted">Check-in</dt><dd className="text-right">{property?.checkInTime ?? "—"} · Checkout {property?.checkOutTime ?? "—"}</dd></div>
          </dl>
        </section>
      ) : null}

      {sections.includes(current as (typeof sections)[number]) ? (
        <div className="mt-5 space-y-4">
          <h2 className="font-display text-[26px]">{SECTION_LABEL[current as keyof typeof SECTION_LABEL]}</h2>
          {fields
            .filter((field) => field.section === current)
            .filter((field) => !(field.id === "whatsapp" && answers.whatsappSame === "yes"))
            .map((field) => (
              <FieldBlock
                key={field.id}
                field={field}
                value={field.id === "arrival" ? booking.arrival : field.id === "departure" ? booking.departure : answers[field.id] ?? ""}
                error={errors[field.id]}
                locked={field.id === "arrival" || field.id === "departure"}
                rules={field.type === "rules" ? rulesForField(field, property) : []}
                flagged={guest.docFlags.includes(field.id)}
                onChange={(value) => setAnswer(field.id, value)}
              />
            ))}
        </div>
      ) : null}

      {current === "party" ? (
        <section className="card mt-5">
          <h2 className="font-display text-[26px]">Travelling with someone?</h2>
          <p className="mt-1 text-[14px] text-muted">Each person gets their own link for identity photos. You can submit yours before they finish.</p>
          <div className="mt-4 space-y-3">
            {booking.guests.filter((item) => item.role === "co").map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-cream px-3 py-3">
                <div>
                  <p className="font-medium">{item.name}</p>
                  <p className="text-[12px] text-muted">{item.status === "submitted" || item.status === "approved" ? "Submitted" : "Waiting on them"}</p>
                </div>
                <div className="flex gap-3 text-[13px]">
                  <button
                    type="button"
                    className="text-pine"
                    onClick={() => {
                      navigator.clipboard.writeText(checkinUrl(token, item.id));
                      toast("Co-guest link copied");
                    }}
                  >
                    Copy link
                  </button>
                  <button type="button" className="text-[#9c3b32]" onClick={() => store.removeCoGuest(booking.id, item.id)}>Remove</button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <input className={controlClass} placeholder="Co-guest name" value={coName} onChange={(event) => setCoName(event.target.value)} />
            <button
              type="button"
              className="h-11 rounded-full px-4 text-white"
              style={{ background: accent }}
              onClick={() => {
                const result = store.addCoGuest(booking.id, coName);
                if (result.error) setCoError(result.error);
                else {
                  setCoName("");
                  setCoError("");
                  if (result.guest) {
                    navigator.clipboard.writeText(checkinUrl(token, result.guest.id));
                    toast("Link copied for " + result.guest.name);
                  }
                }
              }}
            >
              Add and copy link
            </button>
          </div>
          {coError ? <p className="mt-2 text-[13px] text-[#9c3b32]">{coError}</p> : null}
        </section>
      ) : null}

      {current === "review" ? (
        <section className="card mt-5">
          <h2 className="font-display text-[26px]">Review before you send</h2>
          <dl className="mt-3 space-y-2 text-[14px]">
            {fields.map((field) => {
              if (field.id === "whatsapp" && answers.whatsappSame === "yes") return null;
              const value = field.id === "arrival" ? booking.arrival : field.id === "departure" ? booking.departure : answers[field.id];
              const file = parseFile(value);
              return (
                <div key={field.id} className="border-b border-line py-2">
                  <dt className="text-[12px] text-muted">{field.label}</dt>
                  <dd>{file ? file.name : field.type === "signature" && value ? "Signature added" : field.type === "rules" ? (value === "accepted" ? "Accepted" : "Not accepted") : value || "—"}</dd>
                  {errors[field.id] ? <dd className="text-[12px] text-[#9c3b32]">{errors[field.id]}</dd> : null}
                </div>
              );
            })}
          </dl>
        </section>
      ) : null}

      <div className="mt-6 flex flex-wrap justify-between gap-3">
        <button type="button" className="h-10 rounded-full px-4 text-pine" onClick={() => setStep((value) => Math.max(0, value - 1))} disabled={step === 0}>
          Back
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            className="h-10 rounded-full border border-mist bg-white px-4 text-[14px] text-pine"
            onClick={() => {
              const message = store.saveGuest(token, guest.id, answers, false);
              toast(message || "Draft saved on this browser");
            }}
          >
            Save draft
          </button>
          {current === "review" ? (
            <button type="button" className="h-10 rounded-full px-5 text-white" style={{ background: accent }} onClick={submit}>
              Submit
            </button>
          ) : (
            <button type="button" className="h-10 rounded-full px-5 text-white" style={{ background: accent }} onClick={goNext}>
              Continue
            </button>
          )}
        </div>
      </div>
      <p className="mx-auto mt-6 max-w-lg text-center text-[11px] leading-relaxed text-[#8A8178]">
        Do not submit card numbers, PINs, OTPs, or passwords. This prototype stores your answers only in this browser.
        {store.loggedIn ? <> <Link className="underline" to={`/app/bookings/${booking.id}`}>Back to host view</Link></> : null}
      </p>
    </Shell>
  );
}

function Shell({ children, accent }: { children: React.ReactNode; accent: string }) {
  return (
    <div className="min-h-screen bg-cream text-ink">
      <main className="mx-auto w-full max-w-[760px] px-4 py-10 sm:px-6 sm:py-14">{children}</main>
      <style>{`.card{border-radius:16px;background:#fff;border:1px solid #e2e8f0;padding:16px 18px} :root{--accent:${accent}}`}</style>
    </div>
  );
}

function FieldBlock({
  field,
  value,
  error,
  locked,
  rules,
  flagged,
  onChange,
}: {
  field: FormField;
  value: string;
  error?: string;
  locked?: boolean;
  rules: string[];
  flagged?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <section className="card">
      <p className="mb-1.5 text-[13px] font-medium text-lagoon">
        {field.label}
        {field.required ? <span className="text-[#C4483A]"> *</span> : null}
      </p>
      {flagged ? <p className="mb-2 text-[12px] text-[#9c3b32]">Your host asked you to replace this.</p> : null}
      {field.type === "select" ? (
        <select className={controlClass} value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">Select</option>
          {(field.options ?? []).map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : null}
      {field.type === "text" || field.type === "phone" ? (
        <input className={controlClass} value={value} placeholder={field.placeholder} onChange={(event) => onChange(event.target.value)} />
      ) : null}
      {field.type === "textarea" ? (
        <textarea className={`${controlClass} h-28 rounded-3xl py-3`} value={value} onChange={(event) => onChange(event.target.value)} />
      ) : null}
      {field.type === "date" ? (
        <input type="date" className={controlClass} value={value} readOnly={locked} onChange={(event) => onChange(event.target.value)} />
      ) : null}
      {field.type === "checkbox" ? (
        <label className="flex items-start gap-2 text-[14px]">
          <input type="checkbox" className="mt-1 accent-[#2F6BFF]" checked={value === "yes"} onChange={(event) => onChange(event.target.checked ? "yes" : "")} />
          <span>{field.placeholder || field.label}</span>
        </label>
      ) : null}
      {field.type === "file" ? <Upload value={value} onChange={onChange} /> : null}
      {field.type === "camera" ? <Camera value={value} onChange={onChange} /> : null}
      {field.type === "rules" ? (
        <div>
          <ul className="list-disc space-y-1 pl-5 text-[14px] leading-relaxed">
            {rules.map((rule) => <li key={rule}>{rule}</li>)}
          </ul>
          <label className="mt-3 flex items-start gap-2 text-[13px] leading-relaxed">
            <input type="checkbox" className="mt-1 accent-[#2F6BFF]" checked={value === "accepted"} onChange={(event) => onChange(event.target.checked ? "accepted" : "")} />
            <span>I accept the house rules. I understand that breaking them can end the stay.</span>
          </label>
        </div>
      ) : null}
      {field.type === "signature" ? <Signature value={value} onChange={onChange} /> : null}
      {locked ? <p className="mt-2 text-[12px] text-muted">Taken from the booking your host created.</p> : null}
      {field.help ? <p className="mt-2 text-[12px] text-muted">{field.help}</p> : null}
      {error ? <p className="mt-2 text-[12px] text-[#9c3b32]">{error}</p> : null}
    </section>
  );
}

function Upload({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const file = parseFile(value);
  return (
    <div className="rounded-2xl border border-dashed border-[#C9D5DE] p-3">
      {file ? <img src={file.dataUrl} alt="" className="mb-3 max-h-40 rounded-xl object-cover" /> : null}
      <label className="flex h-10 cursor-pointer items-center justify-center rounded-full border border-mist bg-white text-[13px] text-pine">
        {file ? file.name : "Upload file"}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (event) => {
            const picked = event.target.files?.[0];
            if (!picked) return;
            const dataUrl = await fileToDataUrl(picked);
            onChange(JSON.stringify({ name: picked.name, dataUrl }));
          }}
        />
      </label>
    </div>
  );
}

function Camera({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const file = parseFile(value);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user" } })
      .then((next) => {
        if (cancelled) {
          next.getTracks().forEach((track) => track.stop());
          return;
        }
        stream = next;
        if (videoRef.current) videoRef.current.srcObject = next;
      })
      .catch(() => setCameraError("Camera is blocked or unavailable. You can upload a photo, but your host may ask for a live capture."));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [open]);

  return (
    <div className="rounded-2xl border border-dashed border-[#C9D5DE] p-3">
      {file ? <img src={file.dataUrl} alt="Live" className="mb-3 max-h-48 rounded-xl object-cover" /> : null}
      <div className="flex flex-col gap-2">
        <button type="button" className="h-10 rounded-full border border-mist bg-white text-[13px] text-pine" onClick={() => { setCameraError(""); setOpen(true); }}>
          Capture with camera
        </button>
        <label className="flex h-10 cursor-pointer items-center justify-center rounded-full border border-mist bg-white text-[13px] text-pine">
          Upload a photo instead
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (event) => {
              const picked = event.target.files?.[0];
              if (!picked) return;
              const dataUrl = await fileToDataUrl(picked);
              onChange(JSON.stringify({ name: picked.name, dataUrl }));
            }}
          />
        </label>
      </div>
      <p className="mt-2 text-[12px] text-muted">Gallery uploads can be rejected.</p>
      {open ? (
        <div className="mt-3">
          {cameraError ? <p className="text-[13px] text-[#9c3b32]">{cameraError}</p> : <video ref={videoRef} autoPlay playsInline className="w-full rounded-2xl bg-ink" />}
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              className="h-10 rounded-full bg-ink px-4 text-[13px] text-cream"
              onClick={() => {
                const video = videoRef.current;
                if (!video) return;
                const canvas = document.createElement("canvas");
                canvas.width = video.videoWidth || 640;
                canvas.height = video.videoHeight || 480;
                canvas.getContext("2d")?.drawImage(video, 0, 0);
                onChange(JSON.stringify({ name: "live-photo.jpg", dataUrl: canvas.toDataURL("image/jpeg", 0.72) }));
                setOpen(false);
              }}
            >
              Use this photo
            </button>
            <button type="button" className="h-10 px-3 text-[13px] text-lagoon" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Signature({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (value) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = value;
    }
  }, [value]);

  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={640}
        height={180}
        className="h-36 w-full touch-none rounded-xl border border-[#E3E8EE] bg-white"
        onPointerDown={(event) => {
          drawing.current = true;
          const ctx = canvasRef.current?.getContext("2d");
          if (!ctx) return;
          const p = point(event);
          ctx.strokeStyle = "#1C2B33";
          ctx.lineWidth = 2.4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
        }}
        onPointerMove={(event) => {
          if (!drawing.current) return;
          const ctx = canvasRef.current?.getContext("2d");
          if (!ctx) return;
          const p = point(event);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }}
        onPointerUp={() => {
          drawing.current = false;
          if (canvasRef.current) onChange(canvasRef.current.toDataURL("image/png"));
        }}
      />
      <div className="mt-2 text-right">
        <button
          type="button"
          className="text-[13px] text-pine"
          onClick={() => {
            const canvas = canvasRef.current;
            const ctx = canvas?.getContext("2d");
            if (!canvas || !ctx) return;
            ctx.fillStyle = "#fff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            onChange("");
          }}
        >
          Clear
        </button>
      </div>
    </div>
  );
}
