/* ============================================================
   app.js — i18n rendering (zh / en / es) + anthropic.com motion
   All content comes verbatim from data.js; zero content added or removed.
   ============================================================ */

(function () {
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reducedMotion) {
    root.classList.add("js-motion");
  }

  /* ---------- Language State ---------- */
  const stored = localStorage.getItem("lang");
  const navLang = (navigator.language || "en").toLowerCase();
  const browserLang = navLang.startsWith("zh") ? "zh" : navLang.startsWith("es") ? "es" : "en";
  const urlLang = new URLSearchParams(location.search).get("lang");
  let LANG = ["zh", "en", "es"].includes(urlLang) ? urlLang
    : ["zh", "en", "es"].includes(stored) ? stored : browserLang;

  const pick = (obj) => {
    if (obj == null) return "";
    if (typeof obj === "object") return obj[LANG] ?? obj.en ?? obj.zh ?? "";
    return obj;
  };

  /* ---------- Scroll Reveal Observer ---------- */
  let revealObserver = null;

  function setupReveals(immediateAll = false) {
    if (revealObserver) {
      revealObserver.disconnect();
      revealObserver = null;
    }

    const targets = document.querySelectorAll("[data-reveal]");

    if (reducedMotion || immediateAll || !("IntersectionObserver" in window)) {
      targets.forEach((el) => {
        el.classList.add("is-visible");
        el.style.removeProperty("--reveal-delay");
      });
      return;
    }

    const staggerSelectors = [
      ".hero [data-reveal]",
      "#news-list li",
      "#pub-list .pub",
      "#project-list .proj",
      "#award-list li",
      "#teaching-list li",
    ];

    targets.forEach((el) => {
      el.classList.remove("is-visible");
      el.style.setProperty("--reveal-delay", "0ms");
    });

    staggerSelectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el, idx) => {
        el.style.setProperty("--reveal-delay", `${Math.min(idx * 65, 280)}ms`);
      });
    });

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -40px 0px", threshold: 0.05 }
    );

    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94) {
        requestAnimationFrame(() => el.classList.add("is-visible"));
      } else {
        revealObserver.observe(el);
      }
    });
  }

  /* ---------- Nav ScrollSpy ---------- */
  let activeNavHref = null;
  let scrollTicking = false;

  function updateScrollSpy() {
    scrollTicking = false;
    const navLinks = Array.from(document.querySelectorAll(".nav a")).filter(
      (a) => a.style.display !== "none"
    );
    if (!navLinks.length) return;

    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight;
    const winHeight = window.innerHeight;

    let currentLink = navLinks[0];

    if (scrollY > 40 && scrollY + winHeight >= docHeight - 40) {
      currentLink = navLinks[navLinks.length - 1];
    } else {
      const offset = 180;
      for (const link of navLinks) {
        const id = link.getAttribute("href").slice(1);
        const sec = document.getElementById(id);
        if (!sec || sec.style.display === "none") continue;
        if (sec.offsetTop - offset <= scrollY) {
          currentLink = link;
        }
      }
    }

    const nextHref = currentLink.getAttribute("href");
    if (nextHref !== activeNavHref) {
      activeNavHref = nextHref;
      navLinks.forEach((a) => a.classList.toggle("is-active", a === currentLink));
    }
  }

  function handleScroll() {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(updateScrollSpy);
    }
  }

  /* ---------- Core Render (strictly verbatim from data.js) ---------- */
  function render({ immediateReveal = false } = {}) {
    const primaryName = LANG === "zh" && SITE.nameZh ? SITE.nameZh : SITE.name;
    const altName = LANG === "zh" && SITE.nameZh ? SITE.name : SITE.nameZh;

    root.lang = LANG;
    document.title = `${primaryName} — ${pick(UI.section.about)}`;

    $("brand-name").textContent = primaryName;
    const footerWordmark = $("footer-wordmark");
    if (footerWordmark) footerWordmark.textContent = primaryName;

    $("name").innerHTML =
      primaryName + (altName ? `<span class="name-alt">${altName}</span>` : "");

    /* Portrait & ORCID caption */
    const img = $("photo");
    img.src = SITE.photo || "";
    img.onerror = () => {
      const fig = img.closest(".film-still");
      if (fig) fig.style.display = "none";
    };
    const orcid = (SITE.links || []).find((l) => (l.url || "").includes("orcid.org"));
    $("photo-caption").innerHTML = orcid
      ? `<a href="${orcid.url}" target="_blank" rel="noopener noreferrer">ORCID <span class="cap-id">${orcid.url.split("/").pop()}</span></a>`
      : "";

    $("role").textContent = pick(SITE.role);
    $("affiliation").textContent = pick(SITE.affiliation);

    const emails = SITE.emails && SITE.emails.length ? SITE.emails : [SITE.email];
    $("emails").innerHTML = emails
      .map((e) => `<a href="mailto:${e}">${e}</a>`)
      .join("");

    $("links").innerHTML = SITE.links
      .map(
        (l) =>
          `<a href="${l.url}" target="_blank" rel="noopener noreferrer">${pick(l.label)}</a>`
      )
      .join("");

    $("interests").innerHTML =
      `<h3>${pick(UI.interestsHeading)}</h3>` +
      `<div class="interest-items">${SITE.interests
        .map((i) => `<span class="tag">${pick(i)}</span>`)
        .join("")}</div>`;

    /* Nav + section titles */
    Object.keys(UI.nav).forEach((key) => {
      const navLink = document.querySelector(`.nav a[href="#${key}"]`);
      if (navLink) {
        navLink.style.display = "";
        navLink.textContent = pick(UI.nav[key]);
      }
      const titleEl = $(`title-${key}`);
      if (titleEl) titleEl.textContent = pick(UI.section[key]);
      const secEl = document.getElementById(key);
      if (secEl) secEl.style.display = "";
    });

    /* Bio */
    $("bio").innerHTML = BIO.map((p) => `<p>${pick(p)}</p>`).join("");

    /* News */
    $("news-list").innerHTML = NEWS.map(
      (n) =>
        `<li data-reveal><span class="news-date">${n.date}</span><span class="news-text">${pick(n.text)}</span></li>`
    ).join("");

    /* Publications */
    const byYear = {};
    [...PUBLICATIONS]
      .sort((a, b) => b.year - a.year)
      .forEach((p) => {
        (byYear[p.year] = byYear[p.year] || []).push(p);
      });

    $("pub-note").textContent = PUBLICATIONS.length
      ? pick(UI.pubNote).replace("{n}", PUBLICATIONS.length)
      : "";

    $("pub-list").innerHTML = Object.keys(byYear)
      .sort((a, b) => b - a)
      .map(
        (year) => `
      <div class="pub-year-group">
        ${byYear[year]
          .map((p) => {
            const statusText = pick(p.status);
            return `
          <article class="pub" data-reveal>
            <div class="pub-meta-top">
              <span class="pub-year">${year}</span>
              ${statusText ? `<span class="pub-status">${statusText}</span>` : ""}
              ${p.venue ? `<span class="pub-venue">${p.venue}</span>` : ""}
            </div>
            <div class="pub-title">${p.title}</div>
            <div class="pub-authors">${p.authors
              .map((a) => (a === SITE.name ? `<span class="me">${a}</span>` : a))
              .join(", ")}</div>
            ${
              p.links && p.links.length
                ? `<div class="pub-links">${p.links
                    .map(
                      (l) =>
                        `<a href="${l.url}" target="_blank" rel="noopener noreferrer">${pick(l.label)}</a>`
                    )
                    .join("")}</div>`
                : ""
            }
          </article>`;
          })
          .join("")}
      </div>`
      )
      .join("");

    /* Projects */
    $("project-list").innerHTML = PROJECTS.map(
      (p) => `
      <article class="proj" data-reveal>
        <h3><a href="${(p.links[0] || {}).url || "#"}" target="_blank" rel="noopener noreferrer">${p.name}</a></h3>
        <p>${pick(p.desc)}</p>
        <div class="proj-links">${p.links
          .map(
            (l) =>
              `<a href="${l.url}" target="_blank" rel="noopener noreferrer">${pick(l.label)}</a>`
          )
          .join("")}</div>
      </article>`
    ).join("");

    /* Awards & Teaching */
    $("award-list").innerHTML = AWARDS.map(
      (a) => `<li data-reveal><span class="when">${a.when}</span><span>${pick(a.text)}</span></li>`
    ).join("");

    $("teaching-list").innerHTML = TEACHING.map(
      (t) => `<li data-reveal><span class="when">${t.when}</span><span>${pick(t.text)}</span></li>`
    ).join("");

    /* Contact */
    const label = pick(CONTACT.emailLabel);
    $("contact-block").innerHTML =
      CONTACT.lines.map((l) => (pick(l) ? `<p>${pick(l)}</p>` : "")).join("") +
      emails
        .map(
          (e, i) =>
            `<p>${i === 0 ? `<span class="contact-label">${label}:</span>` : ""}<a href="mailto:${e}">${e}</a></p>`
        )
        .join("") +
      (CONTACT.site
        ? `<p><a href="${CONTACT.site}" target="_blank" rel="noopener noreferrer">${CONTACT.site.replace(/^https?:\/\//, "")}</a></p>`
        : "");

    /* Footer */
    $("footer").textContent = pick(FOOTER);

    /* Hide empty sections */
    const hideIfEmpty = (listId, sectionId) => {
      const el = $(listId);
      if (el && !el.children.length) {
        const sec = document.getElementById(sectionId);
        if (sec) sec.style.display = "none";
        const navLink = document.querySelector(`.nav a[href="#${sectionId}"]`);
        if (navLink) navLink.style.display = "none";
      }
    };
    hideIfEmpty("news-list", "news");
    hideIfEmpty("pub-list", "publications");
    hideIfEmpty("project-list", "projects");
    hideIfEmpty("award-list", "awards");
    hideIfEmpty("teaching-list", "teaching");

    /* Sync language controls */
    document.querySelectorAll("#lang-switch button").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.lang === LANG);
    });
    const langSelect = $("lang-select");
    if (langSelect) {
      langSelect.value = LANG;
      langSelect.setAttribute("aria-label", pick(UI.langLabel));
    }

    setupReveals(immediateReveal);
    activeNavHref = null;
    updateScrollSpy();
  }

  /* ---------- Language Switcher (View Transitions cross-dissolve) ---------- */
  function switchLanguage(nextLang) {
    if (!["zh", "en", "es"].includes(nextLang) || nextLang === LANG) return;
    LANG = nextLang;
    localStorage.setItem("lang", LANG);

    if (!reducedMotion && typeof document.startViewTransition === "function") {
      document.startViewTransition(() => render({ immediateReveal: true }));
    } else {
      render({ immediateReveal: true });
    }
  }

  const switcher = $("lang-switch");
  LANGS.forEach((l) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.lang = l.code;
    btn.textContent = l.label;
    switcher.appendChild(btn);
  });

  switcher.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    switchLanguage(btn.dataset.lang);
  });

  const langSelect = $("lang-select");
  langSelect.innerHTML = LANGS.map(
    (l) => `<option value="${l.code}">${l.label}</option>`
  ).join("");
  langSelect.value = LANG;
  langSelect.addEventListener("change", () => switchLanguage(langSelect.value));

  /* ---------- Theme Toggle (View Transitions cross-dissolve) ---------- */
  const urlTheme = new URLSearchParams(location.search).get("theme");
  const savedTheme = ["dark", "light"].includes(urlTheme)
    ? urlTheme
    : localStorage.getItem("theme");
  if (
    savedTheme === "dark" ||
    (!savedTheme && matchMedia("(prefers-color-scheme: dark)").matches)
  ) {
    root.setAttribute("data-theme", "dark");
  }

  $("theme-toggle").addEventListener("click", () => {
    const applyTheme = () => {
      const dark = root.getAttribute("data-theme") === "dark";
      if (dark) root.removeAttribute("data-theme");
      else root.setAttribute("data-theme", "dark");
      localStorage.setItem("theme", dark ? "light" : "dark");
    };
    if (!reducedMotion && typeof document.startViewTransition === "function") {
      document.startViewTransition(applyTheme);
    } else {
      applyTheme();
    }
  });

  window.addEventListener("scroll", handleScroll, { passive: true });
  render({ immediateReveal: false });
})();
