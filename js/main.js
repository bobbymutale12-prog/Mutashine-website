/* Mutashine Enterprise Limited: site behaviour */

/* SETTINGS
   FORM_ENDPOINT: paste the URL from a form service (for example Formspree) to
   receive assessment requests by email. While it is empty, the form opens
   WhatsApp with the visitor's details already written, ready to send.
   SLIDE_SECONDS: how long each client review stays before the next slides in. */
const FORM_ENDPOINT = "";
const WHATSAPP_NUMBER = "260779395412";
const SLIDE_SECONDS = 6;
const INFO_EMAIL = "info@mutashineenterprise.com";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* Footer copyright year: changes by itself every New Year. The year typed in
   the pages is the fallback, and a device with a wrong clock never shows an older one */
$$(".year").forEach((y) => { y.textContent = Math.max(Number(y.textContent), new Date().getFullYear()); });

/* Mobile menu */
const menu = $(".menu"), nav = $(".nav");
const setMenu = (open) => { nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); };
menu.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); menu.focus(); }
});

/* Placeholders: when the named photo exists, it replaces the placeholder */
$$("[data-photo]").forEach((box) => {
  const img = new Image();
  img.alt = box.dataset.alt || "";
  img.onload = () => box.replaceChildren(img);
  img.src = box.dataset.photo;
});
/* Project videos load only when played, to save visitors' data */
$$("a.clip").forEach((link) => link.addEventListener("click", (e) => {
  e.preventDefault();
  $$("video.clip").forEach((v) => v.pause());
  const v = document.createElement("video");
  v.className = "clip"; v.controls = true; v.playsInline = true; v.autoplay = true;
  v.poster = $("img", link).src;
  v.setAttribute("aria-label", link.getAttribute("aria-label").replace("Play video: ", ""));
  v.addEventListener("play", () => $$("video.clip").forEach((o) => { if (o !== v) o.pause(); }));
  v.src = link.href;
  link.replaceWith(v);
  v.focus();
}));
$$(".reel").forEach((reel) => {
  const n = reel.children.length;
  if (n <= 8) return;
  reel.classList.add("short");
  const b = document.createElement("button");
  b.type = "button"; b.className = "btn dark reel-more"; b.textContent = `Show all ${n} videos`;
  b.addEventListener("click", () => { reel.classList.remove("short"); b.remove(); $("a", reel.children[8]).focus(); });
  reel.after(b);
});

