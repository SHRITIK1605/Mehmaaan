import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isEmail, isPhone, asset } from "../lib";

type Props = {
  onClose: () => void;
  variant?: "register" | "founders";
  /** render in the page (no overlay, no close button) */
  inline?: boolean;
  /** hide the "Speak to an expert" panel */
  plain?: boolean;
};

const empty = {
  name: "",
  contact: "",
  company: "",
  property: "",
  message: "",
};

export function EarlyAccessModal({ onClose, variant = "register", inline = false, plain = false }: Props) {
  const founders = variant === "founders";
  const titleId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const contactRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const [badField, setBadField] = useState<"" | "name" | "contact">("");
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [fields, setFields] = useState(empty);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [ptype, setPtype] = useState("");
  const [rooms, setRooms] = useState("");
  const [showNote, setShowNote] = useState(false);

  useEffect(() => {
    if (inline) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (noteRef.current || nameRef.current)?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeRef.current();
    }
    window.addEventListener("keydown", onKey);

    // Mobile keyboards shrink the visible area without resizing the page:
    // pin the modal to the visible area and keep the focused field in view.
    const vv = window.visualViewport;
    function fit() {
      const modal = modalRef.current;
      if (!modal || !vv) return;
      modal.style.top = `${vv.offsetTop}px`;
      modal.style.height = `${vv.height}px`;
    }
    function onFocus(event: FocusEvent) {
      const target = event.target as HTMLElement | null;
      if (!target || !target.matches("input, textarea")) return;
      window.setTimeout(() => target.scrollIntoView({ block: "center", behavior: "smooth" }), 250);
    }
    fit();
    vv?.addEventListener("resize", fit);
    vv?.addEventListener("scroll", fit);
    document.addEventListener("focusin", onFocus);
    return () => {
      vv?.removeEventListener("resize", fit);
      vv?.removeEventListener("scroll", fit);
      document.removeEventListener("focusin", onFocus);
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, []);

  function set(key: keyof typeof empty, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (founders) return sendNote();
    const name = fields.name.trim();
    const contact = fields.contact.trim();
    if (name.length < 2) {
      setError("Add your name.");
      setBadField("name");
      nameRef.current?.focus();
      return;
    }
    if (!isEmail(contact) && !isPhone(contact)) {
      const looksLikeEmail = /[@a-z]/i.test(contact);
      setError(
        !contact
          ? "Add a phone number or email so we can reach you."
          : looksLikeEmail
            ? "Invalid email. Please check it, e.g. name@example.com."
            : "Invalid phone number. Please enter a 10-digit mobile number.",
      );
      setBadField("contact");
      contactRef.current?.focus();
      return;
    }
    setError("");
    setBadField("");
    setSending(true);
    try {
      const response = await fetch(asset("api/early-access"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contact,
          company: fields.company.trim(),
          property: founders ? "Note to founders" : fields.property.trim(),
          message: founders
            ? fields.message.trim()
            : [ptype && `Type: ${ptype}`, rooms && `Rooms: ${rooms}`, fields.message.trim()].filter(Boolean).join(" · "),
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || payload.ok === false) {
        setError(payload.error || "We couldn’t save that. Please try again.");
        setSending(false);
        return;
      }
      setDone(true);
    } catch {
      setError("We couldn’t save that. Please try again.");
      setSending(false);
    }
  }

  async function sendNote() {
    const message = fields.message.trim();
    if (message.length < 3) {
      setError("Write a few words first.");
      noteRef.current?.focus();
      return;
    }
    setError("");
    setSending(true);
    try {
      const response = await fetch(asset("api/early-access"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ property: "Note to founders", message }),
      });
      const payload = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || payload.ok === false) {
        setError(payload.error || "We couldn’t send that. Please try again.");
        setSending(false);
        return;
      }
      setDone(true);
    } catch {
      setError("We couldn’t send that. Please try again.");
      setSending(false);
    }
  }

  const dialog = (
      <div
        className={`${founders || done ? "mh-dialog" : "mh-dialog m4-demo"}${inline ? " m4-inline" : ""}${plain ? " m4-plain" : ""}`}
        role={inline ? undefined : "dialog"}
        aria-modal={inline ? undefined : true}
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {inline ? null : (
          <button className="mh-modal-close" type="button" onClick={onClose} aria-label="Close">
            ×
          </button>
        )}
        {done ? (
          <div className="mh-modal-success">
            <img className="mh-success-art" src={asset("/landing/welcome-done.svg")} alt="" />
            {founders ? (
              <>
                <h2 id={titleId}>Thank you. We read every note.</h2>
                <p>Your words went straight to the founders.</p>
              </>
            ) : (
              <>
                <h2 id={titleId}>Thank you, {fields.name.trim().split(/\s+/)[0]}. Your demo is on its way.</h2>
                <p>Our team will reach out at {fields.contact.trim()} to pick a time that suits you.</p>
              </>
            )}
            <button className="mh-btn mh-submit" type="button" onClick={onClose}>
              Back to mehmaaan
            </button>
          </div>
        ) : (
          founders ? (
            <form className="mh-form mh-form-note" onSubmit={submit}>
              <h2 id={titleId} className="mh-form-title">Write to the founders</h2>
              <textarea
                ref={noteRef}
                name="message"
                aria-label="Your note to the founders"
                value={fields.message}
                onChange={(event) => { set("message", event.target.value); if (error) setError(""); }}
                placeholder="What works, what doesn’t, what you wish existed…"
              />
              {error ? <p className="mh-error" role="alert">{error}</p> : null}
              <button className="mh-btn mh-submit" type="submit" disabled={sending}>
                {sending ? "Sending…" : "Send"}
                {sending ? null : (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <path d="M3.5 10.5L10.5 3.5M10.5 3.5H5M10.5 3.5V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            </form>
          ) : (
          <div className="m4-demo-grid">
          {founders || plain ? null : (
            <aside className="m4-demo-side">
              <p className="m4-demo-kick">Speak to an expert</p>
              <h3>See mehmaaan in action</h3>
              <p>In a relaxed, zero-pressure call, our team will show you how Mehmaaan makes every stay feel personal and grows your revenue, with average results like:</p>
              <ul>
                <li><b>74%</b><span>online check-in ratio</span></li>
                <li><b>₹23.5K</b><span>uplift per month</span></li>
                <li><b>500+</b><span>hours gained annually</span></li>
              </ul>
            </aside>
          )}
          <form className="mh-form mh-form-simple" onSubmit={submit}>
            {founders ? (
              <>
                <h2 id={titleId} className="mh-form-title">Write to the founders</h2>
                <p className="mv-founders-sub">Running a homestay or hotel? Tell us what works, what doesn’t and what you wish existed. We read every note.</p>
              </>
            ) : (
              <>
                <p className="m4-lead-kick"><i aria-hidden="true" />Takes under a minute</p>
                <p className="m4-lead-h">Book your personal demo</p>
                <h2 id={titleId} className="mh-form-title">Name and a way to reach you. Everything else can wait.</h2>
              </>
            )}
            <input
              ref={nameRef}
              aria-invalid={badField === "name"}
              name="name"
              aria-label="Name"
              autoComplete="name"
              value={fields.name}
              onChange={(event) => {
                set("name", event.target.value);
                if (badField === "name") { setBadField(""); setError(""); }
              }}
              placeholder="Your name"
              required
            />
            {badField === "name" ? <p className="mh-error mh-field-error" role="alert">{error}</p> : null}
            <input
              ref={contactRef}
              aria-invalid={badField === "contact"}
              aria-describedby={badField === "contact" ? "mh-contact-error" : undefined}
              name="contact"
              aria-label="Phone or email"
              autoComplete="email"
              inputMode="email"
              value={fields.contact}
              onChange={(event) => {
                set("contact", event.target.value);
                if (badField === "contact") { setBadField(""); setError(""); }
              }}
              placeholder="Phone or email"
              required
            />
            {badField === "contact" ? <p className="mh-error mh-field-error" id="mh-contact-error" role="alert">{error}</p> : null}
            {founders ? (
              <textarea
                name="message"
                aria-label="Your thoughts"
                value={fields.message}
                onChange={(event) => set("message", event.target.value)}
                placeholder="Your thoughts, ideas or problems you face as a host"
              />
            ) : (<>
              <input
                name="property"
                aria-label="Property name or website (optional)"
                value={fields.property}
                onChange={(event) => set("property", event.target.value)}
                placeholder="Property name or website (optional)"
              />
              <fieldset className="m4-chips">
                <legend>Your property</legend>
                <div>
                  {["Homestay", "Villa", "Boutique hotel", "Hotel", "Hostel"].map((t) => (
                    <button key={t} type="button" aria-pressed={ptype === t} className={ptype === t ? "on" : ""} onClick={() => setPtype(ptype === t ? "" : t)}>{t}</button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="m4-chips">
                <legend>Rooms</legend>
                <div>
                  {["1–5", "6–15", "16–40", "40+"].map((t) => (
                    <button key={t} type="button" aria-pressed={rooms === t} className={rooms === t ? "on" : ""} onClick={() => setRooms(rooms === t ? "" : t)}>{t}</button>
                  ))}
                </div>
              </fieldset>
              {showNote ? (
                <textarea
                  name="message"
                  aria-label="Message (optional)"
                  autoFocus
                  value={fields.message}
                  onChange={(event) => set("message", event.target.value)}
                  placeholder="What would you like to see on the demo?"
                />
              ) : (
                <button type="button" className="m4-addnote" onClick={() => setShowNote(true)}>+ Add a note (optional)</button>
              )}
            </>)}
            {error && !badField ? <p className="mh-error" role="alert">{error}</p> : null}
            <button className="mh-btn mh-submit" type="submit" disabled={sending}>
              {sending ? (founders ? "Sending…" : "Booking…") : founders ? "Send to founders" : "Book my demo"}
              {sending ? null : (
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M3.5 10.5L10.5 3.5M10.5 3.5H5M10.5 3.5V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
            {founders ? null : (
              <p className="m4-lead-trust">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
                We’ll reach out on WhatsApp or email to pick a time. No spam, ever.
              </p>
            )}
          </form>
          </div>
          )
        )}
      </div>
  );

  if (inline) return dialog;

  return createPortal(
    <div className="mh-modal" ref={modalRef} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      {dialog}
    </div>,
    document.body,
  );
}
