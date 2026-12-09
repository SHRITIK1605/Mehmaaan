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
              <strong>30 Day Free Trial</strong>
              + 51% OFF on Early Registrations by 31st Dec 2026
            </p>
            <button className="mh-btn" type="button" onClick={onClose}>
              Back to mehmaaan
            </button>
          </div>
        ) : (
          <form className="mh-form" onSubmit={submit}>
            <p className="mh-kicker">Early access</p>
            <h2 id={titleId}>Register for early access</h2>
            <p className="mh-offer" role="note">
              <strong>30 Day Free Trial</strong>
              + 51% OFF on Early Registrations by 31st Dec 2026
            </p>
            <p className="mh-modal-lead">Name and a way to reach you. Everything else can wait.</p>
            <label>
              <span className="mh-field-name">Name</span>
              <input
                ref={nameRef}
                name="name"
                autoComplete="name"
                value={fields.name}
                onChange={(event) => set("name", event.target.value)}
                placeholder="Your name"
                required
              />
            </label>
            <label>
              <span className="mh-field-name">Contact</span>
              <input
                name="contact"
                autoComplete="email"
                inputMode="email"
                value={fields.contact}
                onChange={(event) => set("contact", event.target.value)}
                placeholder="Phone or email"
                required
              />
            </label>
            <label>
              <span className="mh-field-name">Company name <em>optional</em></span>
              <input
                name="company"
                autoComplete="organization"
                value={fields.company}
                onChange={(event) => set("company", event.target.value)}
                placeholder="Company name"
              />
            </label>
            <label>
              <span className="mh-field-name">Property name / link <em>optional</em></span>
              <input
                name="property"
                value={fields.property}
                onChange={(event) => set("property", event.target.value)}
                placeholder="Property name or website"
              />
            </label>
            <label>
              <span className="mh-field-name">Message <em>optional</em></span>
              <textarea
                name="message"
                value={fields.message}
                onChange={(event) => set("message", event.target.value)}
                placeholder="Tell us about your stay"
              />
            </label>
            {error ? <p className="mh-error">{error}</p> : null}
            <button className="mh-btn" type="submit" disabled={sending}>
              {sending ? "Saving…" : "Early Access Registration ↗"}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
