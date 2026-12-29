/* =========================================================
   ENERGY SUPPORT — ADMIN ANALYTICS PAGE
   Requires the same authenticated session as the Messages
   page. If no session is found, this redirects back to the
   Messages/login page rather than showing a separate login
   form here.

   Data comes from api/get-visit-stats.php, which aggregates
   real visits logged by every page via api/log-visit.php
   (see js/main.js). Nothing here depends on localStorage —
   this reflects everyone who has visited the site, not just
   the current browser. The dashboard also polls automatically
   and supports switching between several time ranges.
   ========================================================= */
(function () {
  const loadingScreen = document.getElementById("adminLoading");
  const logoutBtn = document.getElementById("adminLogout");
  const shell = document.getElementById("adminShell");
  const glassNav = document.getElementById("glassNav");
  const rangeSelect = document.getElementById("rangeSelect");
  const errorBanner = document.getElementById("statError");
  const errorText = document.getElementById("statErrorText");
  const LOGIN_PAGE = "admin-panel.html";
  const POLL_MS = 15000; // auto-refresh every 15s, same cadence as the Messages page

  const NAVY = "#09161A";
  const GOLD = "#BFBFBC";   // line colour on the dark backdrop
  const SKY = "#BFBFBC";    // second line colour on the dark backdrop
  const AXIS_TXT = "rgba(235,234,231,0.62)";
  const GRID = "rgba(235,234,231,0.09)";

  let dayChart = null;
  let hourChart = null;
  let pollTimer = null;
  let currentRange = (rangeSelect && rangeSelect.value) || "14d";

  const RANGE_LABELS = {
    "7d": "Last 7 Days", "14d": "Last 14 Days", "30d": "Last 30 Days",
    "90d": "Last 90 Days", "year": "This Year", "all": "All Time",
  };

  fetch("api/session-check.php")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data.authenticated) { window.location.href = LOGIN_PAGE; return; }
      if (loadingScreen) loadingScreen.classList.add("hidden");
      shell.style.display = "block";
      if (glassNav) glassNav.style.display = "flex";
      loadStats();
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = setInterval(loadStats, POLL_MS);
    })
    .catch(function () { window.location.href = LOGIN_PAGE; });

  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      if (pollTimer) clearInterval(pollTimer);
      fetch("api/admin-logout.php", { method: "POST" }).finally(function () {
        window.location.href = LOGIN_PAGE;
      });
    });
  }

  if (rangeSelect) {
    rangeSelect.addEventListener("change", function () {
      currentRange = rangeSelect.value;
      loadStats();
    });
  }

  function showError(message) {
    if (!errorBanner) return;
    errorText.textContent = message;
    errorBanner.classList.add("show");
  }
  function clearError() {
    if (!errorBanner) return;
    errorBanner.classList.remove("show");
  }

  function loadStats() {
    fetch("api/get-visit-stats.php?range=" + encodeURIComponent(currentRange))
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, json: j }; }); })
      .then(function (result) {
        if (!result.ok || !result.json.success) {
          showError((result.json && result.json.error) || "Couldn't load analytics data.");
          return;
        }
        clearError();
        const data = result.json;
        renderStatCards(data);
        renderDayChart(data.by_day);
        renderHourChart(bucketVisitsByLocalHour(data.today_visits || []));
        renderStatusList(data.by_page);
        syncStatusListHeight();
      })
      .catch(function () {
        showError("Could not reach the server. Check your connection and try again.");
      });
  }

  // Keeps the Site Status panel visually level with the chart panel
  // beside it, instead of the chart panel stretching to an awkward
  // height with empty space at the bottom. The list scrolls internally
  // (with a soft fade at the bottom) if it doesn't all fit.
  function syncStatusListHeight() {
    const chartPanel = document.querySelector(".analytics-row .panel:first-child");
    const statusList = document.getElementById("statusList");
    const statusHead = document.querySelector(".analytics-row .panel:last-child .panel-head");
    if (!chartPanel || !statusList || !statusHead) return;
    // Side-by-side layout only applies above the tablet breakpoint —
    // on narrow screens each panel is full width, so let the list use
    // its own natural (CSS-set) max-height instead of matching a panel
    // that's no longer beside it.
    if (window.innerWidth <= 1024) { statusList.style.maxHeight = ""; return; }
    const targetHeight = chartPanel.getBoundingClientRect().height - statusHead.getBoundingClientRect().height;
    if (targetHeight > 120) statusList.style.maxHeight = targetHeight + "px";
  }
  let resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(syncStatusListHeight, 150);
  });

  // Buckets today's raw visit records into 24 hourly slots using the
  // BROWSER's own local time (not the server's) — so "9am" on this chart
  // actually means 9am for whoever is looking at it, wherever they are.
  // Counts each visitor once per hour (not once per page they viewed).
  function bucketVisitsByLocalHour(visits) {
    const counts = new Array(24).fill(0);
    const seenPerHour = Array.from({ length: 24 }, function () { return new Set(); });
    visits.forEach(function (visit) {
      const d = new Date(visit.t.replace(" ", "T") + "Z");
      const hour = d.getHours();
      if (visit.v) {
        seenPerHour[hour].add(visit.v);
      } else {
        // No visitor_id on this row (logged before the migration) —
        // fall back to counting it as its own visit.
        counts[hour]++;
      }
    });
    for (let h = 0; h < 24; h++) counts[h] += seenPerHour[h].size;
    return counts;
  }

  function renderStatCards(data) {
    const totalEl = document.getElementById("statVisits");
    if (totalEl) totalEl.textContent = data.total.toLocaleString();

    const todayEl = document.getElementById("statToday");
    if (todayEl) todayEl.textContent = (data.visitors_today || 0).toLocaleString();

    const topPageEl = document.getElementById("statTopPage");
    const topPageLabelEl = document.getElementById("statTopPageLabel");
    if (topPageEl) {
      if (data.top_page) {
        const label = data.top_page.charAt(0).toUpperCase() + data.top_page.slice(1);
        topPageEl.textContent = label;
        if (topPageLabelEl) topPageLabelEl.textContent = "Most Viewed — " + data.top_page_count.toLocaleString() + " views";
      } else {
        topPageEl.textContent = "—";
        if (topPageLabelEl) topPageLabelEl.textContent = "Most Viewed Page";
      }
    }

    const titleEl = document.getElementById("dayTrendTitle");
    if (titleEl) titleEl.textContent = "Visits Over Time — " + (RANGE_LABELS[currentRange] || "");
  }

  function renderStatusList(byPage) {
    const pages = ["home", "about", "services", "industries", "our-approach", "contact"];
    const labels = { "our-approach": "Our Approach" };
    const list = document.getElementById("statusList");
    if (!list) return;
    list.innerHTML = pages.map(function (p) {
      const label = labels[p] || (p.charAt(0).toUpperCase() + p.slice(1));
      const count = byPage[p] || 0;
      return '<div class="status-item"><span class="status-dot"></span><div><b>' + label + ' page</b><span>' + count.toLocaleString() + ' total views</span></div></div>';
    }).join("");
  }

  function fmtBucketLabel(iso, unit) {
    if (unit === "month") {
      const d = new Date(iso + "-01T00:00:00");
      return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    }
    const d = new Date(iso + "T00:00:00");
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  function fmtHour(h) {
    if (h === 0) return "12 AM";
    if (h === 12) return "12 PM";
    return h < 12 ? h + " AM" : (h - 12) + " PM";
  }

  function showChartLoadError(canvas) {
    const wrap = canvas.closest(".chart-wrap");
    if (!wrap || wrap.querySelector(".chart-load-error")) return;
    canvas.style.display = "none";
    const msg = document.createElement("div");
    msg.className = "chart-load-error";
    msg.style.cssText = "display:flex; align-items:center; justify-content:center; height:100%; color:#BFBFBC; font-size:13px; text-align:center; padding:0 20px;";
    msg.textContent = "The chart library didn't load — try refreshing the page. If this keeps happening, check that js/chart.umd.js is present on the server.";
    wrap.appendChild(msg);
  }

  function baseLineOptions(xLabelCb, tooltipTitleCb) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: NAVY,
          borderColor: "rgba(235,234,231,0.2)",
          borderWidth: 1,
          titleFont: { family: "Space Grotesk", weight: "600" },
          bodyFont: { family: "Inter" },
          padding: 12,
          cornerRadius: 8,
          displayColors: false,
          callbacks: tooltipTitleCb ? { title: tooltipTitleCb } : undefined,
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: AXIS_TXT, font: { family: "Inter", size: 11.5 }, callback: xLabelCb, maxRotation: 0, autoSkip: true },
        },
        y: {
          beginAtZero: true,
          grid: { color: GRID },
          ticks: { color: AXIS_TXT, font: { family: "Inter", size: 11.5 }, precision: 0 },
        },
      },
      elements: {
        line: { tension: 0.4, borderWidth: 2.5 },
        point: { radius: 0, hoverRadius: 5, hoverBorderWidth: 2, hoverBackgroundColor: "#EBEAE7" },
      },
    };
  }

  function renderDayChart(byDay) {
    const canvas = document.getElementById("chartByDay");
    if (!canvas) return;
    if (typeof Chart === "undefined") { showChartLoadError(canvas); return; }
    const labels = byDay.map(function (d) { return d.date; });
    const units = byDay.map(function (d) { return d.unit; });
    const values = byDay.map(function (d) { return d.count; });
    const xLabelCb = function (val) { return fmtBucketLabel(labels[val], units[val]); };

    if (dayChart) {
      // Update the existing chart in place — recreating it from scratch
      // on every refresh replayed the "grow in" entrance animation every
      // 15s, which is what made the periodic refresh feel jarring. Only
      // the very first render (below) should look like that.
      dayChart.data.labels = labels;
      dayChart.data.datasets[0].data = values;
      dayChart.options.scales.x.ticks.callback = xLabelCb;
      dayChart.update("none");
      return;
    }
    dayChart = new Chart(canvas.getContext("2d"), {
      type: "line",
      data: {
        labels: labels,
        datasets: [{
          data: values,
          borderColor: GOLD,
          pointBorderColor: GOLD,
          pointBackgroundColor: GOLD,
          fill: true,
          backgroundColor: function (ctx) {
            const chartArea = ctx.chart.chartArea;
            if (!chartArea) return null;
            const g = ctx.chart.ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            g.addColorStop(0, "rgba(139,144,143,0.35)");
            g.addColorStop(1, "rgba(139,144,143,0.02)");
            return g;
          },
        }],
      },
      options: baseLineOptions(xLabelCb),
    });
  }

  function renderHourChart(byHour) {
    const canvas = document.getElementById("chartByHour");
    if (!canvas) return;
    if (typeof Chart === "undefined") { showChartLoadError(canvas); return; }
    const labels = byHour.map(function (_, h) { return h; });

    if (hourChart) {
      hourChart.data.datasets[0].data = byHour;
      hourChart.update("none");
      return;
    }
    hourChart = new Chart(canvas.getContext("2d"), {
      type: "line",
      data: {
        labels: labels,
        datasets: [{
          data: byHour,
          borderColor: SKY,
          pointBorderColor: SKY,
          pointBackgroundColor: SKY,
          fill: true,
          backgroundColor: function (ctx) {
            const chartArea = ctx.chart.chartArea;
            if (!chartArea) return null;
            const g = ctx.chart.ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            g.addColorStop(0, "rgba(191,191,188,0.32)");
            g.addColorStop(1, "rgba(191,191,188,0.02)");
            return g;
          },
        }],
      },
      options: baseLineOptions(function (val) { return fmtHour(labels[val]); }, function () { return ""; }),
    });
  }
})();
