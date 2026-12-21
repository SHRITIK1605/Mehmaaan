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

export function Brand({ small = false }: { small?: boolean }) {
  return (
    <span className="mh-brand" style={small ? { fontSize: 11, letterSpacing: "-0.66px", color: "#6b7067" } : undefined}>
      <span className="mh-mark" style={small ? { color: "#6b7067" } : undefined}>म</span>
      {!small ? <span>mehmaaan</span> : null}
    </span>
  );
}

/* Bold arrow that drifts up-right to nudge the click */
export function NudgeArrow() {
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
  drop: <path d="M12 3.5c3.5 4.2 6 7.4 6 10.5a6 6 0 0 1-12 0c0-3.1 2.5-6.3 6-10.5Z" />,
  wrench: <path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 1-2-2Z" />,
  bag: <><rect x="5" y="8" width="14" height="12" rx="2" /><path d="M9 8V5h6v3M9 20v1M15 20v1" /></>,
  towel: <><path d="M6 4h12v16H6z" /><path d="M6 15h12M9 18h6" /></>,
  palette: <><path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 2-2 0-1.5-1.5-1.8-1.5-3s1-2 2.5-2H18a3 3 0 0 0 3-3c0-4.4-4-8-9-8Z" /><circle cx="8" cy="11" r="1" fill="currentColor" /><circle cx="12" cy="7.5" r="1" fill="currentColor" /><circle cx="16" cy="10" r="1" fill="currentColor" /></>,
  book: <><path d="M4 5c3-1 5.5-1 8 1 2.5-2 5-2 8-1v14c-3-1-5.5-1-8 1-2.5-2-5-2-8-1Z" /><path d="M12 6v14" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  replay: <><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v5h5" /></>,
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
    // Plays again on every visit: "in" is added on the way in and removed once the block is fully off screen
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && e.intersectionRatio >= 0.15) e.target.classList.add("in");
        else if (!e.isIntersecting) e.target.classList.remove("in");
      });
    }, { threshold: [0, 0.15] });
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
      <div className="m3-ci-top"><Photo id="1566073771259-6a8506099945" w={120} className="m3-logo m4-logo-ph" /><div><b>Amaltas Grove</b><small>Web check-in · Step 3 of 3</small></div></div>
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
      <div className="m3-ex-card up"><Photo id="1584132967334-10e028bd69f7" w={160} className="ph" /><div><b>Pool Villa upgrade</b><small>Private plunge pool, coffee-estate view</small></div><em>+₹6,500<small>/night</small></em></div>
      <div className="m3-ex-card hot"><Photo id="1475483768296-6163e08872a1" w={160} className="ph" /><div><b>Bonfire &amp; BBQ</b><small>Tonight from 7 PM</small></div><em className="m3-reqpill"><Icon name="check" size={11} /> Requested</em></div>
      <div className="m3-ex-card"><Photo id="1449965408869-eaa3f722e40d" w={160} className="ph" /><div><b>Airport transfer</b><small>Mysuru airport → resort</small></div><em>₹2,200</em></div>
      <div className="m3-ex-card"><Photo id="1495474472287-4d71bcdd2085" w={160} className="ph" /><div><b>Kaapi Estate Café</b><small>Partner · 15% off with your code</small></div><em className="m3-code">AMAL15</em></div>
      <div className="m3-ex-foot"><Icon name="inbox" size={14} />My requests <span>1</span></div>
    </div>
  );
}

