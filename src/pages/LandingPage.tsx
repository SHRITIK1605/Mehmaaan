import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { EarlyAccessModal } from "./EarlyAccessModal";
import "../landing.css";
import "../landing-v2.css";
import "../landing-v3.css";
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

/* Eight-point star (khatam) */
function Khatam({ size = 40 }: { size?: number }) {
  return (
    <svg className="mv-khatam" width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect x="9" y="9" width="26" height="26" stroke="#B86F52" strokeWidth="1.3" />
      <rect x="9" y="9" width="26" height="26" stroke="#B86F52" strokeWidth="1.3" transform="rotate(45 22 22)" />
      <circle cx="22" cy="22" r="5" fill="#E2B9A3" />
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
      <div className="m3-ci-top"><span className="m3-logo">PR</span><div><b>Palm Retreat</b><small>Web check-in · Step 3 of 3</small></div></div>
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
        <small>Palm Retreat · Lonavala</small>
        <b>Welcome, Riya</b>
        <span>Room 204 · 3 nights</span>
      </div>
      <div className="m3-po-grid">
        {[["wifi", "Wi-Fi"], ["food", "Dining"], ["mountain", "Experiences"], ["car", "Transport"], ["shield", "House rules"], ["bell", "Need help"]].map(([i, l]) => (
          <span key={l}><Icon name={i} size={17} />{l}</span>
        ))}
      </div>
      <div className="m3-po-wifi"><Icon name="wifi" size={16} /><div><small>Wi-Fi password</small><b>misty-valley-24</b></div><em>Copy</em></div>
      <div className="m3-po-row"><Icon name="clock" size={15} />Check-out by 11 AM · late checkout on request</div>
    </div>
  );
}

