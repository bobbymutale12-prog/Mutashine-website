/* Mutashine Enterprise Limited: site behaviour */

/* SETTINGS
   FORM_ENDPOINT: paste the URL from a form service (for example Formspree) to
   receive assessment requests by email. While it is empty, the form opens
   WhatsApp with the visitor's details already written, ready to send. */
const FORM_ENDPOINT = "";
const WHATSAPP_NUMBER = "260779395412";
const INFO_EMAIL = "info@mutashineenterprise.com";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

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
  let at = 0;
  const left = (i) => slides[i].offsetLeft - slides[0].offsetLeft;
  const show = () => { count.textContent = `${at + 1} of ${slides.length}`; };
  const go = (i) => { at = (i + slides.length) % slides.length; track.scrollTo({ left: left(at) }); show(); };
  $(".prev").addEventListener("click", () => go(at - 1));
  $(".next").addEventListener("click", () => go(at + 1));
  let timer;
  track.addEventListener("scroll", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      /* On wide screens the last slides share the final position */
      if (end && left(at) >= track.scrollLeft - 4) return;
      at = slides.reduce((best, _, i) =>
        Math.abs(left(i) - track.scrollLeft) < Math.abs(left(best) - track.scrollLeft) ? i : best, 0);
      show();
    }, 120);
  });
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