function ScreenBack() {
  return (
    <div className="m3-scr m4-wa">
      <div className="m4-wa-top"><Photo id="1566073771259-6a8506099945" w={120} className="m4-wa-av" /><div><b>Amaltas Grove</b><small>Business account</small></div></div>
      <div className="m4-wa-body">
        <span className="m4-wa-day">After checkout</span>
        <div className="m4-wa-in">Thank you for staying with us, Riya 🌿 How was your stay?<span className="m4-wa-btn">Rate your stay</span><i>11:02</i></div>
        <div className="m4-wa-out">★★★★★ Loved the morning chai on the deck!<i>11:20 ✓✓</i></div>
        <span className="m4-wa-day">29 Dec · Campaign</span>
        <div className="m4-wa-in m4-wa-camp"><Photo id="1520250497591-112f2f40a3f4" w={400} /><b>New Year’s Eve at the Grove</b>Gala dinner by the pool and a bonfire under the stars. 15% off for returning guests.<span className="m4-wa-btn">Book direct</span><i>10:00</i></div>
        <div className="m4-wa-out">Count us in! Same villa please 🥂<i>10:04 ✓✓</i></div>
      </div>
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
        <strong>Guest CRM</strong>New Year offer sent to 128 past guests.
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
function Count({ to, prefix = "", suffix = "", decimals = 0, reduced }: { to: number; prefix?: string; suffix?: string; decimals?: number; reduced: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(to);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) { setV(to); return; }
    setV(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (!e.isIntersecting) { setV(0); return; }
      if (e.intersectionRatio < 0.5) return;
      const t0 = performance.now();
      const tick = (t: number) => { const k = Math.min(1, (t - t0) / 1400); const m = 10 ** decimals; setV(Math.round(to * m * (1 - Math.pow(1 - k, 3))) / m); if (k < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: [0, 0.5] });
    io.observe(el);
    return () => io.disconnect();
  }, [to, decimals, reduced]);
  return <span ref={ref}>{prefix}{v.toFixed(decimals)}{suffix}</span>;
}

function useInView<T extends HTMLElement>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // true while on screen; back to false once fully off screen, so demos replay on every visit
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && e.intersectionRatio >= threshold) setSeen(true);
      else if (!e.isIntersecting) setSeen(false);
    }, { threshold: [0, threshold] });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen] as const;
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
    </div>
  );
}

/* The old way: guests queuing at the desk late at night (the main pain); register and photocopies are small side notes */
function Guest({ x, tone, bag, delay }: { x: number; tone: string; bag: "left" | "right" | "none"; delay: number }) {
  return (
    <g className="m4-guest" style={{ animationDelay: `${delay}s` }} transform={`translate(${x} 0)`}>
      {bag !== "none" && (
        <g className="m4-bag" transform={`translate(${bag === "left" ? -30 : 34} 0)`}>
          <path d="M8 104 v-8 a4 4 0 0 1 4-4 h6 a4 4 0 0 1 4 4 v8" fill="none" stroke="#f3ecdd" strokeOpacity=".55" strokeWidth="2" />
          <rect x="0" y="104" width="30" height="40" rx="5" fill="#2c4a3e" stroke="#f3ecdd" strokeOpacity=".4" />
          <path d="M8 112 v24 M22 112 v24" stroke="#f3ecdd" strokeOpacity=".25" strokeWidth="2" />
        </g>
      )}
      <circle cx="16" cy="40" r="15" fill={tone} />
      <path d={`M-12 150 v-62 a28 28 0 0 1 56 0 v62 z`} fill={tone} opacity=".92" />
    </g>
  );
}

function DeskScene() {
  return (
    <div className="m4-desk" aria-label="Checking in the old way: three guests waiting at the desk at 11:42 at night">
      <div className="m4-desk-lamp" aria-hidden="true" />
      <div className="m4-clock"><span aria-hidden="true"><i className="h" /><i className="m" /></span><div><b>11:42 PM</b><small>and you’re still at the desk</small></div></div>
      <div className="m4-wait">
        <p className="m4-wait-h"><i className="m4-pulse" aria-hidden="true" /><b>3 guests</b> waiting at the desk</p>
        <p className="m4-wait-t"><Icon name="clock" size={13} /><span>for <b>23 min</b> and counting</span></p>
        <svg className="m4-guests" viewBox="-40 0 330 170" aria-hidden="true">
          <Guest x={10} tone="#e2b9a3" bag="left" delay={0} />
          <Guest x={110} tone="#c9a77c" bag="none" delay={0.5} />
          <Guest x={200} tone="#a9b8a6" bag="right" delay={1} />
          <g className="m4-dots" transform="translate(236 4)"><circle cx="0" cy="0" r="3" /><circle cx="10" cy="0" r="3" /><circle cx="20" cy="0" r="3" /></g>
          <rect x="-40" y="140" width="330" height="30" rx="4" fill="#3a5a4c" />
          <rect x="-40" y="140" width="330" height="4" rx="2" fill="#f3ecdd" opacity=".35" />
        </svg>
      </div>
      <div className="m4-minor" aria-hidden="true">
        <div className="m4-mini-reg"><b>Guest register</b><i /><i /><i /><svg viewBox="0 0 100 60" preserveAspectRatio="none"><path d="M6 8 L94 54" /><path d="M94 8 L6 54" /></svg></div>
        <div className="m4-mini-copy"><Icon name="shield" size={11} />Photocopy?<small>Out of paper</small></div>
      </div>
      <div className="m4-stamp">Not anymore.</div>
    </div>
  );
}

