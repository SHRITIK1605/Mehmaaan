import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useStore } from "../store";
import { EarlyAccessModal } from "./EarlyAccessModal";
import "../landing.css";
import { asset } from "../lib";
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

/* Scales the hero visual as one fixed-size canvas so the phone always stays inside the arch. */
function useCanvasScale() {
  const ref = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const hero = heroRef.current;
    if (!el || !hero) return;
    const update = () => {
      // Hero text scales with the hero width (1180px = original desktop size)
      hero.style.setProperty("--mh-hs", String(Math.min(1, hero.clientWidth / 1180)));
      const mobile = window.matchMedia("(max-width: 720px)").matches;
      const base = mobile ? 543 : 591;
      const scale = Math.min(1, el.clientWidth / base);
      el.style.setProperty("--mh-s", String(scale));
      el.style.setProperty("--mh-x", mobile ? "-48px" : "0px");
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    ro.observe(hero);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);
  return { ref, heroRef };
}

export function LandingPage({ startOpen = false }: { startOpen?: boolean }) {
  const { loggedIn } = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { ref: visualRef, heroRef } = useCanvasScale();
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
            <button type="button" onClick={() => go("how")}>How it works</button>
            <button type="button" onClick={() => go("platform")}>Platform</button>
            <a href={`${SITE}/blog`}>Guides</a>
            {loggedIn ? <Link to="/app/bookings">For hosts</Link> : <button type="button" onClick={() => go("how")}>For hosts</button>}
          </div>
          <button className="mh-btn mh-btn-head" type="button" onClick={() => setOpen(true)}>
            Early Access
            <svg className="mh-arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
              <path d="M3.5 10.5L10.5 3.5M10.5 3.5H5M10.5 3.5V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </nav>
      </header>

      <section className="mh-hero" ref={heroRef}>
        <div>
          <p className="mh-kicker">Web check-in &amp; guest CRM for homestays and hotels</p>
          <h1>
            Make Hospitality feel personal.
            <span>Digital checkins</span>
            <span>Personal welcomes</span>
          </h1>
          <div className="mh-actions">
            <button className="mh-btn" type="button" onClick={() => setOpen(true)}>Early Access Registration ↗</button>
            <button className="mh-btn ghost" type="button" onClick={() => go("experience")}>Discover the experience</button>
          </div>
          <p className="mh-note">15 Day Free Trial + 51% OFF on Early Registrations by 31st Dec 2026</p>
        </div>
        <div className="mh-visual" ref={visualRef}>
          <div className="mh-visual-canvas">
          <img className="mh-arch" src={asset("/landing/b2738.svg")} alt="" />
          <div className="mh-phone">
            <div className="mh-phone-bar"><span>‹</span><strong>mehmaaan</strong><span>☰</span></div>
            <div className="mh-thumb" />
            <h2>Welcome, Tanya.</h2>
            <p>Your stay at Aarya Stays 3 BHK<br />Dec 14 — Dec 19 · 4 guests</p>
            <div className="mh-progress"><i className="on" /><i /><i /></div>
            <p className="mh-label">Guest details</p>
            <div className="mh-field">Full name ·</div>
            <p className="mh-label">Identity document</p>
            <div className="mh-field">＋ Upload your ID · PDF or photo</div>
            <button className="mh-phone-btn" type="button" onClick={() => setOpen(true)}>Continue check-in →</button>
          </div>
          <div className="mh-float left">
            <strong>Before they arrive</strong>
            <span>Guest details, documents</span>
            <span>and signatures collected.</span>
          </div>
          <div className="mh-float right">
            <strong>A warmer arrival</strong>
            <span>Less admin at the door.</span>
            <span>More time to host.</span>
          </div>
          </div>
        </div>
        {/* On phones the canvas is too small for the floating labels, so they sit below it */}
        <div className="mh-float-row">
          <div className="mh-float-card">
            <strong>Before they arrive</strong>
            <span>Guest details, documents and signatures collected.</span>
          </div>
          <div className="mh-float-card">
            <strong>A warmer arrival</strong>
            <span>Less admin at the door. More time to host.</span>
          </div>
        </div>
      </section>

      <section className="mh-benefits" id="platform">
        <div className="mh-benefit">
          <img src={asset("/landing/d48e3.svg")} alt="" />
          <span><strong>Made for your property</strong><span>Custom check-in forms</span></span>
        </div>
        <div className="mh-benefit">
          <img src={asset("/landing/99382.svg")} alt="" />
          <span><strong>Ready before arrival</strong><span>Digital guest verification</span></span>
        </div>
        <div className="mh-benefit">
          <img src={asset("/landing/9e7a6.svg")} alt="" />
          <span><strong>One clear view</strong><span>Guest and booking dashboard</span></span>
        </div>
        <div className="mh-benefit">
          <img src={asset("/landing/052b7.svg")} alt="" />
          <span><strong>Your data, your control</strong><span>Privacy-conscious by design</span></span>
        </div>
      </section>

      <section className="mh-split" id="experience">
        <div>
          <p className="mh-kicker">The moments before the welcome</p>
          <h2>They’ve travelled enough. <em>Don’t make check-in another task.</em></h2>
          <p>After a long journey, guests want to put their bags down; not fill out forms, search for documents or wait while details are collected.</p>
          <p>Mehmaaan moves the formalities online, before arrival, so the first moments at your property can feel like hospitality.</p>
          <button className="mh-btn ghost" type="button" onClick={() => go("how")}>See how it works ↗</button>
        </div>
        <div className="mh-photo">
          <div className="inset" />
          <div className="mh-caption">The paperwork happens before the journey ends. The welcome happens when they arrive.</div>
        </div>
      </section>

      <section className="mh-how" id="how">
        <div className="mh-how-grid">
          <div>
            <div className="mh-step">
              <b>01</b>
              <span><strong>Create a booking</strong><span>Add stay details</span></span>
              <small>Set up</small>
            </div>
            <div className="mh-step">
              <b>02</b>
              <span><strong>Send the check-in link</strong><span>Now OR at a scheduled time before checkin.</span></span>
              <small>Connect</small>
            </div>
            <div className="mh-step">
              <b>03</b>
              <span><strong>Welcome them prepared</strong><span>Manage every checkins in one view & get your guest ready for a <em>WARM WELCOME!</em></span></span>
              <small>Welcome</small>
            </div>
          </div>
          <div className="mh-how-copy">
            <p className="mh-kicker">Simple for hosts. Easy for guests.</p>
            <h2>From booking<br />to welcome, with<br />3 thoughtful steps</h2>
          </div>
        </div>
      </section>

      <section className="mh-compare">
        <div>
          <p className="mh-eyebrow terra">A BETTER RHYTHM TO HOSTING</p>
          <h2>Less admin.<em>More hospitality.</em></h2>
          <p className="mh-eyebrow">BEFORE</p>
          <ul className="mh-before">
            <li><span><span className="mh-x">×</span>Collecting details at the door</span><span className="mh-tag">AT THE DOOR</span></li>
            <li><span><span className="mh-x">×</span>Following up for missing documents</span><span className="mh-tag">CHASING</span></li>
            <li><span><span className="mh-x">×</span>Coordinating arrivals over messages</span><span className="mh-tag">BACK AND FORTH</span></li>
            <li><span><span className="mh-x">×</span>Searching across scattered guest information</span><span className="mh-tag">SCATTERED</span></li>
          </ul>
        </div>
        <div className="mh-with">
          <p>WITH MEHMAAAN</p>
          <ul>
            <li>
              <span className="mh-check" aria-hidden="true">
                <img src={asset("/landing/04246.svg")} alt="" />
                <img className="tick" src={asset("/landing/be22e.svg")} alt="" />
              </span>
              <span>Digital guest registration before arrival</span>
            </li>
            <li>
              <span className="mh-check" aria-hidden="true">
                <img src={asset("/landing/04246.svg")} alt="" />
                <img className="tick" src={asset("/landing/be22e.svg")} alt="" />
              </span>
              <span>Documents collected online,<br />follow ups in a click</span>
            </li>
            <li>
              <span className="mh-check" aria-hidden="true">
                <img src={asset("/landing/04246.svg")} alt="" />
                <img className="tick" src={asset("/landing/be22e.svg")} alt="" />
              </span>
              <span>Check-in links shared at the right time</span>
            </li>
            <li>
              <span className="mh-check" aria-hidden="true">
                <img src={asset("/landing/04246.svg")} alt="" />
                <img className="tick" src={asset("/landing/be22e.svg")} alt="" />
              </span>
              <span>Guest information organised in one place</span>
            </li>
          </ul>
        </div>
      </section>

      <section className="mh-trust" id="trust">
        <div className="mh-trust-inner">
          <p className="mh-kicker" style={{ color: "#e2b9a3" }}>TRUST IS PART OF HOSPITALITY</p>
          <h2>Your guests’ data.<em>Only yours.</em></h2>
          <p>Good hosting is personal. Your guest<br />information should be treated that way, too.</p>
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

      <footer className="mh-footer">
        <div className="mh-footer-grid">
          <div>
            <Brand small />
            <div className="brand">mehmaaan</div>
            <p className="blurb">Mehmaaan Nawazi, reimagined. Thoughtful technology for a more personal guest experience.</p>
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
