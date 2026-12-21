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
  { n: "74%", t: "online check-in ratio", d: "Guests finish details, ID and signature on their phone before they reach you." },
  { n: "₹23.5K", t: "uplift per month", d: "Upgrades, meals, rides and partner experiences, offered while guests are deciding." },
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
          <div className="dm-form">
            <EarlyAccessModal inline plain onClose={() => navigate("/")} />
          </div>
          <div className="dm-hero-copy">
            <p className="mh-kicker">Speak to an expert</p>
            <h1>See mehmaaan <em>on your own property.</em></h1>
            <p className="dm-lead">One relaxed call with our team. We set up your check-in, your guest portal and your extras with you, so you see exactly what your guests will see.</p>
          </div>
        </section>

        <section className="dm-impact">
          <div className="dm-wrap">
            <p className="mh-kicker">What hosts get on average</p>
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
