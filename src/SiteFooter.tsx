import { Link } from "react-router-dom";
import { GUIDE_GROUPS } from "./guides";
import { openCookieSettings } from "./consent";

const SITE = "https://mehmaaan.in";

/** Shared footer for the public pages: brand, host links, every guide grouped by topic, contact. */
export function SiteFooter() {
  return (
    <footer className="mh-footer">
      <div className="mh-footer-grid">
        <div>
          <span className="mh-brand" style={{ fontSize: 11, letterSpacing: "-0.66px", color: "#6b7067" }}>
            <span className="mh-mark" style={{ color: "#6b7067" }}>म</span>
          </span>
          <div className="brand">mehmaaan</div>
          <p className="blurb">Mehmaaan (मेहमान, also spelt Mehmaan or Mehman) means guest. Mehmaan Nawazi, reimagined: thoughtful technology for a more personal guest experience, from check-in to the next stay.</p>
        </div>
        <div>
          <h3>For hosts</h3>
          <a href={`${SITE}/about`}>About Mehmaaan</a>
          <Link to="/faq">FAQ</Link>
          <Link to="/your-data">Your data</Link>
          <Link to="/demo">Book a demo</Link>
          <button type="button" onClick={openCookieSettings}>Cookie settings</button>
        </div>
        <nav className="mh-footer-guides" aria-label="Guides">
          <h3><a href={`${SITE}/blog`}>Guides</a></h3>
          <div className="mh-guide-groups">
            {GUIDE_GROUPS.map((group) => (
              <div key={group.title}>
                <h4>{group.title}</h4>
                {group.guides.map((g) => <a key={g.slug} href={`${SITE}/blog/${g.slug}`}>{g.label}</a>)}
              </div>
            ))}
          </div>
        </nav>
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
  );
}
