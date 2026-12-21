/* Mehmaaan cookie consent + Google Analytics 4 (Consent Mode v2).
 *
 * - The page head sets every consent type to "denied" before this file runs (see CONSENT_HEAD in
 *   scripts/build-seo.mjs and index.html), so nothing is stored until the visitor agrees.
 * - GA loads in "advanced" consent mode on mehmaaan.in only: before consent Google receives
 *   cookieless pings; after "Accept" it sets analytics cookies. Ads signals stay denied: the site runs no ads.
 * - The choice is kept in localStorage for 12 months, then the visitor is asked again.
 * - The host app, sign-in and guest check-in links never load analytics or show the banner.
 */
(function () {
  var GA_ID = "G-3HTBLY4D4J";
  var KEY = "mh-consent";
  var VERSION = 1;
  var MAX_AGE = 365 * 24 * 60 * 60 * 1000;
  var PRIVATE = /^\/(mehmaaan\/)?(app|checkin|sign-in)(\/|$)/;

  var w = window;
  var d = document;
  if (PRIVATE.test(location.pathname)) return;

  w.dataLayer = w.dataLayer || [];
  w.gtag =
    w.gtag ||
    function () {
      w.dataLayer.push(arguments);
    };
  var gtag = w.gtag;

  // Only the live domain sends data; previews and local builds show the banner but measure nothing.
  var live = /(^|\.)mehmaaan\.in$/.test(location.hostname);

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || "null");
      if (c && c.v === VERSION && Date.now() - c.t < MAX_AGE) return c;
    } catch (e) {}
    return null;
  }

  function apply(analytics) {
    gtag("consent", "update", { analytics_storage: analytics ? "granted" : "denied" });
  }

  function save(analytics, method) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: VERSION, t: Date.now(), analytics: !!analytics }));
    } catch (e) {}
    apply(analytics);
    gtag("event", "consent_choice", { consent_analytics: analytics ? "granted" : "denied", consent_method: method });
    if (!analytics) clearGaCookies();
    close();
  }

  function clearGaCookies() {
    var host = location.hostname.replace(/^www\./, "");
    d.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (/^_ga/.test(name)) {
        ["", "; domain=" + host, "; domain=." + host].forEach(function (dom) {
          d.cookie = name + "=; Max-Age=0; path=/" + dom;
        });
      }
    });
  }

  if (live) {
    var s = d.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    d.head.appendChild(s);
    gtag("js", new Date());
    gtag("config", GA_ID);
  }

  var saved = read();
  if (saved) apply(saved.analytics);

  // ---------- Banner ----------
  var css =
    ".mhc{position:fixed;z-index:2147483000;left:16px;bottom:16px;width:min(400px,calc(100% - 32px));background:#fffdf8;color:#233f35;border:1px solid #e2dccf;border-radius:18px;box-shadow:0 18px 50px rgba(35,63,53,.18);padding:18px 18px 16px;font:14px/1.5 'DM Sans',system-ui,sans-serif;transform:translateY(16px);opacity:0;transition:transform .35s ease,opacity .35s ease}" +
    ".mhc.on{transform:none;opacity:1}" +
    ".mhc h2{margin:0 0 6px;font:600 16px/1.3 'DM Sans',system-ui,sans-serif;color:#233f35}" +
    ".mhc p{margin:0 0 14px;color:#5b6159;font-size:13px}" +
    ".mhc a{color:#233f35;text-decoration:underline;text-underline-offset:2px}" +
    ".mhc .row{display:flex;gap:8px}" +
    ".mhc button{flex:1;min-height:42px;border-radius:999px;font:600 14px 'DM Sans',system-ui,sans-serif;cursor:pointer;border:1px solid #233f35;padding:0 14px}" +
    ".mhc .yes{background:#233f35;color:#fff}" +
    ".mhc .no{background:#fff;color:#233f35}" +
    ".mhc .more{flex:none;display:block;margin:10px auto 0;min-height:0;border:0;background:none;color:#6b7067;font-weight:500;font-size:12.5px;text-decoration:underline;text-underline-offset:2px;padding:4px}" +
    ".mhc .opts{margin:0 0 14px;border-top:1px solid #eee7da}" +
    ".mhc label{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid #eee7da;cursor:pointer}" +
    ".mhc label b{display:block;font-size:13.5px;color:#233f35}" +
    ".mhc label span{font-size:12.5px;color:#6b7067}" +
    ".mhc input{margin-top:3px;width:18px;height:18px;accent-color:#233f35;flex:none}" +
    ".mhc button:focus-visible,.mhc input:focus-visible{outline:2px solid #c58b2a;outline-offset:2px}" +
    "@media (max-width:560px){.mhc{left:10px;right:10px;bottom:10px;width:auto;padding:16px 16px 12px}.mhc p{font-size:12.5px;margin-bottom:12px}}" +
    "@media (prefers-reduced-motion:reduce){.mhc{transition:none}}";

  var box = null;

  function close() {
    if (!box) return;
    var b = box;
    box = null;
    b.classList.remove("on");
    setTimeout(function () {
      b.remove();
    }, 300);
  }

  function open(detailed) {
    if (box) box.remove();
    if (!d.getElementById("mhc-css")) {
      var st = d.createElement("style");
      st.id = "mhc-css";
      st.textContent = css;
      d.head.appendChild(st);
    }
    var current = read();
    box = d.createElement("section");
    box.className = "mhc";
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "Cookie choices");
    var policy = '<a href="https://mehmaaan.in/your-data#cookies">How we use cookies</a>';
    box.innerHTML = detailed
      ? '<h2>Your cookie choices</h2><div class="opts">' +
        '<label><input type="checkbox" checked disabled><span><b>Necessary</b>Keeps the site working and remembers this choice. Always on.</span></label>' +
        '<label><input type="checkbox" id="mhc-an"' + (current && !current.analytics ? "" : " checked") + '><span><b>Analytics</b>Google Analytics shows us which pages and guides help hosts, so we can improve them. No ads, never sold.</span></label>' +
        '</div><div class="row"><button class="no" data-a="save">Save choices</button><button class="yes" data-a="yes">Accept all</button></div>' +
        '<p style="margin:12px 0 0">' + policy + "</p>"
      : "<h2>Help us build a better Mehmaaan</h2>" +
        "<p>We use analytics cookies to learn which pages and guides hosts find useful. No ads, and we never sell your data. " + policy + ".</p>" +
        '<div class="row"><button class="no" data-a="no">Only necessary</button><button class="yes" data-a="yes">Accept</button></div>' +
        '<button class="more" data-a="more">Choose what to allow</button>';
    box.addEventListener("click", function (e) {
      var a = e.target && e.target.getAttribute && e.target.getAttribute("data-a");
      if (a === "yes") save(true, detailed ? "accept_all_settings" : "accept_banner");
      else if (a === "no") save(false, "reject_banner");
      else if (a === "more") open(true);
      else if (a === "save") {
        var an = d.getElementById("mhc-an");
        save(!!(an && an.checked), "save_settings");
      }
    });
    d.body.appendChild(box);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (box) box.classList.add("on");
      });
    });
    if (detailed) {
      var first = box.querySelector("#mhc-an");
      if (first) first.focus();
    }
  }

  w.mhCookieSettings = function () {
    open(true);
  };

  if (!saved) {
    // Let the page settle first: the banner never covers the first paint and is never a blocking modal.
    var shown = false;
    var show = function () {
      if (shown) return;
      shown = true;
      open(false);
    };
    var start = function () {
      setTimeout(show, 1500);
    };
    if (d.readyState === "complete") start();
    else w.addEventListener("load", start);
  }
})();
