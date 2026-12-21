import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { EarlyAccessModal } from "./EarlyAccessModal";
import "../landing.css";
import "../landing-v2.css";
import "../landing-v3.css";
import "../landing-v4.css";
import { asset } from "../lib";

const SITE = "https://mehmaaan.in";
const GUIDES = [
  { href: `${SITE}/blog/web-check-in-for-homestays`, label: "Web check-in guide" },
  { href: `${SITE}/blog/form-c-foreign-guests-homestay-india`, label: "Form C for foreign guests" },
  { href: `${SITE}/blog/homestay-crm-repeat-guests`, label: "Homestay CRM" },
  { href: `${SITE}/blog`, label: "All guides" },
];

function Brand({ small = false }: { small?: boolean }) {
  return (
    <span className="mh-brand" style={small ? { fontSize: 11, letterSpacing: "-0.66px", color: "#6b7067" } : undefined}>
      <span className="mh-mark" style={small ? { color: "#6b7067" } : undefined}>म</span>
      {!small ? <span>mehmaaan</span> : null}
    </span>
  );
}

/* Bold arrow that drifts up-right to nudge the click */
function NudgeArrow() {
  return (
    <svg className="mv-nudge" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M4.5 13.5L13 5M13 5H6.5M13 5V11.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* Small line icons (24 x 24, stroke) */
const PATHS: Record<string, ReactNode> = {
  wifi: <><path d="M5 12.5a10 10 0 0 1 14 0" /><path d="M8.5 16a5 5 0 0 1 7 0" /><path d="M2 9a15 15 0 0 1 20 0" /><circle cx="12" cy="19.5" r="1" fill="currentColor" /></>,
  food: <><path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10" /><path d="M17 21V3c-2 1-3.5 3.5-3.5 7 0 2 1.5 3 3.5 3" /></>,
  mountain: <><path d="m3 20 6.5-11 4 6.5 2.5-3.5L21 20Z" /><circle cx="17" cy="6" r="2" /></>,
  car: <><path d="M5 16V11l2-5h10l2 5v5" /><path d="M3 16h18v3H3z" /><circle cx="7.5" cy="13.5" r=".6" fill="currentColor" /><circle cx="16.5" cy="13.5" r=".6" fill="currentColor" /></>,
  upgrade: <><circle cx="12" cy="12" r="9" /><path d="m8 12 4-4 4 4M12 8v8" /></>,
  handshake: <><path d="m3 12 4-4 4 2 3-2 4 1 3 3" /><path d="m7 14 3 3c.6.6 1.4.6 2 0l5-5" /><path d="m10 13 2 2" /></>,
  star: <path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L3.2 9.4l6.1-.8Z" />,
  home: <><path d="M4 11 12 4l8 7" /><path d="M6 10v10h12V10" /></>,
  shield: <><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6Z" /><path d="m9 12 2 2 4-4" /></>,
  bell: <><path d="M4 18h16" /><path d="M6 18a6 6 0 0 1 12 0" /><path d="M12 9V7" /><circle cx="12" cy="6" r="1" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  key: <><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l2 2M15 8l2 2" /></>,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  map: <><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11Z" /><circle cx="12" cy="10" r="2.2" /></>,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
  phone: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  inbox: <><path d="M3 13h5l1.5 3h5L16 13h5" /><path d="M5 5h14l2 8v6H3v-6Z" /></>,
  users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></>,
  pen: <path d="M4 20h4L19 9l-4-4L4 16Z" />,
  layout: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></>,
  fire: <><path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .5 2 1.5 3 2.5 3-1-3 0-6 0-8Z" /></>,
  pool: <><path d="M3 18c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0" /><path d="M8 15V5a2 2 0 0 1 4 0M16 15V5a2 2 0 0 0-4 0M8 9h8" /></>,
  scooter: <><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="17" r="2.5" /><path d="M8.5 17H15l2-7h3M17 10l-1-4h-3" /><path d="M4 13h6l1 4" /></>,
  megaphone: <><path d="M4 10v4h3l8 4V6L7 10Z" /><path d="M18 9a4 4 0 0 1 0 6" /></>,
  send: <path d="M21 3 10 14M21 3l-7 18-4-7-7-4Z" />,
  gift: <><rect x="3.5" y="9" width="17" height="4" /><path d="M5 13v8h14v-8M12 9v12" /><path d="M12 9S10.5 4 8 4.5 7 9 12 9Zm0 0s1.5-5 4-4.5S17 9 12 9Z" /></>,
  sparkle: <path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Z" />,
};
function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg className="m3-ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

/* Adds .in to [data-rv] elements as they scroll into view */
function useReveal() {
  useEffect(() => {
    document.querySelector(".m3")?.classList.add("rv-on");
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-rv]"));
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}

function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setR(m.matches);
    const f = () => setR(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return r;
}

/* ---------------- Hero: one link, four moments ---------------- */

const MOMENTS = [
  { key: "checkin", label: "Check in", note: "Before arrival" },
  { key: "portal", label: "Explore the stay", note: "On arrival" },
  { key: "extras", label: "Book extras", note: "During the stay" },
  { key: "back", label: "Come back", note: "After checkout" },
] as const;

function ScreenCheckin() {
  return (
    <div className="m3-scr m3-ci">
      <div className="m3-ci-top"><span className="m3-logo">AG</span><div><b>Amaltas Grove</b><small>Web check-in · Step 3 of 3</small></div></div>
      <div className="m3-bar"><i /></div>
      <label>Full name<span className="m3-field">Riya Sharma</span></label>
      <label>Mobile number<span className="m3-field">+91 98•••• 4417 <em className="m3-ok"><Icon name="check" size={12} /> Verified</em></span></label>
      <label>ID document<span className="m3-field m3-up"><Icon name="shield" size={14} /> Aadhaar, front and back <em className="m3-ok"><Icon name="check" size={12} /></em></span></label>
      <label>Signature<span className="m3-field m3-sign"><svg viewBox="0 0 160 36" aria-hidden="true"><path className="m3-ink" d="M6 26c10-14 16-20 20-14s-6 16 2 12 12-18 18-14-2 14 6 12 10-10 16-10 6 10 14 8 12-8 22-10 18 4 36-2" /></svg></span></label>
      <span className="m3-pbtn">Finish check-in</span>
    </div>
  );
}

function ScreenPortal() {
  return (
    <div className="m3-scr m3-po">
      <div className="m3-po-hero">
        <Photo id="1566073771259-6a8506099945" w={600} className="m4-bgphoto" />
        <small>Amaltas Grove · Coorg</small>
        <b>Welcome, Riya</b>
        <span>Pool Villa 3 · 3 nights</span>
      </div>
      <div className="m3-po-grid">
        {[["wifi", "Wi-Fi"], ["food", "Dining"], ["fire", "Bonfire"], ["scooter", "Rentals"], ["pool", "Pool"], ["bell", "Need help"]].map(([i, l]) => (
          <span key={l}><Icon name={i} size={17} />{l}</span>
        ))}
      </div>
      <div className="m3-po-wifi"><Icon name="wifi" size={16} /><div><small>Wi-Fi password</small><b>coffee-hills-26</b></div><em>Copy</em></div>
      <div className="m3-po-row"><Icon name="clock" size={15} />Check-out by 11 AM · late checkout on request</div>
    </div>
  );
}

function ScreenExtras() {
  return (
    <div className="m3-scr m3-ex">
      <div className="m3-ex-head"><b>Make it special</b><small>Request in a tap, pay once confirmed</small></div>
      <div className="m3-ex-card up"><i className="ph ph-a" /><div><b>Pool Villa upgrade</b><small>Private plunge pool, coffee-estate view</small></div><em>+₹6,500<small>/night</small></em></div>
      <div className="m3-ex-card hot"><i className="ph ph-b" /><div><b>Bonfire &amp; BBQ</b><small>Tonight from 7 PM</small></div><em className="m3-reqpill"><Icon name="check" size={11} /> Requested</em></div>
      <div className="m3-ex-card"><i className="ph ph-c" /><div><b>Airport transfer</b><small>Mysuru airport → resort</small></div><em>₹2,200</em></div>
      <div className="m3-ex-card"><i className="ph ph-d" /><div><b>Kaapi Estate Café</b><small>Partner · 15% off with your code</small></div><em className="m3-code">AMAL15</em></div>
      <div className="m3-ex-foot"><Icon name="inbox" size={14} />My requests <span>1</span></div>
    </div>
  );
}

function ScreenBack() {
  return (
    <div className="m3-scr m3-bk">
      <div className="m3-bk-top"><Icon name="heart" size={22} /><b>Thank you, Riya</b><small>It was lovely hosting you.</small></div>
      <div className="m3-bk-stars" aria-label="5 stars">{[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ animationDelay: `${0.15 + i * 0.12}s` }}>★</span>)}</div>
      <div className="m3-bk-review">“Loved the morning chai on the deck.”</div>
      <div className="m3-bk-offer"><small>Book again, direct</small><b>10% off your next stay</b><span>Request dates</span></div>
      <div className="m3-bk-more"><small>Our other stays</small><div><i className="ph ph-a" /><i className="ph ph-c" /><i className="ph ph-b" /></div></div>
    </div>
  );
}

const SCREENS = [ScreenCheckin, ScreenPortal, ScreenExtras, ScreenBack];

function HeroPhone({ reduced }: { reduced: boolean }) {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || reduced) return;
    const t = window.setTimeout(() => setStep((s) => (s + 1) % MOMENTS.length), 3800);
    return () => window.clearTimeout(t);
  }, [step, paused, reduced]);

  return (
    <div className="m3-hv" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="m3-arch" aria-hidden="true"><div className="m3-arch-jaali" /></div>
      <div className="m3-phone" role="img" aria-label={`Guest phone, sample screen: ${MOMENTS[step].label}`}>
        <div className="m3-notch" />
        <div className="m3-url"><Icon name="link" size={11} />amaltasgrove.mehmaaan.in</div>
        <div className="m3-screens">
          {SCREENS.map((S, i) => (
            <div key={i} className={`m3-slide${i === step ? " on" : ""}${i < step ? " past" : ""}`} aria-hidden={i !== step}>
              <S />
            </div>
          ))}
        </div>
      </div>
      <div className={`m3-chip m3-chip-wa${step === 0 ? " show" : ""}`}>
        <div className="from"><i />Amaltas Grove · WhatsApp</div>
        Hi Riya, check in before you arrive and skip the desk 🌿
        <span>amaltasgrove.mehmaaan.in</span>
      </div>
      <div className={`m3-chip m3-chip-same${step === 1 ? " show" : ""}`}>
        <strong>Checked in. Welcome!</strong>Their stay guide opens: Wi-Fi, rules, menus, help.
      </div>
      <div className={`m3-chip m3-chip-req${step === 2 ? " show" : ""}`}>
        <span className="dot" /><div><strong>New request · Bonfire &amp; BBQ</strong>₹1,800 · Pool Villa 3</div><em>Confirm</em>
      </div>
      <div className={`m3-chip m3-chip-back${step === 3 ? " show" : ""}`}>
        <strong>★★★★★ feedback</strong>Review invite and a direct-booking offer.
      </div>
      <div className="m3-steps" role="tablist" aria-label="Guest journey">
        {MOMENTS.map((m, i) => (
          <button key={m.key} role="tab" aria-selected={i === step} className={i === step ? "on" : ""} type="button" onClick={() => { setStep(i); setPaused(true); }}>
            <small>0{i + 1}</small>{m.label}
            <i style={{ animationDuration: paused || reduced ? "0s" : "3.8s" }} />
          </button>
        ))}
      </div>
    </div>
  );
}


