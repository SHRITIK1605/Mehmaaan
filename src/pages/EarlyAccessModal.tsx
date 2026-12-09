import { FormEvent, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isEmail, isPhone } from "../lib";

type Props = {
  onClose: () => void;
};

const empty = {
  name: "",
  contact: "",
  company: "",
  property: "",
  message: "",
};

export function EarlyAccessModal({ onClose }: Props) {
  const titleId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [fields, setFields] = useState(empty);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [more, setMore] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    nameRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => {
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
    const name = fields.name.trim();
    const contact = fields.contact.trim();
    if (name.length < 2) {
      setError("Add your name.");
      nameRef.current?.focus();
      return;
    }
    if (!isEmail(contact) && !isPhone(contact)) {
      setError("Add a phone number or email so we can reach you.");
      return;
    }
    setError("");
    setSending(true);
    try {
      const response = await fetch("/api/early-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contact,
          company: fields.company.trim(),
          property: fields.property.trim(),
          message: fields.message.trim(),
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

  return createPortal(
    <div className="mh-modal" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        className="mh-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="mh-modal-close" type="button" onClick={onClose} aria-label="Close">
          ×
        </button>
        {done ? (
          <div className="mh-modal-success">
            <p className="mh-kicker">Early access</p>
            <h2 id={titleId}>You’re on the list.</h2>
            <p>We’ll write to {fields.contact.trim()} before 31 December 2026.</p>
            <p className="mh-offer">
              <strong>15 Day Free Trial</strong>
              + 51% OFF on Early Registrations by 31st Dec 2026
            </p>
            <button className="mh-btn" type="button" onClick={onClose}>
              Back to mehmaaan
            </button>
          </div>
        ) : (
          <form className="mh-form mh-form-simple" onSubmit={submit}>
            <h2 id={titleId}>Name and a way to reach you.</h2>
            <p className="mh-modal-lead">Everything else can wait.</p>
            <input
              ref={nameRef}
              name="name"
              aria-label="Name"
              autoComplete="name"
              value={fields.name}
              onChange={(event) => set("name", event.target.value)}
              placeholder="Your name"
              required
            />
            <input
              name="contact"
              aria-label="Phone or email"
              autoComplete="email"
              inputMode="email"
              value={fields.contact}
              onChange={(event) => set("contact", event.target.value)}
              placeholder="Phone or email"
              required
            />
            {more ? (
              <>
                <input
                  name="company"
                  aria-label="Company name (optional)"
                  autoComplete="organization"
                  value={fields.company}
                  onChange={(event) => set("company", event.target.value)}
                  placeholder="Company name (optional)"
                />
                <input
                  name="property"
                  aria-label="Property name or link (optional)"
                  value={fields.property}
                  onChange={(event) => set("property", event.target.value)}
                  placeholder="Property name or website (optional)"
                />
                <textarea
                  name="message"
                  aria-label="Message (optional)"
                  value={fields.message}
                  onChange={(event) => set("message", event.target.value)}
                  placeholder="Anything you’d like us to know (optional)"
                />
              </>
            ) : (
              <button className="mh-more" type="button" onClick={() => setMore(true)}>
                + Add property details <span>optional</span>
              </button>
            )}
            {error ? <p className="mh-error">{error}</p> : null}
            <button className="mh-btn mh-submit" type="submit" disabled={sending}>
              {sending ? "Saving…" : "Get early access"}
              {sending ? null : (
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M3.5 10.5L10.5 3.5M10.5 3.5H5M10.5 3.5V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
            <p className="mh-offer-line">
              <strong>15 Day Free Trial</strong> + 51% OFF on early registrations by 31st Dec 2026
            </p>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
