import { useState } from "react";
import { Link } from "react-router-dom";
import "../landing.css";
import "../landing-v2.css";
import { FAQ } from "../faq";
import { EarlyAccessModal } from "./EarlyAccessModal";
import { SiteFooter } from "../SiteFooter";

export function FaqPage() {
  const [write, setWrite] = useState(false);
  return (
    <div className="mh">
      <div className="mh-bar">Mehmaaan Nawazi, reimagined</div>
      <header className="mh-header">
        <nav className="mh-nav">
          <Link to="/" className="mh-brand"><span className="mh-mark">म</span><span>mehmaaan</span></Link>
          <Link className="mh-btn mh-btn-head" to="/demo">Book a demo ↗</Link>
        </nav>
      </header>

      <main className="mh-faq mv-faq-page" aria-labelledby="faq-title">
        <p className="mh-kicker">Questions hosts ask</p>
        <h1 id="faq-title">Good to know</h1>
        <div className="mh-faq-list">
          {FAQ.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
        <div className="mv-faq-more">
          <span>Didn’t find your answer?</span>
          <button className="mh-btn ghost" type="button" onClick={() => setWrite(true)}>Write to the founders</button>
          <Link className="mh-btn" to="/">Back to mehmaaan</Link>
        </div>
      </main>
      <SiteFooter />
      {write ? <EarlyAccessModal variant="founders" onClose={() => setWrite(false)} /> : null}
    </div>
  );
}