/* ---------------- Guest portal builder ---------------- */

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
    case "upgrade":
      return (
        <div className="m4-ps">
          <h6>Upgrade your stay</h6>
          <div className="m4-dine">
            <Photo id="1584132967334-10e028bd69f7" w={500} />
            <div><b>Pool Villa with plunge pool</b><small>Coffee-estate view · +₹6,500 a night</small><ReqBtn id="upg" label="Upgrade" name="Pool Villa upgrade" req={req} onReq={onReq} /></div>
          </div>
        </div>
      );
    case "assist":
      return (
        <div className="m4-ps">
          <h6>Need anything?</h6>
          <small className="m4-ps-sub">We usually respond within 10 minutes</small>
          <div className="m4-assist">
            {[["sparkle", "Housekeeping", "hk"], ["towel", "Extra towels", "tow"], ["drop", "Drinking water", "wat"], ["wrench", "Maintenance", "mnt"], ["bag", "Luggage help", "lug"], ["bell", "Call reception", "rec"]].map(([ic, n, id]) => {
              const done = req.includes(id);
              return <button key={id} type="button" className={done ? "done" : ""} disabled={done} onClick={() => onReq(id, n)}><span><Icon name={done ? "check" : ic} size={15} /></span>{n}</button>;
            })}
          </div>
        </div>
      );
    case "rentals":
      return (
        <div className="m4-ps">
          <h6>Rentals</h6>
          <small className="m4-ps-sub">Explore Coorg at your own pace</small>
          <div className="m4-rentals">
            {[["1558981806-ec527fa84c39", "Scooter", "Activa 125, two helmets", "₹600", "scooty"], ["1558981403-c5f9899a28bc", "Motorbike", "Royal Enfield Classic 350", "₹1,400", "rideb"], ["1449965408869-eaa3f722e40d", "Self-drive car", "Manual, 5 seats", "₹2,800", "car"]].map(([ph, n, d, p, id]) => (
              <div key={id}><Photo id={ph} w={300} /><b>{n}</b><small>{d}</small><span><b>{p}</b><small>/day</small><ReqBtn id={id} label="Rent" name={n} req={req} onReq={onReq} /></span></div>
            ))}
          </div>
        </div>
      );
    case "story":
      return (
        <div className="m4-ps">
          <h6>Our story</h6>
          <div className="m4-dine">
            <Photo id="1501785888041-af3ef285b470" w={400} />
            <div><b>A coffee estate since 1932</b><small>Four generations of the Ponnappa family have grown coffee and pepper on these hills. The villas came later; the welcome didn’t change.</small></div>
          </div>
        </div>
      );
    case "promo":
      return (
        <div className="m4-ps m4-promo">
          <Photo id="1520250497591-112f2f40a3f4" w={600} />
          <div><small>This week only</small><b>20% off at the Ayurveda spa</b><ReqBtn id="promo" label="Book now" name="Spa offer" req={req} onReq={onReq} /></div>
        </div>
      );
    case "services":
      return (
        <div className="m4-ps">
          <h6>Make it yours</h6>
          <div className="m4-row"><span className="m4-ri"><Icon name="key" size={14} /></span><div><b>Early check-in</b><small>Room ready from 10 AM · ₹1,500</small></div><ReqBtn id="early" label="Request" name="Early check-in" req={req} onReq={onReq} /></div>
          <div className="m4-row"><span className="m4-ri"><Icon name="gift" size={14} /></span><div><b>Birthday surprise</b><small>Décor, cake and flowers · ₹3,200</small></div><ReqBtn id="bday" label="Request" name="Birthday surprise" req={req} onReq={onReq} /></div>
        </div>
      );
    case "amenities":
      return (
        <div className="m4-ps">
          <h6>Amenities</h6>
          <div className="m4-amen">
            {[["pool", "Infinity pool"], ["sparkle", "Spa"], ["users", "Gym"], ["book", "Library"], ["sun", "Yoga deck"], ["food", "Coffee bar"]].map(([ic, n]) => <span key={n}><Icon name={ic} size={14} />{n}</span>)}
          </div>
        </div>
      );
    case "gallery":
      return (
        <div className="m4-ps">
          <h6>Around the estate</h6>
          <div className="m4-gal">
            {["1470770841072-f978cf4d019e", "1566073771259-6a8506099945", "1584132967334-10e028bd69f7"].map((id) => <Photo key={id} id={id} w={300} />)}
          </div>
        </div>
      );
    case "transfers":
      return (
        <div className="m4-ps">
          <h6>Getting here</h6>
          <div className="m4-row"><span className="m4-ri"><Icon name="car" size={14} /></span><div><b>Mysuru airport → Amaltas Grove</b><small>Sedan · up to 4 guests · ₹2,200 one way</small></div><ReqBtn id="air" label="Book" name="Airport transfer" req={req} onReq={onReq} /></div>
        </div>
      );
    case "directions":
      return (
        <div className="m4-ps">
          <h6>Find us</h6>
          <div className="m4-row"><span className="m4-ri"><Icon name="map" size={14} /></span><div><b>Madikeri, Coorg</b><small>5 hrs from Bengaluru · 3 hrs from Mysuru</small></div><span className="m4-rb">Directions</span></div>
        </div>
      );
    case "feedback":
      return (
        <div className="m4-ps">
          <h6>How was your stay?</h6>
          <div className="m4-stars">{[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" size={18} />)}</div>
        </div>
      );
    case "rebook":
      return (
        <div className="m4-ps">
          <h6>Come back soon</h6>
          <div className="m4-row"><span className="m4-ri"><Icon name="heart" size={14} /></span><div><b>Book direct, 10% off</b><small>For returning guests, any dates</small></div><ReqBtn id="again" label="Request dates" name="Direct booking" req={req} onReq={onReq} /></div>
        </div>
      );
    case "explore":
      return (
        <div className="m4-ps">
          <h6>Our other stays</h6>
          <div className="m4-cards">
            <div><Photo id="1520250497591-112f2f40a3f4" w={400} /><b>Amaltas Bay</b><small>Gokarna, Karnataka</small></div>
            <div><Photo id="1470770841072-f978cf4d019e" w={400} /><b>Amaltas Ridge</b><small>Munnar, Kerala</small></div>
          </div>
        </div>
      );
    default:
      return null;
  }
}

