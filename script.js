// ===== Site settings: edit these to update business info across ALL pages =====
// For 10DLC approval, legalName must match the legal business name registered
// with The Campaign Registry (exactly as on your EIN / IRS paperwork).
const SITE = {
  legalName: "CMC Business Solutions LLC (d/b/a CMC Recruiting)",
  email: "info@cmcrecruits.com",
  phone: "(832) 331-2213",
  address: "110 Jaxxon Pointe Dr, Montgomery, TX 77316"
};
// ==============================================================================

const $$ = sel => document.querySelectorAll(sel);

// Fill in business details everywhere they appear
if (SITE.legalName) $$(".js-legal-name").forEach(el => (el.textContent = SITE.legalName));
if (SITE.email) $$(".js-email").forEach(el => {
  el.textContent = SITE.email;
  el.href = "mailto:" + SITE.email;
});
if (SITE.phone) $$(".js-phone").forEach(el => {
  el.innerHTML = `<a href="tel:${SITE.phone.replace(/[^\d+]/g, "")}">${SITE.phone}</a>`;
});
if (SITE.address) $$(".js-address").forEach(el => (el.textContent = SITE.address));

// Footer year
$$("#year").forEach(el => (el.textContent = new Date().getFullYear()));

// Mobile menu
const toggle = document.querySelector(".nav-toggle");
const links = document.querySelector(".nav-links");
if (toggle && links) {
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  links.querySelectorAll("a").forEach(a =>
    a.addEventListener("click", () => {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", false);
    })
  );
}

// Contact form.
// Candidates who tick a text box are saved with VEST (our recruiting system): it keeps a record of the opt-in
// (time, page and the exact consent wording) and CMC Recruiting texts them from its registered number.
// Employers, and candidates who don't want texts, still get the email draft as before.
const OPTIN_URL = "https://app.vestsuccess.com/api/public/cmc-optin";
const form = document.getElementById("contactForm");
if (form) {
  const params = new URLSearchParams(location.search);
  const phone = form.querySelector('input[name="phone"]');
  const message = form.querySelector('textarea[name="message"]');
  const consentBoxes = form.querySelectorAll('.consent input[type="checkbox"]');
  const typeRadios = form.querySelectorAll('input[name="type"]');
  const status = form.querySelector(".form-status");
  const candidate = () => form.querySelector('input[name="type"]:checked')?.value === "Candidate";
  const sync = () => {
    const anyChecked = [...consentBoxes].some(b => b.checked);
    phone.required = anyChecked;
    phone.placeholder = anyChecked ? "Mobile phone (required for texts)" : "Mobile phone (optional)";
    message.required = !candidate();
    message.placeholder = candidate() ? "Anything you'd like us to know? (optional)" : "Tell us what you're looking for";
  };
  consentBoxes.forEach(b => b.addEventListener("change", sync));
  typeRadios.forEach(r => r.addEventListener("change", sync));
  // Links from Indeed (cmcrecruits.com/?apply=1#contact) open the form as a candidate.
  if (params.has("apply")) {
    const c = form.querySelector('input[name="type"][value="Candidate"]');
    if (c) c.checked = true;
  }
  sync();

  const mailDraft = f => {
    if (!SITE.email) return;
    const yn = v => (v === "yes" ? "YES" : "No");
    const subject = `${f.get("type")} inquiry from ${f.get("name")}`;
    const body =
      `Name: ${f.get("name")}\nEmail: ${f.get("email")}\nMobile: ${f.get("phone") || "-"}\n` +
      `Company / Role: ${f.get("company") || "-"}\nI am: ${f.get("type")}\n\n${f.get("message")}\n\n` +
      `--- SMS consent ---\n` +
      `Recruiting/account texts: ${yn(f.get("sms_consent_service"))}\n` +
      `Job alerts/promotional texts: ${yn(f.get("sms_consent_marketing"))}\n` +
      `Submitted: ${new Date().toISOString()} from ${location.href}`;
    window.location.href =
      `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };
  const show = (text, ok) => {
    if (!status) return;
    status.textContent = text;
    status.className = "form-status " + (ok ? "ok" : "bad");
  };

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(form);
    const wantsTexts = f.get("sms_consent_service") === "yes" || f.get("sms_consent_marketing") === "yes";
    if (!candidate() || !wantsTexts) { mailDraft(f); return; }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    show("Sending…", true);
    try {
      const r = await fetch(OPTIN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: f.get("type"), name: f.get("name"), email: f.get("email"), phone: f.get("phone"),
          company: f.get("company"), message: f.get("message"), website: f.get("website") || "",
          sms_consent_service: f.get("sms_consent_service") === "yes",
          sms_consent_marketing: f.get("sms_consent_marketing") === "yes",
          ref: params.get("ref") || "", page: location.origin + location.pathname
        })
      });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(out.error || "Something went wrong. Please try again.");
      form.reset(); sync();
      show(out.texting ? "Thanks! You're all set. We'll text you shortly." : "Thanks! We got your message.", true);
    } catch (err) {
      show(err.message || "Something went wrong. Please try again.", false);
    } finally {
      button.disabled = false;
    }
  });
}

// Fade-in on scroll
const revealEls = $$(".section h2, .card, .step, .strip-grid > div, .checks");
if ("IntersectionObserver" in window) {
  revealEls.forEach(el => el.classList.add("reveal"));
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  revealEls.forEach(el => io.observe(el));
}
