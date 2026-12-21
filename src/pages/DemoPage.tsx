import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { EarlyAccessModal } from "./EarlyAccessModal";
import { Brand } from "./LandingPage";
import "../landing.css";
import "../landing-v2.css";
import "../landing-v3.css";
import "../landing-v4.css";
import "../demo.css";

const IMPACT = [
  { n: "74%", t: "online check-in ratio", d: "Most guests finish details, ID and signature on their phone before they reach you. The desk queue disappears." },
  { n: "₹23.5K", t: "uplift per month", d: "Upgrades, meals, rides and partner experiences, offered at the moment guests are deciding." },
  { n: "+18%", t: "extra revenue", d: "From room upgrades, rentals and local tie-ups booked through your guest portal." },
  { n: "500+", t: "hours gained annually", d: "No photocopies, no chasing IDs on WhatsApp, no retyping registers at midnight." },
];


export function DemoPage() {
  const navigate = useNavigate();
  useEffect(() => {
    document.title = "Book a demo | Mehmaaan";
  }, []);
  return (
    <div className="mh m3 m4 dm">
      <header className="mh-header">
        <nav className="mh-nav">
          <Link to="/" aria-label="mehmaaan home"><Brand /></Link>
        </nav>
      </header>

      <main>
        <section className="dm-hero" id="book">
          <div className="dm-hero-copy">
            <p className="mh-kicker">Book a demo</p>
            <h1>See what a personal welcome <em>does for your business.</em></h1>
            <p className="dm-lead">One relaxed call with our team. We show you Mehmaaan on your own property, with your own rooms, extras and guests, and leave you with a clear picture of what it adds.</p>
            <ul className="dm-points">
              <li>No pressure, no long sales pitch</li>
              <li>Set up for your property, not a generic tour</li>
              <li>15 Day Free Trial + 51% OFF on registrations by 31st Dec 2026</li>
            </ul>
          </div>
          <div className="dm-form">
            <EarlyAccessModal inline onClose={() => navigate("/")} />
          </div>
        </section>

        <section className="dm-impact">
          <div className="dm-wrap">
            <p className="mh-kicker">Business impact</p>
            <h2>What hosts get <em>on average.</em></h2>
            <div className="dm-impact-grid">
              {IMPACT.map((i) => (
                <div key={i.n} className="dm-stat">
                  <b>{i.n}</b>
                  <span>{i.t}</span>
                  <p>{i.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

      </main>

      <footer className="mh-footer dm-foot">
        <div className="mh-copy">
          <span>© 2026 Mehmaaan. Thoughtfully made for hospitality.</span>
          <span className="dm-foot-links"><Link to="/">Home</Link><Link to="/faq">FAQ</Link><Link to="/your-data">Your data</Link></span>
        </div>
      </footer>
    </div>
  );
}