function ScreenExtras() {
  return (
    <div className="m3-scr m3-ex">
      <div className="m3-ex-head"><b>Make it special</b><small>Request in a tap, pay once confirmed</small></div>
      <div className="m3-ex-card up"><i className="ph ph-a" /><div><b>Valley View Suite</b><small>Upgrade · balcony, bathtub</small></div><em>+₹2,500<small>/night</small></em></div>
      <div className="m3-ex-card hot"><i className="ph ph-b" /><div><b>Bonfire &amp; BBQ</b><small>Tonight from 7 PM</small></div><em className="m3-reqpill"><Icon name="check" size={11} /> Requested</em></div>
      <div className="m3-ex-card"><i className="ph ph-c" /><div><b>Airport transfer</b><small>Pune airport → stay</small></div><em>₹2,200</em></div>
      <div className="m3-ex-card"><i className="ph ph-d" /><div><b>Café Malabar</b><small>Partner · 15% off with your code</small></div><em className="m3-code">PALM15</em></div>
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
        <div className="m3-url"><Icon name="link" size={11} />mehmaaan.in/s/7KQ2MX</div>
        <div className="m3-screens">
          {SCREENS.map((S, i) => (
            <div key={i} className={`m3-slide${i === step ? " on" : ""}${i < step ? " past" : ""}`} aria-hidden={i !== step}>
              <S />
            </div>
          ))}
        </div>
      </div>
      <div className={`m3-chip m3-chip-wa${step === 0 ? " show" : ""}`}>
        <div className="from"><i />Palm Retreat · WhatsApp</div>
        Hi Riya, check in before you arrive and skip the desk 🌿
        <span>mehmaaan.in/s/7KQ2MX</span>
      </div>
      <div className={`m3-chip m3-chip-same${step === 1 ? " show" : ""}`}>
        <strong>Checked in. Welcome!</strong>Their stay guide opens: Wi-Fi, rules, menus, help.
      </div>
      <div className={`m3-chip m3-chip-req${step === 2 ? " show" : ""}`}>
        <span className="dot" /><div><strong>New request · Bonfire &amp; BBQ</strong>₹1,800 · Room 204</div><em>Confirm</em>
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

/* ---------------- Studio: interactive builder ---------------- */

const THEMES = [
  { key: "forest", name: "Forest", brand: "#244D39", soft: "#91A88F", bg: "#F8F7F2" },
  { key: "terracotta", name: "Terracotta", brand: "#9A4A2F", soft: "#E3B68A", bg: "#FBF6F0" },
  { key: "heritage", name: "Heritage", brand: "#6E1F2B", soft: "#D9A441", bg: "#FBF7F0" },
  { key: "monsoon", name: "Monsoon", brand: "#155E63", soft: "#A7D3CF", bg: "#F2F7F6" },
  { key: "midnight", name: "Midnight", brand: "#1E2A44", soft: "#C9A86A", bg: "#F6F5F1" },
];

type Stage = "before" | "during" | "after";
const BLOCKS: { key: string; name: string; icon: string; stages: Stage[] }[] = [
  { key: "info", name: "Wi-Fi & house rules", icon: "wifi", stages: ["during"] },
  { key: "upgrade", name: "Room upgrades", icon: "upgrade", stages: ["before", "during"] },
  { key: "food", name: "Food menu", icon: "food", stages: ["during"] },
  { key: "exp", name: "Experiences", icon: "mountain", stages: ["before", "during"] },
  { key: "transfer", name: "Transfers", icon: "car", stages: ["before", "during"] },
  { key: "partners", name: "Local partners", icon: "handshake", stages: ["during"] },
  { key: "feedback", name: "Feedback", icon: "star", stages: ["after"] },
  { key: "rebook", name: "Book again", icon: "heart", stages: ["after"] },
];

function PreviewBlock({ k }: { k: string }) {
  switch (k) {
    case "info":
      return <div className="m3-pb m3-pb-info"><Icon name="wifi" size={15} /><div><small>Wi-Fi</small><b>misty-valley-24</b></div><Icon name="shield" size={15} /><div><small>Quiet hours</small><b>10 PM – 7 AM</b></div></div>;
    case "upgrade":
      return <div className="m3-pb m3-pb-feature"><i className="ph ph-a" /><div><small>Upgrade your stay</small><b>Valley View Suite</b><span>+₹2,500 / night</span></div><em>Upgrade</em></div>;
    case "food":
      return <div className="m3-pb"><h6>Hungry? Order to your room</h6><div className="m3-pb-row">{[["Kanda poha", "₹220"], ["Paneer butter masala", "₹420"], ["Masala chai", "₹90"]].map(([n, p]) => <span key={n}><b>{n}</b>{p}<em>ADD</em></span>)}</div></div>;
    case "exp":
      return <div className="m3-pb"><h6>Experiences</h6><div className="m3-pb-cards"><span><i className="ph ph-b" />Bonfire &amp; BBQ<b>₹1,800</b></span><span><i className="ph ph-c" />Sunrise yoga<b>Free</b></span></div></div>;
    case "transfer":
      return <div className="m3-pb m3-pb-line"><Icon name="car" size={15} /><div><b>Pune airport → Palm Retreat</b><small>Sedan · 2 hrs</small></div><em>₹2,200</em></div>;
    case "partners":
      return <div className="m3-pb m3-pb-line"><Icon name="handshake" size={15} /><div><b>Café Malabar</b><small>15% off with code PALM15</small></div><em>Reserve</em></div>;
    case "feedback":
      return <div className="m3-pb m3-pb-fb"><h6>How was your stay?</h6><div>{[0, 1, 2, 3, 4].map((i) => <span key={i}>★</span>)}</div><small>Tap a star to rate</small></div>;
    case "rebook":
      return <div className="m3-pb m3-pb-feature alt"><i className="ph ph-d" /><div><small>Thank you for staying</small><b>Come back, book direct</b><span>10% off your next stay</span></div><em>Dates</em></div>;
    default:
      return null;
  }
}

function StudioDemo() {
  const [theme, setTheme] = useState(THEMES[0]);
  const [stage, setStage] = useState<Stage>("during");
  const [on, setOn] = useState<string[]>(["info", "upgrade", "food", "exp", "feedback"]);
  const toggle = (k: string) => setOn((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]));
  const shown = BLOCKS.filter((b) => on.includes(b.key) && b.stages.includes(stage));
  const hiddenByStage = BLOCKS.filter((b) => on.includes(b.key) && !b.stages.includes(stage)).length;

  return (
    <div className="m3-studio" data-rv>
      <div className="m3-st-panel">
        <div className="m3-st-group">
          <h4><span>1</span>Pick blocks made for stays</h4>
          <div className="m3-st-blocks">
            {BLOCKS.map((b) => (
              <button key={b.key} type="button" className={on.includes(b.key) ? "on" : ""} aria-pressed={on.includes(b.key)} onClick={() => toggle(b.key)}>
                <Icon name={b.icon} size={16} />{b.name}<i>{on.includes(b.key) ? <Icon name="check" size={12} /> : "+"}</i>
              </button>
            ))}
          </div>
        </div>
        <div className="m3-st-group">
          <h4><span>2</span>Choose a look</h4>
          <div className="m3-st-themes">
            {THEMES.map((t) => (
              <button key={t.key} type="button" className={t.key === theme.key ? "on" : ""} aria-pressed={t.key === theme.key} onClick={() => setTheme(t)}>
                <i style={{ background: `linear-gradient(135deg, ${t.brand} 50%, ${t.soft} 50%)` }} />{t.name}
              </button>
            ))}
          </div>
        </div>
        <div className="m3-st-group">
          <h4><span>3</span>Show it at the right moment</h4>
          <div className="m3-st-stage" role="tablist" aria-label="Stay stage">
            {([["before", "Before arrival"], ["during", "During stay"], ["after", "After checkout"]] as [Stage, string][]).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={stage === k} type="button" className={stage === k ? "on" : ""} onClick={() => setStage(k)}>{l}</button>
            ))}
          </div>
          <p className="m3-st-hint">{hiddenByStage ? `${hiddenByStage} block${hiddenByStage > 1 ? "s" : ""} wait for another stage.` : "Every block you picked shows now."}</p>
        </div>
      </div>
      <div className="m3-st-preview">
        <div className="m3-phone sm" style={{ ["--pb" as string]: theme.brand, ["--ps" as string]: theme.soft, ["--pbg" as string]: theme.bg }}>
          <div className="m3-notch" />
          <div className="m3-pv">
            <div className="m3-pv-head"><span className="m3-logo">PR</span><b>Palm Retreat</b><Icon name="inbox" size={15} /></div>
            <div className="m3-pv-hero">
              <small>{stage === "before" ? "See you on Friday" : stage === "during" ? "Room 204 · Lonavala" : "Hope you got home safe"}</small>
              <b>{stage === "after" ? "Thank you, Riya" : "Welcome, Riya"}</b>
            </div>
            <div className="m3-pv-blocks">
              {shown.map((b) => <div key={`${b.key}-${stage}`} className="m3-pv-in"><PreviewBlock k={b.key} /></div>)}
              {!shown.length ? <p className="m3-pv-empty">Pick a block for this stage.</p> : null}
            </div>
          </div>
        </div>
        <span className="m3-sample">Sample portal</span>
      </div>
    </div>
  );
}

