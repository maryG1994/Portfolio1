(function () {
  "use strict";

  /* ---------- Settings ---------- */
  var TO_EMAIL = "pabzgin@gmail.com";
  // To receive messages straight to your inbox, create a free form at formspree.io
  // (or web3forms.com) and paste its URL here, e.g. "https://formspree.io/f/abcdwxyz".
  // Leave it empty to open the visitor's email app instead.
  var FORM_ENDPOINT = "";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Dark / light theme toggle ---------- */
  var themeBtn = document.getElementById("theme-toggle");
  function savedTheme() { try { return localStorage.getItem("theme"); } catch (e) { return null; } }
  function storeTheme(v) { try { localStorage.setItem("theme", v); } catch (e) {} }
  function currentTheme() {
    return root.getAttribute("data-theme") ||
      (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }
  function paintToggle() {
    if (!themeBtn) return;
    var dark = currentTheme() === "dark";
    themeBtn.textContent = dark ? "☀️" : "🌙";
    themeBtn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  }
  if (savedTheme()) root.setAttribute("data-theme", savedTheme());
  paintToggle();
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      storeTheme(next);
      paintToggle();
    });
  }

  /* ---------- Count-up numbers ---------- */
  function countUp(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    var suffix = el.getAttribute("data-suffix") || "";
    if (reduceMotion || isNaN(target)) { el.textContent = target + suffix; return; }
    var start = null, duration = 1100;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + (p === 1 ? suffix : "");
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- Scroll reveal, count-up, bar growth ---------- */
  var revealEls = document.querySelectorAll(".card, .case, .job, .stat, .tag");
  var counters = document.querySelectorAll("[data-count]");
  var fills = document.querySelectorAll(".fill");
  if ("IntersectionObserver" in window && !reduceMotion) {
    revealEls.forEach(function (el) { el.classList.add("reveal"); });
    fills.forEach(function (el) { el.setAttribute("data-w", el.style.width); el.style.width = "0"; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.classList.add("in");
        if (el.hasAttribute("data-count")) countUp(el);
        if (el.classList.contains("fill")) el.style.width = el.getAttribute("data-w");
        io.unobserve(el);
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el) { io.observe(el); });
    counters.forEach(function (el) { io.observe(el); });
    fills.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Highlight the current section in the menu ---------- */
  var links = document.querySelectorAll("nav ul a");
  if ("IntersectionObserver" in window) {
    var navIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) {
          if (a.getAttribute("href") === "#" + e.target.id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    document.querySelectorAll("section[id]").forEach(function (s) { navIo.observe(s); });
  }

  /* ---------- Contact form ---------- */
  var form = document.getElementById("contact-form");
  var status = document.getElementById("form-status");
  function say(msg, ok) {
    if (!status) return;
    status.textContent = msg;
    status.className = "form-status " + (ok ? "ok" : "err");
  }
  function openMailApp(name, email, message) {
    var subject = "Portfolio inquiry from " + name;
    var body = message + "\n\n— " + name + " (" + email + ")";
    var a = document.createElement("a");
    a.href = "mailto:" + TO_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    say("Your email app should open with the message ready. If it doesn’t, write to " + TO_EMAIL + ".", true);
  }
  if (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = form.elements["name"].value.trim();
      var email = form.elements["email"].value.trim();
      var message = form.elements["message"].value.trim();
      if (form.elements["website"] && form.elements["website"].value) return; // spam trap
      if (name.length < 2) return say("Please enter your name.", false);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return say("Please enter a valid email address.", false);
      if (message.length < 10) return say("Please write a short message (at least 10 characters).", false);

      if (!FORM_ENDPOINT) return openMailApp(name, email, message);

      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true; say("Sending…", true);
      fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ name: name, email: email, message: message })
      }).then(function (r) {
        if (!r.ok) throw new Error("Request failed");
        form.reset();
        say("Thank you, " + name + "! Your message was sent. I’ll reply soon.", true);
      }).catch(function () {
        say("Sorry, the message could not be sent. Please email " + TO_EMAIL + " directly.", false);
      }).then(function () { btn.disabled = false; });
    });
  }

  /* ---------- Copy email button ---------- */
  var copyBtn = document.getElementById("copy-email");
  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      function done() { copyBtn.textContent = "Copied!"; setTimeout(function () { copyBtn.textContent = "Copy email"; }, 1800); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(TO_EMAIL).then(done, function () { say("Copy failed. My email is " + TO_EMAIL + ".", false); });
      } else { say("My email is " + TO_EMAIL + ".", true); }
    });
  }
})();
