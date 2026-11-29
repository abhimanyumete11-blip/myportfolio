/* Main site behaviour: links, navigation, animations, certificates, form. */
(function () {
  "use strict";
  var cfg = window.SITE_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Toast helper ---------- */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 4500);
  }

  /* ---------- Apply editable links from config.js ---------- */
  function isPlaceholder(v) { return !v || /your-|your\.email|example\.com/i.test(v); }
  $$("[data-link]").forEach(function (a) {
    var key = a.getAttribute("data-link"), value = cfg[key];
    if (!value) { if (a.hasAttribute("data-optional")) a.hidden = true; return; }
    a.href = key === "email" ? "mailto:" + value : value;
    if (key === "email" && a.hasAttribute("data-email-text")) a.textContent = value;
    // While a link is still a placeholder, explain it instead of opening a fake page
    if (isPlaceholder(value)) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var name = a.getAttribute("data-placeholder-name") || key;
        toast("Placeholder link (" + name + "). Add the real URL in public/js/config.js");
      });
    }
  });
  // Resume: show buttons only when a resume file is set in config.js
  if (cfg.resume) {
    $$("[data-resume]").forEach(function (a) { a.href = cfg.resume; });
  } else {
    $$("[data-resume]").forEach(function (a) { var li = a.closest("li"); (li || a).hidden = true; });
    $$("[data-resume-section]").forEach(function (s) { s.hidden = true; });
  }

  // Hide an empty button row, and show the project screenshot only when one is set
  $$(".btn-row").forEach(function (row) {
    var kids = $$("a", row);
    if (kids.length && kids.every(function (k) { return k.hidden; })) row.hidden = true;
  });
  $$("[data-project-image]").forEach(function (img) {
    var card = img.closest(".project-card");
    if (cfg.projectImage) { img.src = cfg.projectImage; }
    else { img.closest(".project-media").hidden = true; if (card) card.classList.add("no-media"); }
  });

  /* ---------- Footer year ---------- */
  var yr = $("#year"); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Mobile menu ---------- */
  var burger = $("#hamburger"), menu = $("#nav-links");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    burger.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }
  burger.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
  $$(".nav-link").forEach(function (l) { l.addEventListener("click", function () { setMenu(false); }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", function () { if (window.innerWidth > 860) setMenu(false); });

  /* ---------- Navbar style, back-to-top, active page link ---------- */
  var navbar = $("#navbar"), toTop = $("#to-top");
  var page = location.pathname.split("/").pop() || "index.html";
  if (page.indexOf(".") === -1) page += ".html";
  $$(".nav-link").forEach(function (l) {
    if (!l.classList.contains("nav-cta") && l.getAttribute("href") === page) l.classList.add("active");
    if (l.classList.contains("nav-cta") && l.getAttribute("href") === page) l.classList.add("active");
  });
  function onScroll() {
    var y = window.scrollY;
    navbar.classList.toggle("scrolled", y > 30);
    toTop.classList.toggle("show", y > 500);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

  /* ---------- Scroll reveal animations ---------- */
  var revealEls = $$(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 70 + "ms";
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------- Certificates (from config.js) ---------- */
  var grid = $("#cert-grid");
  if (grid) renderCerts();
  function renderCerts() {
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  var certs = Array.isArray(cfg.certifications) ? cfg.certifications : [];
  if (!certs.length) {
    var empty = el("div", "cert-empty reveal visible");
    empty.appendChild(el("h3", "", "Certificates and achievements coming soon"));
    var p = el("p", "", "This section is ready for new entries. Add them to the ");
    p.appendChild(el("code", "", "certifications"));
    p.appendChild(document.createTextNode(" list in public/js/config.js."));
    empty.appendChild(p);
    grid.appendChild(empty);
  } else {
    certs.forEach(function (c) {
      var card = el("article", "cert-card reveal visible");
      card.appendChild(el("h3", "", c.title || "Untitled"));
      if (c.issuer || c.date) card.appendChild(el("p", "", [c.issuer, c.date].filter(Boolean).join(" - ")));
      if (c.description) card.appendChild(el("p", "", c.description));
      if (c.link) {
        var a = el("a", "", "View certificate");
        a.href = c.link; a.target = "_blank"; a.rel = "noopener noreferrer";
        card.appendChild(a);
      }
      grid.appendChild(card);
    });
  }

  }

  /* ---------- Contact form ---------- */
  var form = $("#contact-form");
  if (!form) return;
  var statusEl = $("#form-status"), submitBtn = $("#submit-btn");
  var rules = {
    name: function (v) { return v.trim().length >= 2 ? "" : "Please enter your name (at least 2 characters)."; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Please enter a valid email address."; },
    subject: function (v) { return v.trim().length >= 3 ? "" : "Please enter a subject (at least 3 characters)."; },
    message: function (v) { return v.trim().length >= 10 ? "" : "Message must be at least 10 characters."; }
  };
  function showError(name, msg) {
    var field = form.elements[name].closest(".field");
    field.classList.toggle("invalid", !!msg);
    $('[data-error-for="' + name + '"]', form).textContent = msg;
  }
  function validate(name) { var m = rules[name](form.elements[name].value); showError(name, m); return !m; }
  Object.keys(rules).forEach(function (n) {
    form.elements[n].addEventListener("blur", function () { validate(n); });
    form.elements[n].addEventListener("input", function () { if (form.elements[n].closest(".field").classList.contains("invalid")) validate(n); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    statusEl.className = "form-status"; statusEl.textContent = "";
    var ok = Object.keys(rules).map(validate).every(Boolean);
    if (!ok) { statusEl.className = "form-status err"; statusEl.textContent = "Please fix the highlighted fields."; return; }

    var payload = {};
    ["name", "email", "subject", "message", "website"].forEach(function (k) { payload[k] = form.elements[k].value; });
    submitBtn.disabled = true; submitBtn.textContent = "Sending...";

    fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, body: j }; }); })
      .then(function (res) {
        if (res.body.ok) {
          statusEl.className = "form-status ok";
          statusEl.textContent = "Thank you! Your message was sent. I'll reply soon.";
          form.reset();
        } else if (res.body.errors) {
          Object.keys(res.body.errors).forEach(function (k) { showError(k, res.body.errors[k]); });
          statusEl.className = "form-status err"; statusEl.textContent = "Please fix the highlighted fields.";
        } else {
          statusEl.className = "form-status err"; statusEl.textContent = res.body.error || "Something went wrong. Please try again.";
        }
      })
      .catch(function () {
        // Server not reachable (e.g. page opened as a plain file): fall back to the email app
        statusEl.className = "form-status err";
        statusEl.textContent = "Could not reach the server. Opening your email app instead.";
        var body = "Name: " + payload.name + "\nEmail: " + payload.email + "\n\n" + payload.message;
        window.location.href = "mailto:" + (cfg.email || "") + "?subject=" + encodeURIComponent(payload.subject) + "&body=" + encodeURIComponent(body);
      })
      .then(function () { submitBtn.disabled = false; submitBtn.textContent = "Send Message"; });
  });
})();

/* ---------- Visual extras: progress bar, typing line, counters, card spotlight ---------- */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var bar = document.getElementById("progress");
  if (bar) window.addEventListener("scroll", function () {
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
  }, { passive: true });

  var typed = document.getElementById("typed");
  if (typed && !reduce) {
    var words = typed.getAttribute("data-words").split("|"), w = 0, i = 0, del = false;
    (function tick() {
      var word = words[w];
      i += del ? -1 : 1;
      typed.textContent = word.slice(0, i);
      var wait = del ? 35 : 70;
      if (!del && i === word.length) { del = true; wait = 1600; }
      else if (del && i === 0) { del = false; w = (w + 1) % words.length; wait = 350; }
      setTimeout(tick, wait);
    })();
  }

  var counters = document.querySelectorAll("[data-count]");
  if (counters.length && "IntersectionObserver" in window && !reduce) {
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        var el = e.target, end = +el.getAttribute("data-count"), suf = el.getAttribute("data-suffix") || "", t0 = null;
        (function step(t) {
          t0 = t0 || t;
          var p = Math.min((t - t0) / 1200, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + (p === 1 ? suf : "");
          if (p < 1) requestAnimationFrame(step);
        })(performance.now());
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { co.observe(c); });
  }

  var tt = document.getElementById("theme-toggle");
  if (tt) tt.addEventListener("click", function () {
    var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
  });
})();