/* ---------------- Requests demo ---------------- */

const REQS = [
  { who: "Riya S. · Room 204", what: "Bonfire & BBQ", amt: "₹1,800", icon: "mountain" },
  { who: "Arjun M. · Room 108", what: "Late checkout, 3 PM", amt: "₹1,500", icon: "clock" },
  { who: "Neha & Kabir · Villa 2", what: "Pune airport transfer", amt: "₹2,200", icon: "car" },
  { who: "Sana K. · Room 112", what: "Birthday décor", amt: "₹2,499", icon: "sparkle" },
];

function RequestsDemo({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [confirmed, setConfirmed] = useState<number[]>(reduced ? [0, 1, 2] : []);
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setStarted(true); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);
  useEffect(() => {
    if (!started) return;
    const ts = [0, 1, 2].map((i) => window.setTimeout(() => setConfirmed((c) => (c.includes(i) ? c : [...c, i])), 900 + i * 1100));
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [started]);

  return (
    <div className="m3-reqs" ref={ref} aria-label="Sample requests list in the host dashboard" role="img">
      <div className="m3-reqs-top"><b>Requests</b><span>Today</span></div>
      {REQS.map((r, i) => {
        const ok = confirmed.includes(i);
        return (
          <div key={r.what} className={`m3-req${ok ? " ok" : ""}`}>
            <span className="m3-req-ic"><Icon name={r.icon} size={15} /></span>
            <div><b>{r.what}</b><small>{r.who}</small></div>
            <em>{r.amt}</em>
            <span className="m3-req-st">{ok ? <><Icon name="check" size={11} /> Confirmed</> : "New"}</span>
          </div>
        );
      })}
      <span className="m3-sample">Sample data</span>
    </div>
  );
}

/* ---------------- Page ---------------- */

const EXTRAS = [
  { icon: "upgrade", title: "Room upgrades", text: "Offer the better room before they arrive, with photos and the extra per night." },
  { icon: "clock", title: "Early check-in & late checkout", text: "The two questions every guest asks, answered with a price and a button." },
  { icon: "food", title: "Meals & in-room dining", text: "Your menu with a cart, buffet timings and meal-plan add-ons." },
  { icon: "mountain", title: "Experiences", text: "Treks, bonfires, spa, cooking classes. Guests request, you confirm." },
  { icon: "car", title: "Transfers & rentals", text: "Airport and station pickups, scooters and cabs, at your fixed fares." },
  { icon: "handshake", title: "Local partners", text: "Cafés and attractions nearby. Guests get a code, you get the commission." },
];

const JOURNEY = [
  { n: "01 · Before arrival", title: "Check-in, done before the journey ends", guest: "Details, ID and signature on their phone, in a few minutes.", host: "No queue at the desk. Clean records, reviewed in one place." },
  { n: "02 · On arrival", title: "Everything about the stay, in their pocket", guest: "Wi-Fi, house rules, timings, directions and whom to call.", host: "Fewer calls for the same five questions. A premium, branded first impression." },
  { n: "03 · During the stay", title: "The little extras, one tap away", guest: "Upgrades, meals, experiences, transfers and local favourites.", host: "More revenue from every stay. You confirm each request." },
  { n: "04 · After checkout", title: "A thank-you, and a reason to return", guest: "A personal note, a quick feedback form and an offer to come back.", host: "Reviews from happy guests, and repeat stays booked direct." },
];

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
    <div className="mh m3">
      <div className="mh-bar">Mehmaaan Nawazi, reimagined</div>
      <header className="mh-header">
        <nav className="mh-nav">
          <Link to="/" aria-label="mehmaaan home"><Brand /></Link>
          <div className="mh-links">
            <button type="button" onClick={() => go("experience")}>The experience</button>
            <button type="button" onClick={() => go("studio")}>Guest portal</button>
            <button type="button" onClick={() => go("extras")}>Extras</button>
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

      <section className="mv-hero m3-hero">
        <div className="mv-hero-copy">
          <p className="mh-kicker m3-fade" style={{ animationDelay: "0.05s" }}>Web check-in, guest portal &amp; guest CRM for homestays and hotels</p>
          <h1 className="m3-fade" style={{ animationDelay: "0.15s" }}>
            Make Hospitality feel personal.
            <span>Before they arrive.</span>
            <span>Long after they leave.</span>
          </h1>
          <p className="m3-lead m3-fade" style={{ animationDelay: "0.3s" }}>
            Check-in done before they reach you. <b>Everything about their stay</b> on their phone, in your name. And the little extras that make it memorable, one tap away.
          </p>
          <div className="mh-actions m3-fade" style={{ animationDelay: "0.42s" }}>
            <button className="mh-btn mv-cta-btn" type="button" onClick={() => setOpen(true)}>Early Access Registration <NudgeArrow /></button>
            <button className="mh-btn ghost" type="button" onClick={() => go("journey")}>See the guest journey</button>
          </div>
          <p className="mh-note m3-fade" style={{ animationDelay: "0.5s" }}>15 Day Free Trial + 51% OFF on Early Registrations by 31st Dec 2026</p>
        </div>
        <HeroPhone reduced={reduced} />
      </section>
      <div className="mv-toran" aria-hidden="true" />

      <section className="mh-split m3-story" id="experience">
        <div data-rv>
          <p className="mh-kicker">The moments before the welcome</p>
          <h2>They’ve travelled enough. <em>Don’t make check-in another task.</em></h2>
          <p>After a long journey, guests want to put their bags down; not fill out forms, search for documents or wait while details are collected.</p>
          <p>Mehmaaan moves the formalities online, before arrival, gives every guest a beautiful guide to their stay, and remembers them afterwards, the way a good host would.</p>
        </div>
        <div className="mh-photo" data-rv>
          <div className="inset" />
          <div className="mh-caption">The paperwork happens before the journey ends. The welcome happens when they arrive.</div>
        </div>
      </section>

      {/* Journey */}
      <section className="m3-journey" id="journey">
        <div className="mv-wrap">
          <div className="m3-head" data-rv>
            <p className="mh-kicker">The whole stay, thoughtfully hosted</p>
            <h2>A better stay for them. <em>An easier, richer one for you.</em></h2>
          </div>
          <ol className="m3-jsteps">
            {JOURNEY.map((j, i) => (
              <li key={j.n} data-rv style={{ transitionDelay: `${i * 0.12}s` }}>
                <div className="m3-jmark"><Khatam size={38} /><small>{j.n}</small></div>
                <h3>{j.title}</h3>
                <p className="m3-jg"><b>Guest</b>{j.guest}</p>
                <p className="m3-jh"><b>You</b>{j.host}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Studio */}
      <section className="m3-studio-sec" id="studio">
        <div className="mv-wrap">
          <div className="m3-head m3-head-split" data-rv>
            <div>
              <p className="mh-kicker">Mehmaaan Studio</p>
              <h2>Build your guest portal. <em>No code, no designer.</em></h2>
            </div>
            <p>Ready-made blocks for stays, your photos and prices, a look that matches your brand. Each property can have its own portal. Try it:</p>
          </div>
          <StudioDemo />
          <div className="m3-facts" data-rv>
            <span><b>25+</b>blocks made for hospitality</span>
            <span><b>10</b>ready themes</span>
            <span><b>3</b>stay stages, each with its own content</span>
            <span><b>0</b>apps for guests to download</span>
          </div>
        </div>
      </section>

      {/* Extras */}
      <section className="m3-extras" id="extras">
        <div className="mv-wrap">
          <div className="m3-head" data-rv>
            <p className="mh-kicker">Earn more from every stay</p>
            <h2>Sell what you already offer, <em>and what’s around you.</em></h2>
          </div>
          <div className="m3-ex-grid">
            {EXTRAS.map((x, i) => (
              <div className="m3-ex-tile" key={x.title} data-rv style={{ transitionDelay: `${(i % 3) * 0.08}s` }}>
                <span className="m3-ex-ic"><Icon name={x.icon} size={20} /></span>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </div>
            ))}
          </div>
          <div className="m3-confirm">
            <div data-rv>
              <p className="mh-kicker">You stay in control</p>
              <h3>Nothing is booked <em>without you.</em></h3>
              <p>Every extra arrives as a request. Confirm or decline in a tap, and the guest sees it on their portal. They pay online or at checkout.</p>
              <ul>
                <li><Icon name="check" size={14} />Set availability and limits per item</li>
                <li><Icon name="check" size={14} />Show extras only to the right bookings, such as meal plans</li>
                <li><Icon name="check" size={14} />Partners know which stay sent the guest</li>
              </ul>
            </div>
            <RequestsDemo reduced={reduced} />
          </div>
        </div>
      </section>

      {/* Impact */}
      <section className="m3-impact">
        <div className="mv-wrap">
          <div className="m3-head m3-center" data-rv>
            <p className="mh-kicker">What changes</p>
            <h2>A small property. <em>A big-brand welcome.</em></h2>
          </div>
          <div className="m3-impact-grid">
            <div className="m3-impact-card" data-rv>
              <span className="m3-tag">For your guests</span>
              <ul>
                <li><Icon name="phone" size={18} /><div><b>Everything in one place</b>Wi-Fi, rules, menus and directions without calling the front desk.</div></li>
                <li><Icon name="sparkle" size={18} /><div><b>A stay that feels premium</b>Your name, your colours and your photos, from the first message.</div></li>
                <li><Icon name="heart" size={18} /><div><b>The extras they would have asked for</b>Booked in a tap, tracked in My requests.</div></li>
              </ul>
            </div>
            <div className="m3-impact-card dark" data-rv style={{ transitionDelay: "0.1s" }}>
              <span className="m3-tag">For you</span>
              <ul>
                <li><Icon name="clock" size={18} /><div><b>Shorter queues at the desk</b>Check-in is done before they arrive.</div></li>
                <li><Icon name="sparkle" size={18} /><div><b>More revenue per stay</b>From your own services and from partner commissions.</div></li>
                <li><Icon name="users" size={18} /><div><b>Every guest remembered</b>Stays, feedback and requests on one guest profile, ready for the next campaign.</div></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Platform */}
      <section className="m3-platform" id="platform">
        <div className="mv-wrap">
          <div className="m3-head" data-rv>
            <p className="mh-kicker">One platform</p>
            <h2>Four tools. <em>One guest profile.</em></h2>
          </div>
          <div className="m3-mods">
            {[
              ["pen", "Web check-in", "Custom forms, ID and signatures, review and approve."],
              ["layout", "Guest portal", "Your branded stay site, built in Mehmaaan Studio."],
              ["inbox", "Extras & requests", "Upgrades, dining, experiences, transfers, partners."],
              ["users", "Guest CRM", "Feedback, segments and campaigns that bring them back."],
            ].map(([i, t, d], k) => (
              <div className="m3-mod" key={t} data-rv style={{ transitionDelay: `${k * 0.08}s` }}>
                <Icon name={i} size={20} />
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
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
        <p className="mv-cta-sub">Check-in, guest portal, extras and guest CRM on one plan. 15 Day Free Trial + 51% OFF on Early Registrations by 31st Dec 2026.</p>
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
