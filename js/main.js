/* =========================================================
   ENERGY SUPPORT — SHARED SITE BEHAVIOR 
   ========================================================= */
(function () {
  const header = document.getElementById("siteHeader");
  const isHome = document.body.dataset.page === "home";

  /* ---- Scroll progress bar ---- */
  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.id = "scrollProgress";
  document.body.appendChild(progress);

  function updateOnScroll() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    progress.style.width = pct + "%";
    if (header) {
      header.classList.toggle("top", scrollTop < 40);
    }
  }
  updateOnScroll();
  window.addEventListener("scroll", updateOnScroll, { passive: true });

  /* ---- Mobile nav ---- */
  const burger = document.getElementById("burger");
  const navlinks = document.getElementById("navlinks");
  if (burger && navlinks) {
    const backdrop = document.createElement("div");
    backdrop.className = "nav-backdrop";
    document.body.appendChild(backdrop);
    const closeAllSubmenus = function () {
      navlinks.querySelectorAll(".nav-has-menu").forEach(function (wrap) { wrap.classList.remove("open"); });
    };
    const setMenu = function (open) {
      navlinks.classList.toggle("mobile-open", open);
      backdrop.classList.toggle("show", open);
      document.body.classList.toggle("menu-open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (!open) closeAllSubmenus();
    };
    burger.addEventListener("click", function () { setMenu(!navlinks.classList.contains("mobile-open")); });
    backdrop.addEventListener("click", function () { setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navlinks.classList.contains("mobile-open")) { setMenu(false); burger.focus(); }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1024 && navlinks.classList.contains("mobile-open")) setMenu(false);
    });
    navlinks.querySelectorAll(".nav-has-menu").forEach(function (wrap) {
      const icon = wrap.querySelector(".nav-item svg");
      if (!icon) return;
      icon.addEventListener("click", function (e) {
        if (window.innerWidth > 1024) return;
        e.preventDefault(); e.stopPropagation();
        const isOpen = wrap.classList.contains("open");
        closeAllSubmenus();
        if (!isOpen) wrap.classList.add("open");
      });
    });
    navlinks.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { if (window.innerWidth <= 1024) setMenu(false); });
    });
  }

  /* ---- Active nav link ---- */
  const current = document.body.dataset.page;
  if (current) {
    document.querySelectorAll(".navlinks a[data-nav]").forEach(function (a) {
      if (a.dataset.nav === current) a.classList.add("active");
    });
  }

  /* ---- Lazy photo backgrounds (below the fold) ---- */
  (function () {
    const bgEls = document.querySelectorAll(".about-photo-bg, .ap-ghost, .cta-banner, .industry-detail");
    if (!bgEls.length) return;
    if (!("IntersectionObserver" in window)) { bgEls.forEach(function (el) { el.classList.add("bg-in"); }); return; }
    document.documentElement.classList.add("js-bg");
    const bio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("bg-in"); bio.unobserve(en.target); } });
    }, { rootMargin: "900px 0px" });
    bgEls.forEach(function (el) { bio.observe(el); });
  })();

  /* ---- Scroll reveal (supports .reveal and .reveal-stagger) ---- */
  const revealEls = document.querySelectorAll(".reveal, .reveal-stagger");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
        });
      },
      { threshold: 0.1 }
    );
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---- Animated count-up numbers (elements with [data-count]) ---- */
  const counters = document.querySelectorAll("[data-count]");
  if (counters.length && "IntersectionObserver" in window) {
    const cio = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = parseFloat(el.dataset.count);
          const decimals = el.dataset.decimals ? parseInt(el.dataset.decimals, 10) : 0;
          const suffix = el.dataset.suffix || "";
          const prefix = el.dataset.prefix || "";
          const duration = 2200;
          const start = performance.now();
          function tick(now) {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            const val = target * eased;
            el.textContent = prefix + val.toFixed(decimals) + suffix;
            if (p < 1) requestAnimationFrame(tick);
            else el.textContent = prefix + target.toFixed(decimals) + suffix;
          }
          requestAnimationFrame(tick);
          cio.unobserve(el);
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* ---- Hero mouse-glow parallax (desktop only) ---- */
  const hero = document.querySelector(".hero");
  if (hero && window.matchMedia("(hover:hover)").matches) {
    hero.addEventListener("mousemove", function (e) {
      const rect = hero.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * 100;
      const my = ((e.clientY - rect.top) / rect.height) * 100;
      hero.style.setProperty("--mx", mx + "%");
      hero.style.setProperty("--my", my + "%");
    });
  }

  /* ---- Back to top button (added to every page automatically) ---- */
  if (document.body.dataset.page !== "admin") {
    const backToTop = document.createElement("button");
    backToTop.id = "backToTop";
    backToTop.setAttribute("aria-label", "Back to top");
    backToTop.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(backToTop);

    function toggleBackToTop() {
      backToTop.classList.toggle("show", window.scrollY > 500);
    }
    toggleBackToTop();
    window.addEventListener("scroll", toggleBackToTop, { passive: true });
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---- Real visit log for the admin Analytics page (server-side) ---- */
  if (current) {
    // A persistent per-browser ID (not tied to identity) so the
    // Analytics dashboard can count unique devices, not just raw page
    // views — one visitor reading 5 pages should count as 1 visitor,
    // not 5.
    function getVisitorId() {
      try {
        let id = localStorage.getItem("esVisitorId");
        if (!id) {
          id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() :
            "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
              const r = Math.random() * 16 | 0;
              return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
            });
          localStorage.setItem("esVisitorId", id);
        }
        return id;
      } catch (e) {
        return ""; // localStorage unavailable (private browsing etc.) — log the view without one
      }
    }
    fetch("api/log-visit.php", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "page=" + encodeURIComponent(current) + "&visitor_id=" + encodeURIComponent(getVisitorId()),
    }).catch(function () { /* offline or admin panel not deployed yet — ignore silently */ });
  }

  /* ---- Services accordion (services page) ---- */
  const svcItems = document.querySelectorAll(".svc-item");
  if (svcItems.length) {
    const setSvcOpen = function (item, open) {
      const btn = item.querySelector(".svc-head");
      const panel = item.querySelector(".svc-panel");
      item.classList.toggle("open", open);
      if (open) item.querySelectorAll("img[data-src]").forEach(function (im) { if (im.dataset.srcset) im.srcset = im.dataset.srcset; im.src = im.dataset.src; im.removeAttribute("data-src"); im.removeAttribute("data-srcset"); });
      if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (panel) panel.setAttribute("aria-hidden", open ? "false" : "true");
    };
    svcItems.forEach(function (item) {
      const btn = item.querySelector(".svc-head");
      if (btn) btn.addEventListener("click", function () {
        const willOpen = !item.classList.contains("open");
        setSvcOpen(item, willOpen);
        if (willOpen && window.innerWidth <= 820) {
          window.setTimeout(function () {
            const top = item.getBoundingClientRect().top;
            if (top < 72 || top > window.innerHeight * 0.55) item.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 160);
        }
      });
    });
    const openSvcFromHash = function () {
      const id = decodeURIComponent((window.location.hash || "").slice(1));
      if (!id) return;
      const item = document.getElementById(id);
      if (!item || !item.classList.contains("svc-item")) return;
      setSvcOpen(item, true);
      window.setTimeout(function () { item.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
    };
    openSvcFromHash();
    window.addEventListener("hashchange", openSvcFromHash);
    // Menu links that point at a service while we're already on this page
    document.querySelectorAll('a[href*="services#s"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        const hash = a.getAttribute("href").split("#")[1];
        if (!hash || !document.getElementById(hash)) return;
        e.preventDefault();
        if (window.location.hash !== "#" + hash) { history.pushState(null, "", "#" + hash); }
        openSvcFromHash();
      });
    });
  }

  /* ---- Delivery showcase (home: interactive services stage stepper) ---- */
  const dsStages = document.querySelectorAll(".ds-stage");
  const dsFill = document.getElementById("dsFill");
  const dsText = document.getElementById("dsText");
  const dsLearn = document.getElementById("dsLearn");
  const dsContent = document.getElementById("dsContent");
  if (dsStages.length && dsFill && dsText && dsLearn && dsContent) {
    const total = dsStages.length - 1;
    const panel = dsContent.parentElement;
    const track = dsStages[0].closest(".ds-track");
    const updateFade = function () {
      if (!track) return;
      const scrollable = track.scrollWidth > track.clientWidth + 2;
      track.classList.toggle("fade-l", scrollable && track.scrollLeft > 6);
      track.classList.toggle("fade-r", scrollable && track.scrollLeft < track.scrollWidth - track.clientWidth - 6);
    };
    if (track) {
      track.addEventListener("scroll", updateFade, { passive: true });
      window.addEventListener("resize", updateFade);
      updateFade();
    }
    dsStages.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const i = parseInt(btn.dataset.i, 10);
        dsStages.forEach(function (b) {
          const bi = parseInt(b.dataset.i, 10);
          b.classList.remove("active", "done");
          if (bi < i) b.classList.add("done");
          if (bi === i) b.classList.add("active");
        });
        dsFill.style.width = (i / total) * 100 + "%";
        if (track && track.scrollWidth > track.clientWidth + 2) {
          const tr = track.getBoundingClientRect(), br = btn.getBoundingClientRect();
          track.scrollBy({ left: br.left - tr.left - (tr.width - br.width) / 2, behavior: "smooth" });
        }
        const h0 = panel.offsetHeight;
        dsContent.classList.remove("show");
        window.setTimeout(function () {
          dsText.textContent = btn.dataset.text;
          dsLearn.setAttribute("href", btn.dataset.href);
          panel.style.transition = "none"; panel.style.height = "auto";
          const h1 = panel.offsetHeight;
          panel.style.height = h0 + "px"; panel.style.overflow = "hidden";
          void panel.offsetHeight;
          panel.style.transition = "height .3s cubic-bezier(.22,1,.36,1)"; panel.style.height = h1 + "px";
          dsContent.classList.add("show");
          window.setTimeout(function () { panel.style.height = ""; panel.style.transition = ""; panel.style.overflow = ""; }, 340);
        }, 200);
      });
    });
  }

  /* ---- Projects page: ledger, sector filter, rail image ---- */
  const pjList = document.getElementById("pjList");
  if (pjList) {
    const rows = pjList.querySelectorAll(".pj-row");
    const openRows = pjList.querySelectorAll(".pj-row:not(.pj-static)");
    const fbtns = document.querySelectorAll(".pj-f");
    const railImgs = document.querySelectorAll(".pj-rail-img img");
    const railLabel = document.getElementById("pjRailLabel");
    const countEl = document.getElementById("pjCount");
    const toggleAll = document.getElementById("pjToggle");
    function setRow(row, open) {
      row.classList.toggle("is-open", open);
      const h = row.querySelector(".pj-head");
      if (h) h.setAttribute("aria-expanded", open ? "true" : "false");
    }
    function visibleRows() { return Array.prototype.filter.call(openRows, function (r) { return !r.hidden; }); }
    function syncToggle() {
      if (!toggleAll) return;
      const v = visibleRows();
      const allOpen = v.length && v.every(function (r) { return r.classList.contains("is-open"); });
      toggleAll.textContent = allOpen ? "Collapse all" : "Expand all";
    }
    openRows.forEach(function (row) {
      row.querySelector(".pj-head").addEventListener("click", function () {
        setRow(row, !row.classList.contains("is-open"));
        syncToggle();
      });
    });
    if (toggleAll) toggleAll.addEventListener("click", function () {
      const v = visibleRows();
      const open = !(v.length && v.every(function (r) { return r.classList.contains("is-open"); }));
      v.forEach(function (r) { setRow(r, open); });
      syncToggle();
    });
    fbtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        const f = btn.dataset.filter;
        let n = 0;
        fbtns.forEach(function (c) {
          const on = c === btn;
          c.classList.toggle("is-on", on);
          c.setAttribute("aria-pressed", on ? "true" : "false");
        });
        railImgs.forEach(function (im) { im.classList.toggle("is-on", im.dataset.g === f); });
        if (railLabel) railLabel.textContent = btn.dataset.label;
        rows.forEach(function (row) {
          const show = f === "all" || row.dataset.group === f;
          row.hidden = !show;
          row.classList.remove("is-in");
          if (show) { n++; void row.offsetWidth; row.classList.add("is-in"); }
        });
        if (countEl) countEl.textContent = f === "all" ? "Showing all " + n + " projects" : "Showing " + n + " of " + rows.length + " projects";
        syncToggle();
      });
    });
    /* first row open by default; deep link #p-NN opens that project */
    const hashRow = location.hash && document.querySelector(location.hash.indexOf("#p-") === 0 ? location.hash : "#none");
    setRow(hashRow && !hashRow.classList.contains("pj-static") ? hashRow : openRows[0], true);
    if (hashRow) setTimeout(function () { hashRow.scrollIntoView({ behavior: "smooth", block: "start" }); }, 400);
    syncToggle();
  }
})();



