/* =========================================================
   ENERGY SUPPORT — ADMIN PANEL
   Talks to the real PHP/MySQL backend in /api. Login uses a
   server-side session (see api/admin-login.php), and messages
   are fetched live from api/get-messages.php. The dashboard
   also polls automatically so new messages show up without a
   manual page refresh.
   ========================================================= */
(function () {
  const loadingScreen = document.getElementById("adminLoading");
  const loginScreen = document.getElementById("adminLogin");
  const shell = document.getElementById("adminShell");
  const glassNav = document.getElementById("glassNav");
  const loginForm = document.getElementById("adminLoginForm");
  const loginError = document.getElementById("adminError");
  const logoutBtn = document.getElementById("adminLogout");

  const POLL_MS = 15000; // auto-refresh the dashboard every 15s
  let pollTimer = null;
  let messagesCache = [];

  function showShell() {
    if (loadingScreen) loadingScreen.classList.add("hidden");
    loginScreen.style.display = "none";
    shell.style.display = "block";
    if (glassNav) glassNav.style.display = "flex";
    renderAll();
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(renderAll, POLL_MS);
  }
  function showLogin() {
    if (loadingScreen) loadingScreen.classList.add("hidden");
    shell.style.display = "none";
    if (glassNav) glassNav.style.display = "none";
    loginScreen.style.display = "flex";
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  // ---- Session check on load ----
  fetch("api/session-check.php")
    .then(function (r) { return r.json(); })
    .then(function (data) { if (data.authenticated) showShell(); else showLogin(); })
    .catch(function () { showLogin(); });

  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const username = document.getElementById("adminUser") ? document.getElementById("adminUser").value : "admin";
      const password = document.getElementById("adminPass").value;
      const body = new URLSearchParams({ username: username, password: password });

      fetch("api/admin-login.php", { method: "POST", body: body })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, json: j }; }); })
        .then(function (result) {
          if (!result.ok || !result.json.success) {
            loginError.textContent = (result.json && result.json.error) || "Incorrect username or password.";
            loginError.style.display = "block";
            return;
          }
          loginError.style.display = "none";
          showShell();
        })
        .catch(function () {
          loginError.textContent = "Could not reach the server. Please try again.";
          loginError.style.display = "block";
        });
    });
  }
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      fetch("api/admin-logout.php", { method: "POST" }).finally(showLogin);
    });
  }

  function fmtDate(iso) {
    // MySQL sends datetimes in UTC with no timezone marker. Without an explicit "Z", the browser
    // would treat that as if it were already local time, which is
    // wrong by exactly the visitor's UTC offset — appending "Z" tells
    // it this is UTC, so the conversion to local time is correct.
    const d = new Date(iso.replace(" ", "T") + "Z");
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) +
      " · " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }
  function timeAgo(iso) {
    const diff = Date.now() - new Date(iso.replace(" ", "T") + "Z").getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return mins + "m ago";
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + "h ago";
    return Math.floor(hrs / 24) + "d ago";
  }
  function escapeHtml(s) {
    return (s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  let searchTerm = "";
  let filterStatus = "all";

  function renderStats() {
    const msgs = messagesCache;
    const newCount = msgs.filter(function (m) { return m.status === "new"; }).length;
    const last = msgs[0];

    document.getElementById("statTotal").textContent = msgs.length;
    document.getElementById("statNew").textContent = newCount;
    document.getElementById("statLast").textContent = last ? timeAgo(last.created_at) : "—";
  }

  function renderTable() {
    const tbody = document.getElementById("msgTableBody");
    const emptyState = document.getElementById("emptyState");
    let msgs = messagesCache;

    if (filterStatus !== "all") msgs = msgs.filter(function (m) { return m.status === filterStatus; });
    if (searchTerm) {
      const t = searchTerm.toLowerCase();
      msgs = msgs.filter(function (m) {
        return (m.name + (m.company || "") + m.email + m.message).toLowerCase().indexOf(t) !== -1;
      });
    }

    if (msgs.length === 0) {
      tbody.innerHTML = "";
      emptyState.style.display = "block";
      return;
    }
    emptyState.style.display = "none";

    tbody.innerHTML = msgs.map(function (m) {
      const excerpt = m.message.length > 70 ? m.message.slice(0, 70) + "…" : m.message;
      return (
        '<tr data-id="' + m.id + '">' +
        '<td><div class="msg-name">' + escapeHtml(m.name || "—") + '</div><div class="msg-email">' + escapeHtml(m.email || "") + '</div></td>' +
        '<td data-label="Company">' + escapeHtml(m.company || "—") + '</td>' +
        '<td data-label="Role">' + escapeHtml(m.role || "—") + '</td>' +
        '<td data-label="Message" class="msg-excerpt">' + escapeHtml(excerpt) + '</td>' +
        '<td data-label="Received">' + fmtDate(m.created_at) + '</td>' +
        '<td data-label="Status"><span class="status-pill ' + (m.status === "new" ? "status-new" : "status-read") + '">' + (m.status === "new" ? "New" : "Read") + '</span></td>' +
        '<td><div class="row-actions">' +
        '<button class="icon-btn" data-action="view" title="View"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg></button>' +
        '<button class="icon-btn" data-action="delete" title="Delete"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0l-1 14a2 2 0 01-2 2H7a2 2 0 01-2-2L4 6"/></svg></button>' +
        '</div></td>' +
        '</tr>'
      );
    }).join("");
  }

  function renderAll() {
    fetch("api/get-messages.php")
      .then(function (r) {
        if (r.status === 401) { showLogin(); return null; }
        return r.json();
      })
      .then(function (data) {
        if (!data || !data.success) return;
        messagesCache = data.messages;
        renderStats();
        renderTable();
      })
      .catch(function () { /* silent — keeps last known data on a transient network hiccup */ });
  }

  // table actions
  document.addEventListener("click", function (e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const row = btn.closest("tr");
    const id = parseInt(row.dataset.id, 10);
    const msg = messagesCache.find(function (m) { return m.id === id; });
    if (!msg) return;

    if (btn.dataset.action === "view") {
      openModal(msg);
      if (msg.status === "new") {
        fetch("api/message-action.php", {
          method: "POST",
          body: JSON.stringify({ action: "mark_read", id: id }),
        }).then(renderAll);
      }
    }
    if (btn.dataset.action === "delete") {
      if (confirm("Delete this message permanently?")) {
        fetch("api/message-action.php", {
          method: "POST",
          body: JSON.stringify({ action: "delete", id: id }),
        }).then(renderAll);
      }
    }
  });

  function openModal(msg) {
    document.getElementById("modalName").textContent = msg.name || "—";
    document.getElementById("modalCompany").textContent = msg.company || "—";
    document.getElementById("modalEmail").textContent = msg.email || "—";
    document.getElementById("modalRole").textContent = msg.role || "—";
    document.getElementById("modalDate").textContent = fmtDate(msg.created_at);
    document.getElementById("modalMessage").textContent = msg.message || "—";
    document.getElementById("modalBg").classList.add("active");
  }
  const modalClose = document.getElementById("modalClose");
  const modalBg = document.getElementById("modalBg");
  if (modalClose) modalClose.addEventListener("click", function () { modalBg.classList.remove("active"); });
  if (modalBg) modalBg.addEventListener("click", function (e) { if (e.target === modalBg) modalBg.classList.remove("active"); });

  const searchInput = document.getElementById("msgSearch");
  if (searchInput) searchInput.addEventListener("input", function () { searchTerm = this.value; renderTable(); });
  const statusFilter = document.getElementById("statusFilter");
  if (statusFilter) statusFilter.addEventListener("change", function () { filterStatus = this.value; renderTable(); });

  const clearAllBtn = document.getElementById("clearAllBtn");
  if (clearAllBtn) clearAllBtn.addEventListener("click", function () {
    if (confirm("Clear ALL stored messages? This cannot be undone.")) {
      fetch("api/message-action.php", {
        method: "POST",
        body: JSON.stringify({ action: "clear_all" }),
      }).then(renderAll);
    }
  });
})();
