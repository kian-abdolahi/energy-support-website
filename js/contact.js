/* =========================================================
   ENERGY SUPPORT — CONTACT FORM HANDLER
   Submits the form to api/submit-message.php, which stores it
   in the MySQL database. The Admin Panel reads from that same
   database via api/get-messages.php.
   ========================================================= */
(function () {
  const form = document.getElementById("contactForm");
  if (!form) return;

  const submitBtn = form.querySelector('button[type="submit"]');
  const errorEl = document.getElementById("formError");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (errorEl) errorEl.style.display = "none";

    const data = new FormData(form);
    if (submitBtn) { submitBtn.disabled = true; submitBtn.dataset.origText = submitBtn.textContent; submitBtn.textContent = "Sending..."; }

    fetch("api/submit-message.php", { method: "POST", body: data })
      .then(function (res) { return res.json().then(function (json) { return { ok: res.ok, json: json }; }); })
      .then(function (result) {
        if (!result.ok || !result.json.success) {
          throw new Error(result.json.error || "Something went wrong. Please try again.");
        }
        form.reset();
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.origText || "Send Message"; }
        const confirmEl = document.getElementById("formConfirm");
        if (confirmEl) { confirmEl.style.display = "block"; confirmEl.scrollIntoView({ behavior: "smooth", block: "center" }); }
      })
      .catch(function (err) {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = submitBtn.dataset.origText || "Send Message"; }
        if (errorEl) {
          errorEl.textContent = err.message || "Something went wrong. Please try again.";
          errorEl.style.display = "block";
          errorEl.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          alert(err.message || "Something went wrong. Please try again.");
        }
      });
  });
})();
