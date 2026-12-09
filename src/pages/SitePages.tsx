import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { isEmail } from "../lib";
import "../landing.css";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mh">
      <div className="mh-bar">Mehmaaan Nawazi, reimagined</div>
      <header className="mh-header">
        <nav className="mh-nav">
          <Link to="/" className="mh-brand"><span className="mh-mark">म</span><span>mehmaaan</span></Link>
          <Link className="mh-btn" to="/?register=1">Early Access ↗</Link>
        </nav>
      </header>
      <main className="mh-page">{children}</main>
    </div>
  );
}

export function WritePage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "");
    const message = String(data.get("message") || "");
    if (!isEmail(email) || message.trim().length < 8) {
      setError("Add a valid email and a short note.");
      return;
    }
    const notes = JSON.parse(localStorage.getItem("mehmaan-notes") || "[]") as object[];
    localStorage.setItem("mehmaan-notes", JSON.stringify([{ email, message, at: new Date().toISOString() }, ...notes]));
    setSent(true);
  }
  return (
    <Shell>
      <p className="mh-kicker">Write to us</p>
      <h1>A note for the hosts of mehmaaan.</h1>
      {sent ? (
        <div className="mh-success">
          <p>Received. We’ll reply to the email you left. Meanwhile, you can register for early access.</p>
          <Link className="mh-btn" to="/?register=1">Early Access ↗</Link>
        </div>
      ) : (
        <form className="mh-form" onSubmit={submit}>
          <label>Email<input name="email" placeholder="you@stay.com" /></label>
          <label>Message<textarea name="message" placeholder="Tell us about your property" /></label>
          {error ? <p className="mh-error">{error}</p> : null}
          <button className="mh-btn" type="submit">Send</button>
        </form>
      )}
    </Shell>
  );
}

export function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const privacy = kind === "privacy";
  return (
    <Shell>
      <p className="mh-kicker">{privacy ? "Privacy policy" : "Terms of use"}</p>
      <h1>{privacy ? "Your guests’ data. Only yours." : "Terms of use"}</h1>
      {privacy ? (
        <>
          <p>Guest details, identity photos, and signatures collected through a check-in link are stored for the host who created the booking. Mehmaaan does not sell that information.</p>
          <p>In this prototype, the information stays in the browser you are using. A future hosted version will keep each host’s records separate.</p>
          <p>Do not submit card numbers, PINs, OTPs, or passwords in a check-in form.</p>
        </>
      ) : (
        <>
          <p>Early access is a preview of the host workspace: properties, bookings, check-in links, guest review, and message drafts.</p>
          <p>The 15-day trial and the 51% early registration offer apply to accounts created by 31 December 2026. Pricing after the trial will be confirmed before any charge.</p>
          <p>Hosts are responsible for the documents they request from guests and for how they use them.</p>
        </>
      )}
    </Shell>
  );
}
