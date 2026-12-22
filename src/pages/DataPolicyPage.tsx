import { Link } from "react-router-dom";
import "../landing.css";
import { asset } from "../lib";
import { SiteFooter } from "../SiteFooter";
import { openCookieSettings } from "../consent";

const CONTACT = "hello.mehmaaan@gmail.com";

const promises = [
  {
    icon: asset("/landing/052b7.svg"),
    title: "Your guests’ data belongs to you",
    body: "Guest details, ID documents and signatures are collected only for the host who sent the check-in link. Mehmaaan has no access to them, and they are never sold, rented or shared.",
  },
  {
    icon: asset("/landing/99382.svg"),
    title: "Protected in transit and at rest",
    body: "Everything travels over encrypted HTTPS connections. Stored records sit in a managed database that encrypts data at rest, with access locked down by row-level security rules.",
  },
  {
    icon: asset("/landing/d48e3.svg"),
    title: "Only what the stay needs",
    body: "You choose the fields on your check-in form. We don’t ask guests for anything you haven’t asked for, and we never need card numbers, PINs, OTPs or passwords.",
  },
  {
    icon: asset("/landing/9e7a6.svg"),
    title: "You stay in control",
    body: "Hosts can see and delete the records they collect at any time. Guests ask their host to correct or remove their details.",
  },
];

export function DataPolicyPage() {
  return (
    <div className="mh">
      <div className="mh-bar">Mehmaaan Nawazi, reimagined</div>
      <header className="mh-header">
        <nav className="mh-nav">
          <Link to="/" className="mh-brand"><span className="mh-mark">म</span><span>mehmaaan</span></Link>
          <Link className="mh-btn mh-btn-head" to="/demo">Book a demo ↗</Link>
        </nav>
      </header>

      <main className="mh-data">
        <section className="mh-data-hero">
          <p className="mh-kicker">Your data</p>
          <h1>Your guests’ data. <em>Only yours.</em></h1>
          <p className="mh-data-lead">
            Hospitality starts with trust. Mehmaaan is built so that the details your guests share before arrival stay
            private, protected and in your hands.
          </p>
          <p className="mh-data-pledge">Mehmaaan does not have access to any guest check-in data.</p>
          <img className="mh-data-art" src={asset("/landing/usp-right.svg")} alt="" />
        </section>

        <section className="mh-data-grid" aria-label="Our data promises">
          {promises.map((item) => (
            <article key={item.title} className="mh-data-card">
              <img src={item.icon} alt="" />
              <h2>{item.title}</h2>
              <p>{item.body}</p>
            </article>
          ))}
        </section>

        <section className="mh-data-detail">
          <div>
            <h2>What this website collects</h2>
            <p>
              When you register for early access we store your name, your phone or email, and the optional company,
              property and note you add. We use them only to contact you about Mehmaaan early access. The website
              itself can only add a registration; it cannot read registrations back.
            </p>
          </div>
          <div>
            <h2>Guest check-in data</h2>
            <p>
              Mehmaaan does not have access to any guest check-in data. Details collected through a check-in link are
              available only to the host who created the booking and are kept separate from every other host. Hosts
              decide how long to keep them and can delete them at any time.
            </p>
          </div>
          <div>
            <h2>Built for India’s data law</h2>
            <p>
              We are building Mehmaaan with India’s Digital Personal Data Protection Act, 2023 in mind: clear purpose,
              minimal collection, and the right to access, correct and erase personal data.
            </p>
          </div>
          <div id="cookies">
            <h2>Cookies and analytics on this website</h2>
            <p>
              This website uses Google Analytics to understand which pages and guides are useful to hosts. Analytics
              cookies are set only if you accept them; until then Google receives only cookieless signals with no
              identifiers stored on your device. We run no ads, we don’t use advertising cookies, and we never sell
              data. The host app and guest check-in links never use analytics. Your choice is remembered for 12 months.{" "}
              <button type="button" className="mh-link-btn" onClick={openCookieSettings}>Change cookie settings</button>
            </p>
          </div>
          <div>
            <h2>Questions or requests</h2>
            <p>
              For questions about your early access registration or anything about privacy, write to{" "}
              <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. We reply within a few working days.
            </p>
          </div>
        </section>

        <p className="mh-data-updated">Last updated 21 December 2026</p>
      </main>
      <SiteFooter />
    </div>
  );
}