/* Everything a stay can show: scattered component cards around the live preview */
const COMPONENTS: { name: string; note: string; icon: string; sec: string; photo?: string; x: number; y: number; r: number }[] = [
  { name: "Welcome", note: "Your cover photo, their name", icon: "home", sec: "welcome", photo: "1566073771259-6a8506099945", x: 41, y: 10, r: -3 },
  { name: "Your brand", note: "Logo, colours, fonts", icon: "palette", sec: "brand", x: 69, y: 40, r: 3 },
  { name: "Room upgrades", note: "Pool Villa · +₹6,500 / night", icon: "upgrade", sec: "upgrade", photo: "1584132967334-10e028bd69f7", x: 44, y: 140, r: 2 },
  { name: "Restaurant & menu", note: "Order to the room", icon: "food", sec: "dining", x: 71, y: 170, r: -3 },
  { name: "Wi-Fi & house rules", note: "coffee-hills-26", icon: "wifi", sec: "info", x: 40, y: 270, r: 3 },
  { name: "Amenities", note: "Pool, spa, gym, library", icon: "pool", sec: "amenities", photo: "1520250497591-112f2f40a3f4", x: 68, y: 300, r: -2 },
  { name: "Experiences", note: "Bonfire, BBQ, treks", icon: "fire", sec: "exp", x: 44, y: 400, r: -3 },
  { name: "Local partners", note: "Cafés, treks, spas", icon: "handshake", sec: "partners", photo: "1495474472287-4d71bcdd2085", x: 71, y: 430, r: 3 },
  { name: "Scooters & cars", note: "From ₹600 a day", icon: "scooter", sec: "rentals", photo: "1558981806-ec527fa84c39", x: 41, y: 530, r: 2 },
  { name: "Guest assistance", note: "Towels, housekeeping", icon: "bell", sec: "assist", x: 44, y: 660, r: -2 },
];

const CURATE = ["extras", "story", "brand", "amenities", "menu", "experiences", "house rules", "local partners"];

/* "Curate your ___": the word changes, so hosts see the portal holds whatever their stay has */
function Curate({ reduced }: { reduced: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % CURATE.length), 1800);
    return () => window.clearInterval(t);
  }, [reduced]);
  return (
    <h2 className="m4-curate">
      <span className="m4-curate-fix">Curate your</span>{" "}
      <span className="m4-curate-w" aria-live="off"><em key={CURATE[i]}>{CURATE[i]}</em></span>
    </h2>
  );
}

