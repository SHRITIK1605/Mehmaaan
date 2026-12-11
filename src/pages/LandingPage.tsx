import type { ReactElement } from "react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { EarlyAccessModal } from "./EarlyAccessModal";
import "../landing.css";
import "../landing-v2.css";
import { FAQ } from "../faq";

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

/* Scales the hero illustration as one fixed-size canvas (600 x 560) so nothing inside it reflows. */
function useCanvasScale() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => el.style.setProperty("--mv-s", String(Math.min(1, el.clientWidth / 600)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return ref;
}

/* Lotus (kamal), used as the stage marker */
function Lotus({ size = 44 }: { size?: number }) {
  return (
    <svg className="mv-lotus" width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <g stroke="#B86F52" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M22 9C17 15 17 24 22 30C27 24 27 15 22 9Z" fill="#F3E1D6" />
        <path d="M22 30C16 28 11 22 11 15C15 16 19 19 21 23" />
        <path d="M22 30C28 28 33 22 33 15C29 16 25 19 23 23" />
        <path d="M22 31C14 31 7 27 5 21C10 20 15 22 18 25" />
        <path d="M22 31C30 31 37 27 39 21C34 20 29 22 26 25" />
        <path d="M12 35H32" />
        <path d="M16 38.5H28" strokeOpacity="0.6" />
      </g>
    </svg>
  );
}

/* Rangoli: lotus mandala with marigold dots */
function Rangoli({ className }: { className?: string }) {
  const ring = (n: number, offset: number, el: (i: number) => ReactElement) =>
    Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`rotate(${(i * 360) / n + offset} 60 60)`}>{el(i)}</g>
    ));
  return (
    <svg className={className} width="120" height="120" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      {ring(8, 0, () => <path d="M60 60C52 48 52 34 60 22C68 34 68 48 60 60Z" fill="#F3E1D6" stroke="#C9957A" strokeWidth="1.4" />)}
      {ring(8, 22.5, () => <path d="M60 60C55 50 55 42 60 34C65 42 65 50 60 60Z" fill="#E2B9A3" />)}
      {ring(16, 0, () => <circle cx="60" cy="10" r="2.4" fill="#D9935F" />)}
      {ring(8, 22.5, () => <circle cx="60" cy="17" r="1.6" fill="#7D9283" />)}
      <circle cx="60" cy="60" r="9" fill="#F8F5EF" stroke="#C9957A" strokeWidth="1.4" />
      <circle cx="60" cy="60" r="3.5" fill="#7D9283" />
    </svg>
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

/* Paisley (ambi) bullet */
function Paisley() {
  return (
    <svg className="mv-paisley" width="16" height="20" viewBox="-8 -12 16 22" fill="none" aria-hidden="true">
      <path d="M0 9C-7 9-9 1-4.5-3.5C-1.5-6.5 3-8 4-11C6-6 6.5-1 4.5 3.5C3.3 6.5 1.8 9 0 9Z" stroke="#B86F52" strokeWidth="1.3" fill="#F3E1D6" />
      <circle cx="-0.5" cy="3" r="1.6" fill="#233F35" />
    </svg>
  );
}

const STAGES = [
  {
    step: "01 · Before arrival",
    title: "Get them ready",
    items: [
      ["Check-in links", "Sent now or scheduled, on WhatsApp, SMS or email."],
      ["Custom check-in forms", "Ask only what your property needs."],
      ["ID and signatures", "Guests upload documents and sign on their phone."],
    ],
  },
  {
    step: "02 · At the door",
    title: "Welcome them",
    items: [
      ["One clear dashboard", "Every booking and check-in status in one view."],
      ["Follow-ups in a click", "Nudge guests for anything still missing."],
      ["Guest profiles", "Every stay, document and note, kept together."],
    ],
  },
  {
    step: "03 · After checkout",
    title: "Hear from them",
    items: [
      ["Post-stay feedback", "Hear concerns privately; invite happy guests to review."],
      ["Automated follow-ups", "Thank-you notes and reminders that send themselves."],
      ["Guest segmentation", "Group by stays, season, city, party size or rating."],
    ],
  },
  {
    step: "04 · Between stays",
    title: "Bring them back",
    items: [
      ["Campaigns & returning-guest offers", "Write once, send to the right segment."],
      ["Direct booking links", "Repeat guests book with you, not through an OTA."],
      ["Performance tracking", "Opens, clicks and direct bookings in rupees."],
    ],
  },
];

export function LandingPage({ startOpen = false }: { startOpen?: boolean }) {
  const { loggedIn } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const visualRef = useCanvasScale();
  const [open, setOpen] = useState(startOpen || params.get("register") === "1");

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
    <div className="mh">
      <div className="mh-bar">Mehmaaan Nawazi, reimagined</div>
      <header className="mh-header">
        <nav className="mh-nav">
          <Link to="/" aria-label="mehmaaan home"><Brand /></Link>
          <div className="mh-links">
            <button type="button" onClick={() => go("experience")}>The experience</button>
            <button type="button" onClick={() => go("platform")}>Platform</button>
            <button type="button" onClick={() => go("together")}>See it together</button>
            <a href={`${SITE}/blog`}>Guides</a>
            {loggedIn ? <Link to="/app/bookings">For hosts</Link> : <button type="button" onClick={() => go("platform")}>For hosts</button>}
          </div>
          <button className="mh-btn mh-btn-head" type="button" onClick={() => setOpen(true)}>
            Early Access
            <svg className="mh-arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3.5 10.5L10.5 3.5M10.5 3.5H5M10.5 3.5V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </nav>
      </header>

      <section className="mv-hero">
        <div className="mv-hero-copy">
          <p className="mh-kicker">Web check-in &amp; guest CRM for homestays and hotels</p>
          <h1>
            Make Hospitality feel personal.
            <span>Before they arrive.</span>
            <span>Long after they leave.</span>
          </h1>
          <p className="mv-lead">
            Mehmaaan is one platform for independent stays: <b>digital check-in</b> that gets guests ready before arrival, and a{" "}
            <b>simple guest CRM</b> that brings them back.
          </p>
          <div className="mh-actions">
            <button className="mh-btn mv-cta-btn" type="button" onClick={() => setOpen(true)}>Early Access Registration <NudgeArrow /></button>
            <button className="mh-btn ghost" type="button" onClick={() => go("platform")}>See what’s included</button>
          </div>
          <p className="mh-note">15 Day Free Trial + 51% OFF on Early Registrations by 31st Dec 2026</p>
        </div>
        <div className="mv-visual" ref={visualRef}>
          <div className="mv-canvas">
            <div className="mv-arch"><div className="mv-jaali" /></div>
            <div className="mv-phone">
              <div className="mv-pbar"><span>‹</span><strong>mehmaaan</strong><span>☰</span></div>
              <div className="mv-prof">
                <span className="mv-av">TS</span>
                <div><h2>Tanya Sharma</h2><span>Guest since 2024 · 3 stays · Returning</span></div>
              </div>
              <ul className="mv-tl">
                <li><i /><div><b>Checked in online</b><span>ID verified · signed · 4 guests</span></div><small>Check-in</small></li>
                <li><i /><div><b>Stayed 14–19 Dec</b><span>Aarya Stays 3 BHK</span></div><small>Stay</small></li>
                <li className="c"><i /><div><b>Shared feedback ★★★★★</b><span>“Loved the morning chai”</span></div><small>Feedback</small></li>
                <li className="c"><i /><div><b>Added to Returning guests</b><span>Segment · 38 guests</span></div><small>Segment</small></li>
                <li className="n"><i /><div><b>New Year offer</b><span>Scheduled · direct booking link</span></div><small>Campaign</small></li>
              </ul>
              <button className="mv-pbtn" type="button" onClick={() => setOpen(true)}>Send check-in link →</button>
            </div>
            <div className="mv-float a"><strong>Before they arrive</strong>Details, documents and<br />signatures collected.</div>
            <div className="mv-float b"><strong>After they leave</strong>Feedback, follow-ups and<br />a reason to come back.</div>
            <div className="mv-wa">
              <div className="from"><i />Aarya Stays · WhatsApp</div>
              <div className="bubble">Tanya, your favourite room is free over New Year. Book direct for 10% off 🌿<span>mehmaaan.in/b/aarya ↗</span></div>
            </div>
          </div>
        </div>
      </section>
      <div className="mv-toran" aria-hidden="true" />

      <section className="mh-split" id="experience">
        <div>
          <p className="mh-kicker">The moments before the welcome</p>
          <h2>They’ve travelled enough. <em>Don’t make check-in another task.</em></h2>
          <p>After a long journey, guests want to put their bags down; not fill out forms, search for documents or wait while details are collected.</p>
          <p>Mehmaaan moves the formalities online, before arrival, and remembers every guest afterwards, the way a good host would.</p>
        </div>
        <div className="mh-photo">
          <div className="inset" />
          <div className="mh-caption">The paperwork happens before the journey ends. The welcome happens when they arrive.</div>
        </div>
      </section>

      <section className="mv-platform" id="platform">
        <div className="mv-wrap">
          <div className="mv-phead">
            <div>
              <p className="mh-kicker">What Mehmaaan does</p>
              <h2>One platform for the <em>whole stay, and the next one.</em></h2>
            </div>
            <p>Check-in and guest relationships are not two products to stitch together. Every stage writes to the same guest profile, so what you learn at check-in powers what you send after checkout.</p>
          </div>
          <div className="mv-stages">
            {STAGES.map((stage) => (
              <div className="mv-stage" key={stage.step}>
                <div className="mv-shead">
                  <Lotus />
                  <div><small>{stage.step}</small><h3>{stage.title}</h3></div>
                </div>
                <ul>
                  {stage.items.map(([title, text]) => (
                    <li key={title}><b>{title}</b><span>{text}</span></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mv-modules" aria-hidden="true"><div><span>Web check-in</span></div><div><span>Guest relationships (CRM)</span></div></div>
          <div className="mv-hub-line" aria-hidden="true" />
          <div className="mv-hub">
            <div className="mv-jaali" />
            <Lotus size={38} />
            <h3>One guest profile</h3>
            <p>Check-in details build the profile. Feedback and stays shape the segments. Direct bookings flow back in as new check-ins. All on one plan, with one login.</p>
          </div>
        </div>
      </section>

      <section className="mv-together" id="together">
        <div className="mv-tcopy">
          <p className="mh-kicker">See it work together</p>
          <h2>Manage relationships, <em>not just records.</em></h2>
          <p>Because check-in already knows who your guests are, the CRM needs no setup. Your guest list is ready on day one.</p>
          <ul>
            <li><Paisley /><div><b>Segments fill themselves</b><span>Every completed check-in lands in the right groups.</span></div></li>
            <li><Paisley /><div><b>Checkout starts the follow-up</b><span>Feedback requests go out automatically after each stay.</span></div></li>
            <li><Paisley /><div><b>Campaigns end in a booking</b><span>Each offer carries your direct link, and you see what it earned.</span></div></li>
          </ul>
        </div>
        <div className="mv-dash" aria-label="Example Mehmaaan guest dashboard with sample data" role="img">
          <div className="mv-dtop">
            <span className="mh-brand"><span className="mh-mark">म</span><span>mehmaaan</span></span>
            <div className="mv-dtabs"><span>Bookings</span><span>Check-ins</span><span className="on">Guests</span><span>Campaigns</span><span>Feedback</span></div>
            <span className="mv-prop">Aarya Stays ▾</span>
          </div>
          <div className="mv-dbody">
            <div className="mv-dside">
              <h4>Segments</h4>
              <div className="on"><span>Returning guests</span><b>38</b></div>
              <div><span>Families with kids</span><b>61</b></div>
              <div><span>Weekend · from Pune</span><b>112</b></div>
              <div><span>Left 5★ feedback</span><b>87</b></div>
              <div><span>No stay in 12 months</span><b>49</b></div>
              <h4>Automations</h4>
              <div><span>Post-stay feedback</span><b className="ok">On</b></div>
              <div><span>Stay anniversary</span><b className="ok">On</b></div>
              <div><span>Diwali offer</span><b>Draft</b></div>
            </div>
            <div className="mv-dmain">
              <h5>New Year return offer</h5>
              <p className="meta">Campaign · Returning guests · WhatsApp + email · sent 2 Dec</p>
              <div className="mv-kpis">
                <div><span>Sent</span><b>38</b></div>
                <div><span>Opened</span><b>81%</b></div>
                <div><span>Link clicks</span><b>19</b></div>
                <div><span>Booked direct</span><b>7</b><i>₹1.4L</i></div>
              </div>
              <div className="mv-box">
                <div className="ct">Automation · After every stay<span className="ok">● Running</span></div>
                <div className="mv-flow">
                  <div className="ci"><b>Check-in</b>Guest checks out</div><em>→</em>
                  <div><b>Day 1</b>“How was your stay?”</div><em>→</em>
                  <div><b>If 4–5★</b>Invite a review</div><em>→</em>
                  <div><b>Day 300</b>Return offer + link</div>
                </div>
              </div>
              <div className="mv-box">
                <div className="ct">Next arrivals<span>Check-in status</span></div>
                <div className="mv-arrivals">
                  <span>Rohan &amp; Kavya · 22 Dec <b className="ok">Ready ✓</b></span>
                  <span>Meera J. · 24 Dec <b className="warn">ID missing · nudge</b></span>
                </div>
              </div>
            </div>
          </div>
          <span className="mv-sample">Sample data</span>
        </div>
      </section>

      <section className="mh-trust mv-trust" id="trust">
        <div className="mv-jaali mv-trust-jaali" aria-hidden="true" />
        <div className="mh-trust-inner">
          <p className="mh-kicker" style={{ color: "#e2b9a3" }}>TRUST IS PART OF HOSPITALITY</p>
          <h2>Your guests’ data.<em>Only yours.</em></h2>
          <p>Good hosting is personal. Your guest information should be treated that way, too. Guests choose what they hear from you, and can opt out in one tap.</p>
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

      <section className="mh-faq" id="faq" aria-labelledby="faq-title">
        <p className="mh-kicker">Questions hosts ask</p>
        <h2 id="faq-title">Good to know</h2>
        <div className="mh-faq-list">
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mv-cta">
        <Rangoli className="mv-orn l" />
        <Rangoli className="mv-orn r" />
        <p className="mh-kicker">Early access is open</p>
        <h2>Welcome them once. <em>Welcome them back.</em></h2>
        <p className="mv-cta-sub">Check-in and guest relationships on one plan. 15 Day Free Trial + 51% OFF on Early Registrations by 31st Dec 2026.</p>
        <div className="mh-actions">
          <button className="mh-btn mv-cta-btn" type="button" onClick={() => setOpen(true)}>Early Access Registration <NudgeArrow /></button>
          <a className="mh-btn ghost" href="mailto:hello.mehmaaan@gmail.com">Write to us</a>
        </div>
      </section>

      <div className="mv-toran" aria-hidden="true" />
      <footer className="mh-footer">
        <div className="mh-footer-grid">
          <div>
            <Brand small />
            <div className="brand">mehmaaan</div>
            <p className="blurb">Mehmaaan Nawazi, reimagined. Thoughtful technology for a more personal guest experience, from the first link to the next stay.</p>
          </div>
          <div>
            <h3>For hosts</h3>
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
    </div>
  );
}