/* Unsplash photo with an illustrated fallback when it can't load */
const un = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;
function Photo({ id, alt = "", className = "", w }: { id: string; alt?: string; className?: string; w?: number }) {
  const [bad, setBad] = useState(false);
  return (
    <span className={`m4-photo ${className}`}>
      {!bad ? <img src={un(id, w)} alt={alt} loading="lazy" onError={() => setBad(true)} /> : null}
    </span>
  );
}

/* Counts up to a number when it scrolls into view */
function Count({ to, prefix = "", suffix = "", reduced }: { to: number; prefix?: string; suffix?: string; reduced: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) { setV(to); return; }
    setV(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => { const k = Math.min(1, (t - t0) / 1400); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [to, reduced]);
  return <span ref={ref}>{prefix}{v}{suffix}</span>;
}

function useInView<T extends HTMLElement>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
}

/* ---------------- Problems ---------------- */

const PROBLEMS = {
  host: [
    { icon: "car", title: "Driving over just to check guests in", text: "An hour each way, often late at night, to collect IDs and hand over keys.", fix: "Guests check in online before they arrive. You review it from your phone." },
    { icon: "shield", title: "ID photocopies and a register at the desk", text: "Blurry Aadhaar photos on WhatsApp, a paper register, a queue at reception.", fix: "Details, ID and signature arrive clean, in one place, before arrival." },
    { icon: "phone", title: "The same five questions, every stay", text: "Wi-Fi password, breakfast timings, pool hours, checkout time, the way to the café.", fix: "Every answer lives in their stay portal, in your name." },
    { icon: "scooter", title: "Guests spend outside, you earn nothing", text: "They hire scooters, book cafés and plan treks through someone else.", fix: "List your rentals, upgrades and partner offers. Guests request in a tap." },
    { icon: "users", title: "Guests leave and never come back", text: "Their number sits in an OTA inbox. No way to say hello at New Year.", fix: "Every guest lands in your CRM, ready for the next campaign." },
  ],
  guest: [
    { icon: "pen", title: "Forms at the desk after a long drive", text: "Tired, bags in hand, searching the phone for an ID photo.", fix: "Check in from the car, the train or the airport lounge." },
    { icon: "wifi", title: "Hunting for the Wi-Fi password", text: "And the house rules, the pool timings and who to call at night.", fix: "Everything about the stay, in one beautiful page." },
    { icon: "sparkle", title: "Not knowing what the stay offers", text: "The bonfire, the spa, the scooter on rent: discovered on the last day.", fix: "Experiences and extras shown at the right moment." },
    { icon: "bell", title: "Calling the front desk for everything", text: "Extra towels, a late checkout, a table for dinner.", fix: "Request in a tap, track it in My requests." },
  ],
};