const PV_ORDER = ["announce", "story", "upgrade", "promo", "services", "dining", "info", "amenities", "exp", "gallery", "partners", "transfers", "rentals", "assist", "directions", "feedback", "rebook", "explore"];

function PortalShowcase({ onCreate, head }: { onCreate: () => void; head: ReactNode }) {
  const [req, setReq] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const [active, setActive] = useState("");
  const [flash, setFlash] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const flashT = useRef(0);
  const jump = (k: string, name?: string) => {
    setActive(name || k);
    setFlash("");
    window.clearTimeout(flashT.current);
    requestAnimationFrame(() => setFlash(k));
    flashT.current = window.setTimeout(() => setFlash(""), 1400);
    const box = scroller.current;
    if (!box) return;
    if (k === "brand" || k === "welcome") { box.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const el = box.querySelector<HTMLElement>(`[data-sec="${k}"]`);
    if (el) box.scrollTo({ top: el.offsetTop - 64, behavior: "smooth" });
  };
  const onReq = (id: string, what: string) => {
    setReq((r) => [...r, id]);
    setToast(`${what}: request sent to the hotel`);
    window.setTimeout(() => setToast(""), 2200);
  };
  const pick = (c: (typeof COMPONENTS)[number]) => jump(c.sec, c.name);

  const hl = (k: string) => (flash === k ? " m4-hl" : "");
  return (
    <div className="m4-show" data-rv>
      <div className="m4-show-left">
      {head}
      <div className="m4-cloud" aria-label="Blocks hosts can add to their guest portal">
        {COMPONENTS.map((c, i) => (
          <button
            key={c.name}
            type="button"
            data-name={c.name}
            className={`m4-comp${active === c.name ? " on" : ""}`}
            style={{ ["--r" as string]: `${c.r * 0.6}deg`, ["--d" as string]: `${(i % 7) * 0.6}s` }}
            onClick={() => pick(c)}
          >
            {c.photo ? <Photo id={c.photo} w={160} className="m4-comp-ph" /> : <span className="m4-comp-ic"><Icon name={c.icon} size={15} /></span>}
            <span><b>{c.name}</b><small>{c.note}</small></span>
          </button>
        ))}
        <div className="m4-comp m4-more" style={{ ["--r" as string]: "-1deg", ["--d" as string]: "1.2s" }}>
          <span className="m4-comp-ic"><Icon name="plus" size={15} /></span>
          <span><b>And many more…</b><small>Anything your stay offers</small></span>
        </div>
      </div>
      <button type="button" className="mh-btn mv-cta-btn m4-create" onClick={onCreate}>Create yours <NudgeArrow /></button>
      </div>
      <div className="m4-b-preview">
        <div className="m3-phone m4-phone">
          <div className="m3-notch" />
          <div className="m4-pv">
            <div className={`m4-pv-head${hl("brand")}`}><span className="m3-logo">AG</span><b>Amaltas Grove</b><span className="m4-pv-req"><Icon name="inbox" size={14} />{req.length ? <i>{req.length}</i> : null}</span></div>
            <div className="m4-pv-scroll" ref={scroller}>
              <div className={`m4-pv-hero${hl("welcome")}${hl("brand")}`}>
                <Photo id="1566073771259-6a8506099945" w={700} />
                <div><small>Resort &amp; Spa · Coorg</small><b>Welcome, Riya</b><span>Pool Villa 3 · 31 Dec – 2 Jan</span></div>
              </div>
              {PV_ORDER.map((k) => (
                <div key={k} data-sec={k} className={`m4-pv-in${hl(k)}`}><PortalSection k={k} req={req} onReq={onReq} /></div>
              ))}
              <div className="m4-pv-foot">Amaltas Grove · Madikeri, Coorg</div>
            </div>
            <div className={`m4-toast${toast ? " show" : ""}`}><Icon name="check" size={13} />{toast || "Request sent"}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- CRM campaign ---------------- */

const CAMPAIGNS = [
  {
    tab: "New Year’s Eve", title: "New Year’s Eve at Amaltas Grove", photo: "1520250497591-112f2f40a3f4", aud: "Stayed in 2025–26", count: 128,
    msg: "Hi {first_name}, ring in 2027 with us 🌿 Gala dinner by the pool, bonfire and live music. Returning guests get 15% off when they book direct.", link: "amaltasgrove.mehmaaan.in/nye",
    replies: [
      { n: "Ananya K.", t: "Count us in! 2 adults, same villa as last year? 🥂" },
      { n: "Vikram & Meera", t: "Is the pool villa free 30 Dec to 2 Jan?" },
      { n: "Rohit S.", t: "Booked through the link. See you at the bonfire 🔥" },
      { n: "The Iyer family", t: "Can kids join the gala dinner?" },
    ],
  },
  {
    tab: "Diwali weekend", title: "Diwali at the Grove", photo: "1566073771259-6a8506099945", aud: "Families", count: 86,
    msg: "Hi {first_name}, light up Diwali in the hills 🪔 Diyas on every villa, a festive thali and rangoli with the kids. 3 nights for the price of 2 when you book direct.", link: "amaltasgrove.mehmaaan.in/diwali",
    replies: [
      { n: "Priya M.", t: "The kids loved it last year. 3 nights from 31 Oct please!" },
      { n: "Sameer & Neha", t: "Do you have a villa for 6 adults?" },
      { n: "The Rao family", t: "Booked! Can we pre-order the thali?" },
      { n: "Karan J.", t: "Will there be fireworks, or a quiet Diwali?" },
    ],
  },
  {
    tab: "Monsoon escape", title: "Monsoon in Coorg", photo: "1470770841072-f978cf4d019e", aud: "Stayed 2+ times", count: 54,
    msg: "Hi {first_name}, the estate is at its greenest 🌧️ Waterfall walks, hot filter coffee and a fireplace by evening. Weekday stays 25% off for returning guests.", link: "amaltasgrove.mehmaaan.in/monsoon",
    replies: [
      { n: "Aditi S.", t: "We’ve been waiting for this! Any dates in July?" },
      { n: "Nikhil P.", t: "Is the road okay in heavy rain?" },
      { n: "Farah & Imran", t: "Booked 3 weekdays, see you soon ☕" },
      { n: "Varun T.", t: "Can we do the waterfall walk with a guide?" },
    ],
  },
  {
    tab: "Anniversary", title: "Happy anniversary, from the Grove", photo: "1584132967334-10e028bd69f7", aud: "Stayed this month last year", count: 12,
    msg: "Hi {first_name}, a year ago you stayed with us 💛 Come back to celebrate: a candle-lit dinner and a free upgrade to the Pool Villa when you book direct.", link: "amaltasgrove.mehmaaan.in/again",
    replies: [
      { n: "Meghna & Arjun", t: "This made our day! Booking for our anniversary weekend." },
      { n: "Sana K.", t: "Can you add a cake on the first night?" },
      { n: "Dev R.", t: "Booked. Same villa if possible 🙏" },
      { n: "Tara V.", t: "So thoughtful, thank you! Next month works." },
    ],
  },
];

function CampaignDemo({ reduced }: { reduced: boolean }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.45);
  const [phase, setPhase] = useState<"draft" | "sending" | "sent">("draft");
  const [shown, setShown] = useState(0);
  const [ci, setCi] = useState(0);
  const timers = useRef<number[]>([]);
  const c = CAMPAIGNS[ci];
  const clear = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  const send = () => {
    clear(); setShown(0); setPhase("sending");
    const at = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, reduced ? 0 : ms));
    at(1500, () => setPhase("sent"));
    c.replies.forEach((_, i) => at(2300 + i * 1300, () => setShown(i + 1)));
    // 10 seconds after sending, the card resets so the visitor can press Send themselves
    if (!reduced) at(11500, () => { setShown(0); setPhase("draft"); });
  };
  const [press, setPress] = useState(false);
  const [run, setRun] = useState(0);
  const choose = (i: number) => { clear(); setCi(i); setShown(0); setPhase("draft"); setRun((n) => n + 1); };
  /* When the card is on screen (and after picking another campaign) a pointer taps Send by itself */
  useEffect(() => {
    if (!seen) { clear(); return; }
    clear(); setShown(0); setPhase("draft");
    if (reduced) { send(); return; }
    const t1 = window.setTimeout(() => setPress(true), 1200);
    const t2 = window.setTimeout(() => { setPress(false); send(); }, 2300);
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); setPress(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, run]);
  const sent = phase === "sent";
  return (
    <div className="m4-crm" ref={ref} data-rv>
      <div className="m4-camp">
        <div className="m4-camp-tabs" role="tablist" aria-label="Campaign examples">
          {CAMPAIGNS.map((x, i) => <button key={x.tab} type="button" role="tab" aria-selected={i === ci} className={i === ci ? "on" : ""} onClick={() => choose(i)}>{x.tab}</button>)}
        </div>
        <div className="m4-camp-top">
          <span><Icon name="megaphone" size={15} />Campaign</span>
          <em className={phase}>{phase === "draft" ? "Ready to send" : phase === "sending" ? "Sending…" : "Sent"}</em>
        </div>
        <h4 key={c.title} className="m4-fadein">{c.title}</h4>
        <div className="m4-aud">
          <span><Icon name="users" size={13} />Returning guests</span><span>{c.aud}</span><span>Opted in to WhatsApp</span><b>{c.count} guests</b>
        </div>
        <div className="m4-msg m4-fadein" key={c.link}>
          <Photo id={c.photo} w={600} />
          <p>{c.msg}</p>
          <span className="m4-msg-link">{c.link}</span>
        </div>
        <div className="m4-bar"><i className={phase} /></div>
        <div className="m4-send-wrap">
          <button type="button" className={`m4-send${sent ? " done" : ""}${press ? " press" : ""}${phase === "draft" && !press ? " nudge" : ""}`} onClick={send} disabled={phase !== "draft"}>
            {phase === "draft" ? <><Icon name="send" size={14} />Send to {c.count} guests</> : phase === "sending" ? "Sending…" : <><Icon name="check" size={14} />Sent to {c.count} guests</>}
          </button>
          <span className={`m4-tap${press ? " go" : ""}`} aria-hidden="true" />
        </div>
      </div>
      <div className="m4-replies">
        <div className="m4-stats">
          <span><b>{sent ? c.count : 0}</b>Delivered</span>
          <span><b>{sent ? Math.min(c.count, Math.round(c.count * 0.48) + shown * Math.max(1, Math.round(c.count / 12))) : 0}</b>Read</span>
          <span><b>{shown}</b>Replies</span>
          <span className="hl"><b>{shown >= 3 ? 1 : 0}</b>Booked direct</span>
        </div>
        <div className="m4-thread">
          {!sent ? <p className="m4-wait">{phase === "draft" ? "Replies from your guests appear here." : "Delivering on WhatsApp…"}</p> : null}
          {c.replies.slice(0, shown).map((r) => (
            <div className="m4-reply" key={r.n}><span className="m4-av">{r.n[0]}</span><div><b>{r.n}</b><p>{r.t}</p></div></div>
          ))}
        </div>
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
      <header className="mh-header">
        <nav className="mh-nav">
          <Link to="/" aria-label="mehmaaan home"><Brand /></Link>
          <div className="mh-links">
            {loggedIn ? <Link to="/app/bookings">For hosts</Link> : null}
          </div>
          <Link className="mh-btn mh-btn-head" to="/demo">
            Book a demo
            <svg className="mh-arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3.5 10.5L10.5 3.5M10.5 3.5H5M10.5 3.5V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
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
          <div className="mh-actions m3-fade" style={{ animationDelay: "0.42s" }}>
            <button className="mh-btn mv-cta-btn" type="button" onClick={() => navigate("/demo")}>Book a demo <NudgeArrow /></button>
            <button className="mh-btn ghost" type="button" onClick={() => go("checkin")}>See how it works</button>
          </div>
        </div>
        <HeroPhone reduced={reduced} />
      </section>

      <div className="mv-toran m4-toran-sand" aria-hidden="true" />

      {/* Web check-in */}
      <section className="mh-split m3-story m4-checkin" id="checkin">
        <div data-rv>
          <p className="mh-kicker">Web check-in · The moments before the welcome</p>
          <h2>They’ve travelled enough. <em>Don’t make check-in another task.</em></h2>
          <p className="m4-sub">After a long journey, guests want to put their bags down, not fill out forms. And you shouldn’t have to be available at night to collect IDs. Mehmaaan moves check-in to their phone, before arrival.</p>
          <div className="m4-legal m4-legal-h">
            <span className="m4-legal-ic"><Icon name="shield" size={18} /></span>
            <b>Every check-in, stored for the law.</b>
          </div>
          <div className="m4-ci-wins">
            <span><i><Icon name="clock" size={20} /></i><b><Count to={500} suffix="+" reduced={reduced} /></b>operational hours eliminated</span>
            <span><i><Icon name="check" size={20} /></i><b>Compliant</b>guest records ready, Form C included</span>
            <span><i><Icon name="key" size={20} /></i><b>Private</b>guest data never sold or shared</span>
            <span><i><Icon name="heart" size={20} /></i><b>NPS ↑</b>happier guests from the first hello</span>
          </div>
        </div>
        <div className="m4-ci-wrap" data-rv>
          <DeskScene />
          <CheckinMock reduced={reduced} />
        </div>
      </section>

      {/* Guest portal & extras */}
      <section className="m3-studio-sec m4-portal" id="portal">
        <div className="mv-wrap">
          <PortalShowcase
            onCreate={() => navigate("/demo")}
            head={
              <div className="m4-portal-head">
                <p className="mh-kicker">Guest portal &amp; extras · Mehmaaan Studio</p>
                <Curate reduced={reduced} />
                <p className="m4-portal-sub">Answer every question before it’s asked. <em>Sell every extra they’d buy elsewhere.</em></p>
              </div>
            }
          />
          <div className="m3-facts m4-impact" data-rv>
            <span><b><Count to={74} suffix="%" reduced={reduced} /></b>of guests check in online before they arrive</span>
            <span><b><Count to={23.5} decimals={1} prefix="₹" suffix="K" reduced={reduced} /></b>revenue uplift per month</span>
            <span><b><Count to={18} prefix="+" suffix="%" reduced={reduced} /></b>extra revenue from upgrades, rentals and partner tie-ups</span>
            <span><b><Count to={500} suffix="+" reduced={reduced} /></b>hours gained annually</span>
          </div>
        </div>
      </section>

      {/* CRM */}
      <section className="m4-crm-sec" id="crm">
        <div className="mv-wrap">
          <div className="m3-head m3-head-split" data-rv>
            <div>
              <p className="mh-kicker">Guest CRM · Long after they leave</p>
              <h2>Guests leave. <em>Your welcome doesn’t.</em></h2>
            </div>
            <p className="m4-sub">Their numbers used to sit in OTA inboxes. Now every check-in builds a guest profile, and one warm message for any occasion, a festive eve, a monsoon offer or their anniversary, brings them back, booked direct with you.</p>
          </div>
          <CampaignDemo reduced={reduced} />
        </div>
      </section>

      <section className="m4-trust" id="trust">
        <div className="mv-jaali mv-trust-jaali" aria-hidden="true" />
        <div className="mv-wrap m4-trust-in">
          <div className="m4-trust-copy" data-rv>
            <p className="mh-kicker">Trust is part of hospitality</p>
            <h2>Your guests’ data. <em>Only yours.</em></h2>
            <p className="m4-trust-lead">Good hosting is personal. Your guest information should be treated that way, too.</p>
            <p className="m4-promise">Mehmaaan · Our promise</p>
          </div>
          <div className="m4-door" aria-hidden="true">
            <svg viewBox="0 0 360 420" fill="none">
              <path d="M0 420V180A180 180 0 0 1 360 180V420" stroke="#F8F5EF" strokeOpacity="0.22" />
              <path d="M24 420V180A156 156 0 0 1 336 180V420" stroke="#F8F5EF" strokeOpacity="0.4" />
              <path d="M48 420V180A132 132 0 0 1 312 180V420Z" fill="#2B4A3F" stroke="#F8F5EF" strokeOpacity="0.8" />
              <g className="m4-key"><circle cx="180" cy="262" r="16" fill="#E2B9A3" /><path d="M174 272H186L192 314H168Z" fill="#E2B9A3" /></g>
            </svg>
            <i />
          </div>
        </div>
      </section>

      <section className="mv-cta">
        <p className="mh-kicker">Speak to an expert</p>
        <div className="m4-cta-title">
          <img className="m4-orn" src={asset("/landing/usp-left.svg")} alt="" />
          <h2>Welcome them once. <em>Welcome them back.</em></h2>
          <img className="m4-orn r" src={asset("/landing/usp-left.svg")} alt="" />
        </div>
        <p className="mv-cta-sub">Web check-in, guest portal, extras and guest CRM on one plan.</p>
        <div className="mh-actions">
          <button className="mh-btn mv-cta-btn" type="button" onClick={() => navigate("/demo")}>Book a demo <NudgeArrow /></button>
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
            <Link to="/demo">Book a demo</Link>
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