/* Testimonial slider */
const track = $(".slides");
if (track) {
  const slides = $$(".slide", track), count = $(".count");
  /* Long reviews are shortened, with a button to open them */
  slides.forEach((s) => {
    const q = $("blockquote", s);
    q.classList.add("clamped");
    if (q.scrollHeight <= q.clientHeight + 4) { q.classList.remove("clamped"); return; }
    const b = document.createElement("button");
    b.type = "button"; b.className = "more"; b.textContent = "Read more";
    b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", () => {
      const short = q.classList.toggle("clamped");
      b.textContent = short ? "Read more" : "Read less";
      b.setAttribute("aria-expanded", String(!short));
    });
    const box = document.createElement("div");
    q.before(box);
    box.append(q, b);
  });
  /* Copies of the nearest slides sit at both ends, so the last review is
     followed by the first and the slider never has to run backwards */
  const n = slides.length, extra = Math.min(n, 6);
  const copy = (s) => { const c = s.cloneNode(true); c.inert = true; c.setAttribute("aria-hidden", "true"); return c; };
  const before = slides.slice(-extra).map(copy), after = slides.slice(0, extra).map(copy);
  track.prepend(...before);
  track.append(...after);
  const all = [...before, ...slides, ...after];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  /* "at" runs from -extra to n + extra; anything outside 0 to n - 1 is a copy */
  let at = 0;
  const left = (i) => all[i + extra].offsetLeft - all[0].offsetLeft;
  const real = (i) => (i + n) % n;
  const show = () => { count.textContent = `${real(at) + 1} of ${n}`; };
  const jump = (i) => { at = i; track.scrollTo({ left: left(i), behavior: "instant" }); };
  const go = (step) => {
    if (at !== real(at)) jump(real(at));
    at += step;
    track.scrollTo({ left: left(at), behavior: calm.matches ? "instant" : "smooth" });
    show();
    wait();
  };

  /* Moves to the next review by itself. It holds still while a visitor is
     pointing at, touching or tabbing through a review, or has one opened with
     "Read more", and for visitors whose device is set to reduce motion. */
  let auto, inView = false, touching = false;
  const held = () => !inView || touching || document.hidden || calm.matches
    || (matchMedia("(hover: hover)").matches && track.matches(":hover"))
    || track.matches(":focus-visible") || $(":focus-visible", track)
    || $('.more[aria-expanded="true"]', track);
  const wait = () => {
    clearTimeout(auto);
    auto = setTimeout(() => { if (held()) { wait(); return; } count.setAttribute("aria-live", "off"); go(1); }, SLIDE_SECONDS * 1000);
  };
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; wait(); }, { threshold: 0.3 }).observe(track);
  track.addEventListener("touchstart", () => { touching = true; }, { passive: true });
  ["touchend", "touchcancel"].forEach((t) => track.addEventListener(t, () => { touching = false; wait(); }));

  /* Screen readers hear the position only when the visitor moves the slides */
  const press = (step) => { count.setAttribute("aria-live", "polite"); go(step); };
  $(".prev").addEventListener("click", () => press(-1));
  $(".next").addEventListener("click", () => press(1));
  let timer;
  track.addEventListener("scroll", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (touching) return;
      const near = all.reduce((best, _, i) =>
        Math.abs(left(i - extra) - track.scrollLeft) < Math.abs(left(best) - track.scrollLeft) ? i - extra : best, 0);
      if (near === real(near)) at = near; else jump(real(near));
      show();
    }, 120);
  });
  jump(0);
  show();
}

/* Assessment request form */
const form = $("#assessment");
if (form) {
  const status = $(".status", form);
  const today = new Date();
  form.date.min = new Date(today - today.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);

  /* "Book plan" buttons arrive as ?plan=... and preselect the service */
  const plan = new URLSearchParams(location.search).get("plan");
  const match = plan && $$("option", form.service).find((o) => o.dataset.plan === plan);
  if (match) match.selected = true;

  const say = (text, link) => {
    status.hidden = false;
    status.textContent = text;
    if (link) {
      const a = document.createElement("a");
      a.href = link.href; a.textContent = link.text;
      status.append(" ", a, ".");
    }
  };

  $(".btn", form).addEventListener("click", () => {
    form.classList.add("tried");
    /* A box holding only spaces counts as empty */
    $$("input", form).forEach((f) => { if (!f.value.trim()) f.value = ""; });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const lines = $$("input, select, textarea", form)
      .filter((f) => f.value.trim())
      .map((f) => `${f.labels[0].textContent.replace(" (optional)", "")}: ${f.value.trim()}`);
    const message = "Site assessment request\n\n" + lines.join("\n");
    const mail = {
      href: `mailto:${INFO_EMAIL}?subject=${encodeURIComponent("Site assessment request")}&body=${encodeURIComponent(message)}`,
      text: "send it by email instead"
    };

    if (!FORM_ENDPOINT) {
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
      say("WhatsApp is opening with your request written out. Press send there to deliver it, or", mail);
      return;
    }
    const button = $(".btn", form);
    button.disabled = true;
    try {
      const res = await fetch(FORM_ENDPOINT, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      form.classList.remove("tried");
      say("Your request has been received. A supervisor will contact you to arrange the site visit.");
    } catch {
      say("Your request could not be sent. Check your connection and try again, or", mail);
    }
    button.disabled = false;
  });
}