function Problems() {
  const [side, setSide] = useState<"host" | "guest">("host");
  return (
    <section className="m4-problems" id="problems">
      <div className="mv-wrap">
        <div className="m3-head m4-prob-head" data-rv>
          <div>
            <p className="mh-kicker">Sound familiar?</p>
            <h2>Hospitality is personal. <em>The paperwork isn’t.</em></h2>
          </div>
          <div className="m4-toggle" role="tablist" aria-label="Whose problems">
            <button role="tab" type="button" aria-selected={side === "host"} className={side === "host" ? "on" : ""} onClick={() => setSide("host")}>For hosts</button>
            <button role="tab" type="button" aria-selected={side === "guest"} className={side === "guest" ? "on" : ""} onClick={() => setSide("guest")}>For guests</button>
            <i className={side} />
          </div>
        </div>
        <div className="m4-prob-grid" key={side}>
          {PROBLEMS[side].map((p, i) => (
            <div className="m4-prob" key={p.title} style={{ animationDelay: `${i * 0.07}s` }} tabIndex={0}>
              <span className="m4-prob-ic"><Icon name={p.icon} size={20} /></span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              <div className="m4-fix"><Icon name="check" size={14} /><span>{p.fix}</span></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Web check-in ---------------- */

function CheckinMock({ reduced }: { reduced: boolean }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.4);
  const go = seen || reduced;
  const steps = [
    ["Link sent on WhatsApp", "2 days before arrival", "send"],
    ["Details and phone verified", "Riya Sharma + 1 guest", "users"],
    ["ID uploaded and signed", "Aadhaar · compressed on the phone", "shield"],
    ["Ready for your review", "Accept or ask for changes", "check"],
  ];
  return (
    <div className={`m4-ci${go ? " go" : ""}`} ref={ref} role="img" aria-label="Sample check-in timeline for one booking">
      <div className="m4-ci-top">
        <div><small>Booking AG0142 · 31 Dec – 2 Jan</small><b>Riya Sharma</b></div>
        <span className="m4-ci-status">Needs review</span>
      </div>
      <ol>
        {steps.map(([t, s, ic], i) => (
          <li key={t} style={{ transitionDelay: `${0.25 + i * 0.45}s` }}>
            <span><Icon name={ic} size={14} /></span>
            <div><b>{t}</b><small>{s}</small></div>
          </li>
        ))}
      </ol>
      <div className="m4-ci-btns"><em>Request changes</em><em className="ok">Accept check-in</em></div>
      <span className="m3-sample">Sample data</span>
    </div>
  );
}

/* ---------------- Guest portal builder ---------------- */

const PTHEMES = [
  { key: "grove", name: "Grove", brand: "#23412F", soft: "#C9A86A", bg: "#F7F5EF" },
  { key: "sand", name: "Sandstone", brand: "#8B5E34", soft: "#E6CBA8", bg: "#FAF5EC" },
  { key: "royal", name: "Royal", brand: "#5E1E2A", soft: "#D9A441", bg: "#FBF7F0" },
  { key: "lake", name: "Lake", brand: "#1E4E63", soft: "#A7CFD6", bg: "#F2F7F8" },
];

const SECTIONS = [
  { key: "announce", name: "Announcements", icon: "megaphone" },
  { key: "dining", name: "Restaurant & buffet", icon: "food" },
  { key: "info", name: "Stay info", icon: "wifi" },
  { key: "exp", name: "Bonfire & BBQ", icon: "fire" },
  { key: "partners", name: "Partner services", icon: "handshake" },
  { key: "rentals", name: "Rental vehicles", icon: "scooter" },
];

function ReqBtn({ id, label, name, req, onReq }: { id: string; label: string; name?: string; req: string[]; onReq: (id: string, what: string) => void }) {
  const done = req.includes(id);
  return <button type="button" className={`m4-rb${done ? " done" : ""}`} onClick={() => onReq(id, name || label)} disabled={done}>{done ? <><Icon name="check" size={11} />Requested</> : label}</button>;
}

function PortalSection({ k, req, onReq }: { k: string; req: string[]; onReq: (id: string, what: string) => void }) {
  switch (k) {
    case "announce":
      return <div className="m4-ps m4-ann"><Icon name="megaphone" size={14} /><span>New Year’s Eve gala dinner by the pool, 31 Dec · 8 PM</span><ReqBtn id="gala" label="Reserve" name="Gala dinner" req={req} onReq={onReq} /></div>;
    case "dining":
      return (
        <div className="m4-ps">
          <h6>Dining</h6>
          <div className="m4-dine">
            <Photo id="1414235077428-338989a2e8c0" w={500} />
            <div><b>Kaveri, all-day restaurant</b><small>Coorg pandi curry, akki roti, wood-fired pizza · 7 AM – 11 PM</small><ReqBtn id="table" label="Book a table" name="Table at Kaveri" req={req} onReq={onReq} /></div>
          </div>
          <div className="m4-buffet"><span><b>Breakfast buffet</b>7:30 – 10:30 AM · included</span><span><b>Saturday grill buffet</b>₹1,450 per person</span></div>
        </div>
      );
    case "info":
      return (
        <div className="m4-ps">
          <h6>Good to know</h6>
          <div className="m4-info">
            <span><Icon name="wifi" size={14} /><small>Wi-Fi</small><b>coffee-hills-26</b></span>
            <span><Icon name="pool" size={14} /><small>Infinity pool</small><b>7 AM – 8 PM</b></span>
            <span><Icon name="clock" size={14} /><small>Checkout</small><b>11 AM</b></span>
            <span><Icon name="shield" size={14} /><small>Quiet hours</small><b>10 PM – 7 AM</b></span>
          </div>
        </div>
      );
    case "exp":
      return (
        <div className="m4-ps">
          <h6>Evenings at the Grove</h6>
          <div className="m4-cards">
            <div><Photo id="1475483768296-6163e08872a1" w={400} /><b>Bonfire night</b><small>Daily from 7 PM · free</small><ReqBtn id="bonfire" label="Join" name="Bonfire night" req={req} onReq={onReq} /></div>
            <div><Photo id="1555396273-367ea4eb4db5" w={400} /><b>Estate BBQ</b><small>₹1,800 per couple</small><ReqBtn id="bbq" label="Book" name="Estate BBQ" req={req} onReq={onReq} /></div>
          </div>
        </div>
      );
    case "partners":
      return (
        <div className="m4-ps">
          <h6>Around Coorg, with our partners</h6>
          <div className="m4-row"><span className="m4-ri"><Icon name="food" size={14} /></span><div><b>Kaapi Estate Café</b><small>15% off with code AMAL15</small></div><ReqBtn id="cafe" label="Reserve" name="Kaapi Estate Café" req={req} onReq={onReq} /></div>
          <div className="m4-row"><span className="m4-ri"><Icon name="mountain" size={14} /></span><div><b>Tadiandamol sunrise trek</b><small>Guided · ₹1,200 per person</small></div><ReqBtn id="trek" label="Request" name="Sunrise trek" req={req} onReq={onReq} /></div>
          <div className="m4-row"><span className="m4-ri"><Icon name="sparkle" size={14} /></span><div><b>Ayurveda spa, Madikeri</b><small>60 min · ₹2,800</small></div><ReqBtn id="spa" label="Request" name="Ayurveda spa" req={req} onReq={onReq} /></div>
        </div>
      );
    case "rentals":
      return (
        <div className="m4-ps">
          <h6>Rent a ride</h6>
          <div className="m4-rent">
            {[["scooter", "Activa scooter", "₹600 / day", "scooty"], ["scooter", "Royal Enfield", "₹1,400 / day", "rideb"], ["car", "SUV with driver", "₹3,500 / day", "suv"]].map(([ic, n, p, id]) => (
              <div key={id}><Icon name={ic} size={18} /><b>{n}</b><small>{p}</small><ReqBtn id={id} label="Rent" name={n} req={req} onReq={onReq} /></div>
            ))}
          </div>
        </div>
      );
    default:
      return null;
  }
}

function PortalBuilder() {
  const [theme, setTheme] = useState(PTHEMES[0]);
  const [on, setOn] = useState<string[]>(SECTIONS.map((s) => s.key));
  const [req, setReq] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const toggle = (k: string) => setOn((v) => (v.includes(k) ? v.filter((x) => x !== k) : SECTIONS.map((s) => s.key).filter((x) => x === k || v.includes(x))));
  const jump = (k: string) => {
    const box = scroller.current; const el = box?.querySelector<HTMLElement>(`[data-sec="${k}"]`);
    if (box && el) box.scrollTo({ top: el.offsetTop - 64, behavior: "smooth" });
  };
  const onReq = (id: string, what: string) => {
    setReq((r) => [...r, id]);
    setToast(`${what}: request sent to the hotel`);
    window.setTimeout(() => setToast(""), 2200);
  };
  return (
    <div className="m4-builder" data-rv>
      <div className="m4-b-panel">
        <h4><span>1</span>Pick what guests see</h4>
        <div className="m4-b-secs">
          {SECTIONS.map((s) => (
            <div key={s.key} className={`m4-b-sec${on.includes(s.key) ? " on" : ""}`}>
              <button type="button" className="m4-b-name" onClick={() => { if (!on.includes(s.key)) toggle(s.key); window.setTimeout(() => jump(s.key), 60); }}>
                <Icon name={s.icon} size={16} />{s.name}
              </button>
              <button type="button" className="m4-switch" role="switch" aria-checked={on.includes(s.key)} aria-label={`Show ${s.name}`} onClick={() => toggle(s.key)}><i /></button>
            </div>
          ))}
        </div>
        <h4><span>2</span>Match your brand</h4>
        <div className="m3-st-themes">
          {PTHEMES.map((t) => (
            <button key={t.key} type="button" className={t.key === theme.key ? "on" : ""} aria-pressed={t.key === theme.key} onClick={() => setTheme(t)}>
              <i style={{ background: `linear-gradient(135deg, ${t.brand} 50%, ${t.soft} 50%)` }} />{t.name}
            </button>
          ))}
        </div>
        <p className="m4-b-tip"><Icon name="sparkle" size={14} />Tap the buttons inside the phone. That is what your guests do.</p>
      </div>
      <div className="m4-b-preview">
        <div className="m3-phone m4-phone" style={{ ["--pb" as string]: theme.brand, ["--ps" as string]: theme.soft, ["--pbg" as string]: theme.bg }}>
          <div className="m3-notch" />
          <div className="m4-pv">
            <div className="m4-pv-head"><span className="m3-logo">AG</span><b>Amaltas Grove</b><span className="m4-pv-req"><Icon name="inbox" size={14} />{req.length ? <i>{req.length}</i> : null}</span></div>
            <div className="m4-pv-scroll" ref={scroller}>
              <div className="m4-pv-hero">
                <Photo id="1566073771259-6a8506099945" w={700} />
                <div><small>Resort &amp; Spa · Coorg</small><b>Welcome, Riya</b><span>Pool Villa 3 · 31 Dec – 2 Jan</span></div>
              </div>
              {SECTIONS.filter((s) => on.includes(s.key)).map((s) => (
                <div key={s.key} data-sec={s.key} className="m4-pv-in"><PortalSection k={s.key} req={req} onReq={onReq} /></div>
              ))}
              {!on.length ? <p className="m3-pv-empty">Switch on a section to show it.</p> : null}
              <div className="m4-pv-foot">Amaltas Grove · Madikeri, Coorg</div>
            </div>
            <div className={`m4-toast${toast ? " show" : ""}`}><Icon name="check" size={13} />{toast || "Request sent"}</div>
          </div>
        </div>
        <span className="m3-sample">Sample portal · scroll inside</span>
      </div>
    </div>
  );
}

/* ---------------- CRM campaign ---------------- */

const REPLIES = [
  { n: "Ananya K.", t: "Count us in! 2 adults, same villa as last year? 🥂" },
  { n: "Vikram & Meera", t: "Is the pool villa free 30 Dec to 2 Jan?" },
  { n: "Rohit S.", t: "Booked through the link. See you at the bonfire 🔥" },
  { n: "The Iyer family", t: "Can kids join the gala dinner?" },
];

function CampaignDemo({ reduced }: { reduced: boolean }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.45);
  const [phase, setPhase] = useState<"draft" | "sending" | "sent">("draft");
  const [shown, setShown] = useState(0);
  const timers = useRef<number[]>([]);
  const clear = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  const send = () => {
    clear(); setShown(0); setPhase("sending");
    const at = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, reduced ? 0 : ms));
    at(1500, () => setPhase("sent"));
    REPLIES.forEach((_, i) => at(2300 + i * 1300, () => setShown(i + 1)));
  };
  useEffect(() => {
    if (!seen) return;
    const t = window.setTimeout(send, reduced ? 0 : 1600);
    return () => { window.clearTimeout(t); clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen]);
  const sent = phase === "sent";
  return (
    <div className="m4-crm" ref={ref} data-rv>
      <div className="m4-camp">
        <div className="m4-camp-top"><span><Icon name="megaphone" size={15} />Campaign</span><em className={phase}>{phase === "draft" ? "Ready to send" : phase === "sending" ? "Sending…" : "Sent"}</em></div>
        <h4>New Year’s Eve at Amaltas Grove</h4>
        <div className="m4-aud">
          <span><Icon name="users" size={13} />Returning guests</span><span>Stayed in 2025–26</span><span>Opted in to WhatsApp</span><b>128 guests</b>
        </div>
        <div className="m4-msg">
          <Photo id="1520250497591-112f2f40a3f4" w={600} />
          <p>Hi {"{first_name}"}, ring in 2027 with us 🌿 Gala dinner by the pool, bonfire and live music. Returning guests get 15% off when they book direct.</p>
          <span className="m4-msg-link">amaltasgrove.mehmaaan.in/nye</span>
        </div>
        <div className="m4-bar"><i className={phase} /></div>
        <button type="button" className="m4-send" onClick={send} disabled={phase === "sending"}>
          {phase === "draft" ? <><Icon name="send" size={14} />Send to 128 guests</> : phase === "sending" ? "Sending…" : <>Replay</>}
        </button>
      </div>
      <div className="m4-replies">
        <div className="m4-stats">
          <span><b>{sent ? 128 : 0}</b>Delivered</span>
          <span><b>{sent ? Math.min(128, 61 + shown * 12) : 0}</b>Read</span>
          <span><b>{shown}</b>Replies</span>
          <span className="hl"><b>{shown >= 3 ? 1 : 0}</b>Booked direct</span>
        </div>
        <div className="m4-thread">
          {!sent ? <p className="m4-wait">{phase === "draft" ? "Replies from your guests appear here." : "Delivering on WhatsApp…"}</p> : null}
          {REPLIES.slice(0, shown).map((r) => (
            <div className="m4-reply" key={r.n}><span className="m4-av">{r.n[0]}</span><div><b>{r.n}</b><p>{r.t}</p></div></div>
          ))}
        </div>
        <span className="m3-sample">Sample data</span>
      </div>
    </div>
  );
}

/* ---------------- Page ---------------- */

export function LandingPage({ startOpen = false }: { startOpen?: boolean }) {
  const { loggedIn } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [write, setWrite] = useState(false);
  const [open, setOpen] = useState(startOpen || params.get("register") === "1");
  const reduced = useReducedMotion();
  useReveal();

  useEffect(() => {
    if (params.get("register") === "1") setOpen(true);
  }, [params]);

  function go(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeModal() {
    setOpen(false);
    if (startOpen || params.get("register") === "1") navigate("/", { replace: true });
  }

  return (
    <div className="mh m3 m4">
      <div className="mh-bar">Mehmaaan Nawazi, reimagined</div>
      <header className="mh-header">
        <nav className="mh-nav">
          <Link to="/" aria-label="mehmaaan home"><Brand /></Link>
          <div className="mh-links">
            <button type="button" onClick={() => go("checkin")}>Web check-in</button>
            <button type="button" onClick={() => go("portal")}>Guest portal</button>
            <button type="button" onClick={() => go("crm")}>Guest CRM</button>
            <button type="button" onClick={() => go("results")}>Results</button>
            <a href={`${SITE}/blog`}>Guides</a>
            {loggedIn ? <Link to="/app/bookings">For hosts</Link> : null}
          </div>
          <button className="mh-btn mh-btn-head" type="button" onClick={() => setOpen(true)}>
            Early Access
            <svg className="mh-arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3.5 10.5L10.5 3.5M10.5 3.5H5M10.5 3.5V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </nav>
      </header>

      {/* Hero */}
      <section className="mv-hero m3-hero">
        <div className="mv-hero-copy">
          <p className="mh-kicker m3-fade" style={{ animationDelay: "0.05s" }}>Guest experience platform for homestays, villas and hotels</p>
          <h1 className="m3-fade" style={{ animationDelay: "0.15s" }}>
            Make Hospitality feel personal.
            <span>Before they arrive.</span>
            <span>Long after they leave.</span>
          </h1>
          <p className="m3-lead m3-fade" style={{ animationDelay: "0.3s" }}>
            Web check-in, a guest portal in your brand, extras guests love to book, and a CRM that brings them back. <b>One warm welcome, from booking to the next stay.</b>
          </p>
          <div className="mh-actions m3-fade" style={{ animationDelay: "0.42s" }}>
            <button className="mh-btn mv-cta-btn" type="button" onClick={() => setOpen(true)}>Early Access Registration <NudgeArrow /></button>
            <button className="mh-btn ghost" type="button" onClick={() => go("problems")}>See what it solves</button>
          </div>
          <p className="mh-note m3-fade" style={{ animationDelay: "0.5s" }}>15 Day Free Trial + 51% OFF on Early Registrations by 31st Dec 2026</p>
        </div>
        <HeroPhone reduced={reduced} />
      </section>

      <div className="m4-proof" data-rv>
        <div className="mv-wrap">
          <span className="m4-proof-l">At Aarya Stays</span>
          <span><b><Count to={18} prefix="+" suffix="%" reduced={reduced} /></b>revenue from extras</span>
          <span><b><Count to={50} suffix="+" reduced={reduced} /></b>hours a month saved on check-ins</span>
          <span><b>0</b>trips to the property to check guests in</span>
          <button type="button" onClick={() => go("results")}>Read the story <Icon name="link" size={13} /></button>
        </div>
      </div>
      <div className="mv-toran" aria-hidden="true" />

      <Problems />

      {/* Web check-in */}
      <section className="mh-split m3-story m4-checkin" id="checkin">
        <div data-rv>
          <p className="mh-kicker">Web check-in · The moments before the welcome</p>
          <h2>They’ve travelled enough. <em>Don’t make check-in another task.</em></h2>
          <p>After a long journey, guests want to put their bags down; not fill out forms, search for documents or wait while details are collected.</p>
          <p>Mehmaaan moves the formalities online, before arrival, and remembers every guest afterwards, the way a good host would.</p>
          <ul className="m4-ticks">
            <li><Icon name="check" size={14} />Your own check-in form, sent now or scheduled</li>
            <li><Icon name="check" size={14} />ID, co-guests and signature on the guest’s phone</li>
            <li><Icon name="check" size={14} />Review, accept or ask for changes in one tap</li>
          </ul>
        </div>
        <div className="m4-ci-wrap" data-rv>
          <div className="mh-photo"><div className="inset" /></div>
          <CheckinMock reduced={reduced} />
        </div>
      </section>

      {/* Guest portal & extras */}
      <section className="m3-studio-sec m4-portal" id="portal">
        <div className="mv-wrap">
          <div className="m3-head m3-head-split" data-rv>
            <div>
              <p className="mh-kicker">Guest portal &amp; extras · Mehmaaan Studio</p>
              <h2>Your stay, in their pocket. <em>Your extras, one tap away.</em></h2>
            </div>
            <div className="m4-head-side">
              <p>After check-in, guests open a portal that looks and feels like your brand: the restaurant, the buffet, Wi-Fi, house rules, pool timings, the bonfire, scooters on rent and your partners nearby. Build it yourself, no code.</p>
              <div className="m4-stat-inline"><b><Count to={18} prefix="+" suffix="%" reduced={reduced} /></b><span>revenue from rentals, room upgrades and restaurant tie-ups at Aarya Stays</span></div>
            </div>
          </div>
          <PortalBuilder />
          <div className="m3-facts" data-rv>
            <span><b>25+</b>blocks made for hospitality</span>
            <span><b>10</b>ready themes</span>
            <span><b>0</b>apps for guests to download</span>
            <span><b>100%</b>of requests confirmed by you</span>
          </div>
        </div>
      </section>

      {/* CRM */}
      <section className="m4-crm-sec" id="crm">
        <div className="mv-wrap">
          <div className="m3-head m3-head-split" data-rv>
            <div>
              <p className="mh-kicker">Guest CRM · Long after they leave</p>
              <h2>Every guest remembered. <em>Every season, a reason to return.</em></h2>
            </div>
            <p>Each check-in builds a guest profile. Group guests by stays, season, city or rating, and send them something worth opening, on the channels they opted into. Replies and direct bookings come straight back to you.</p>
          </div>
          <CampaignDemo reduced={reduced} />
        </div>
      </section>

      {/* Case study */}
      <section className="m4-case" id="results">
        <div className="mv-wrap">
          <div className="m4-case-grid">
            <div data-rv>
              <p className="mh-kicker">Case study · Aarya Stays</p>
              <h2>Less driving. <em>More earning.</em></h2>
              <p>Before Mehmaaan, the hosts at Aarya Stays travelled to the property for every arrival to collect IDs and hand over the stay. Guests booked their scooters and dinners elsewhere.</p>
              <p>Now guests check in before they arrive, open the Aarya Stays portal on arrival, and book rides, upgrades and partner restaurants from it.</p>
            </div>
            <div className="m4-case-nums">
              <div data-rv><b><Count to={18} prefix="+" suffix="%" reduced={reduced} /></b><h3>Revenue from extras</h3><p>Rental vehicles, room upgrades and restaurant tie-ups, booked from the guest portal.</p></div>
              <div data-rv style={{ transitionDelay: "0.1s" }}><b><Count to={50} suffix="+" reduced={reduced} /></b><h3>Hours saved every month</h3><p>No more travelling to the property to check guests in. Check-ins are reviewed from a phone.</p></div>
              <div data-rv style={{ transitionDelay: "0.2s" }}><b>0</b><h3>Paper registers</h3><p>Guest details, IDs and signatures arrive online and stay in one place.</p></div>
            </div>
          </div>
        </div>
      </section>

      <section className="mh-trust mv-trust" id="trust">
        <div className="mv-jaali mv-trust-jaali" aria-hidden="true" />
        <div className="mh-trust-inner">
          <p className="mh-kicker" style={{ color: "#e2b9a3" }}>TRUST IS PART OF HOSPITALITY</p>
          <h2>Your guests’ data.<em>Only yours.</em></h2>
          <p>Good hosting is personal. Your guest information should be treated that way, too. Guests open their portal with a private link, choose what they hear from you, and can opt out in one tap.</p>
          <p className="mh-promise">MEHMAAAN · OUR PROMISE</p>
        </div>
        <svg className="mh-archway" viewBox="870 110 360 440" fill="none" aria-hidden="true">
          <path d="M870 550V290A180 180 0 0 1 1230 290V550Z" stroke="#F8F5EF" strokeOpacity="0.3" />
          <path d="M894 550V290A156 156 0 0 1 1206 290V550Z" stroke="#F8F5EF" strokeOpacity="0.5" />
          <path d="M918 550V290A132 132 0 0 1 1182 290V550Z" fill="#2B4A3F" stroke="#F8F5EF" strokeOpacity="0.85" />
          <circle cx="1050" cy="372" r="16" fill="#E2B9A3" />
          <path d="M1044 382H1056L1062 424H1038Z" fill="#E2B9A3" />
        </svg>
      </section>

      <section className="mv-cta">
        <img className="mv-orn l" src={asset("/landing/usp-left.svg")} alt="" />
        <img className="mv-orn r" src={asset("/landing/usp-left.svg")} alt="" />
        <p className="mh-kicker">Early access is open</p>
        <h2>Welcome them once. <em>Welcome them back.</em></h2>
        <p className="mv-cta-sub">Web check-in, guest portal, extras and guest CRM on one plan. 15 Day Free Trial + 51% OFF on Early Registrations by 31st Dec 2026.</p>
        <div className="mh-actions">
          <button className="mh-btn mv-cta-btn" type="button" onClick={() => setOpen(true)}>Early Access Registration <NudgeArrow /></button>
          <button className="mh-btn ghost" type="button" onClick={() => setWrite(true)}>Write to us</button>
        </div>
      </section>

      <div className="mv-toran" aria-hidden="true" />
      <footer className="mh-footer">
        <div className="mh-footer-grid">
          <div>
            <Brand small />
            <div className="brand">mehmaaan</div>
            <p className="blurb">Mehmaaan Nawazi, reimagined. Thoughtful technology for a more personal guest experience, from check-in to the next stay.</p>
          </div>
          <div>
            <h3>For hosts</h3>
            <Link to="/faq">FAQ</Link>
            <Link to="/your-data">Your data</Link>
            <button type="button" onClick={() => setOpen(true)}>Early access</button>
          </div>
          <div>
            <h3>Guides</h3>
            {GUIDES.map((g) => <a key={g.href} href={g.href}>{g.label}</a>)}
          </div>
          <div>
            <h3>Say hello</h3>
            <a href="mailto:hello.mehmaaan@gmail.com">hello.mehmaaan@gmail.com</a>
          </div>
        </div>
        <div className="mh-copy">
          <span>© 2026 Mehmaaan. Thoughtfully made for hospitality.</span>
          <span>Made with the spirit of Mehmaaan Nawazi.</span>
        </div>
      </footer>
      {open ? <EarlyAccessModal onClose={closeModal} /> : null}
      {write ? <EarlyAccessModal variant="founders" onClose={() => setWrite(false)} /> : null}
    </div>
  );
}
