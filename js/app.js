(function () {
  const cfg = window.SITE_CONFIG || {};
  const igUser = cfg.instagramUser || "luzlombardelli.makeup";
  const igUrl = `https://www.instagram.com/${igUser}/`;
  const max = cfg.maxFotos || 24;

  const $ = (id) => document.getElementById(id);
  const gallery = $("gallery");
  const note = $("galleryNote");
  let posts = [];
  let current = 0;

  // ---------- Navegación con fondo al scrollear ----------
  const nav = $("nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Menú de celular
  const toggle = $("navToggle");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open);
    document.body.style.overflow = open ? "hidden" : "";
  });
  $("navLinks").addEventListener("click", (e) => {
    if (e.target.tagName === "A") { nav.classList.remove("is-open"); document.body.style.overflow = ""; }
  });

  $("year").textContent = new Date().getFullYear();
  $("igLink").href = igUrl;

  // ---------- Botones de contacto ----------
  const buttons = [
    `<a class="btn btn--dark" href="https://ig.me/m/${igUser}" target="_blank" rel="noopener">Mensaje por Instagram</a>`,
  ];
  if (cfg.whatsapp) {
    const msg = encodeURIComponent("¡Hola Luz! Quiero consultar por un turno de maquillaje.");
    const local = cfg.whatsapp.replace(/^549/, "").replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2-$3");
    buttons.push(`<span class="contact__or">o también</span>`);
    buttons.push(`<a class="btn" href="https://wa.me/${cfg.whatsapp}?text=${msg}" target="_blank" rel="noopener">Escribime por WhatsApp</a>`);
    buttons.push(`<a class="contact__phone" href="https://wa.me/${cfg.whatsapp}?text=${msg}" target="_blank" rel="noopener">📱 ${local}</a>`);
  }
  if (cfg.email) buttons.push(`<a class="btn" href="mailto:${cfg.email}">Email</a>`);
  $("contactButtons").innerHTML = buttons.join("");

  // ---------- Cargar fotos ----------
  async function loadPosts() {
    // A) Fotos guardadas por el actualizador (data/posts.js)
    if (Array.isArray(window.IG_POSTS) && window.IG_POSTS.length) {
      return window.IG_POSTS;
    }
    // B) Feed de Behold
    if (cfg.beholdFeedUrl) {
      try {
        const res = await fetch(cfg.beholdFeedUrl);
        const data = await res.json();
        return (data.posts || []).map((p) => ({
          id: p.id,
          tipo: p.mediaType,
          imagen:
            (p.sizes && p.sizes.large && p.sizes.large.mediaUrl) ||
            (p.mediaType === "VIDEO" ? p.thumbnailUrl : p.mediaUrl),
          enlace: p.permalink,
          texto: p.prunedCaption || p.caption || "",
          fecha: p.timestamp,
        }));
      } catch (e) {
        console.warn("No se pudo leer el feed de Behold", e);
      }
    }
    return [];
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  function render() {
    if (!posts.length) {
      note.textContent = "Vista de ejemplo: cuando se conecte Instagram, acá aparecerán sus fotos solas.";
      gallery.innerHTML = Array.from({ length: 8 }, () => `<div class="gallery__item gallery__item--demo">LL</div>`).join("");
      return;
    }
    gallery.innerHTML = posts
      .slice(0, max)
      .map((p, i) => {
        const badge = p.tipo === "VIDEO" ? "▶" : p.tipo === "CAROUSEL_ALBUM" ? "❐" : "";
        const alt = esc((p.texto || "Trabajo de maquillaje de Luz Lombardelli").slice(0, 120));
        return `<button class="gallery__item reveal" data-i="${i}" aria-label="Ver foto">
          ${badge ? `<span class="gallery__badge">${badge}</span>` : ""}
          <img src="${esc(p.imagen)}" alt="${alt}" loading="lazy">
        </button>`;
      })
      .join("");

    // Animación al aparecer
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.1 });
    gallery.querySelectorAll(".reveal").forEach((el) => io.observe(el));

    // Las 3 fotos más nuevas también van arriba, en la portada
    document.querySelectorAll(".hero__img").forEach((el, i) => {
      if (posts[i]) el.style.backgroundImage = `url("${posts[i].imagen}")`;
    });
  }

  // ---------- Visor ----------
  const lb = $("lightbox");
  function open(i) {
    current = (i + posts.length) % posts.length;
    const p = posts[current];
    $("lbImg").src = p.imagen;
    $("lbImg").alt = (p.texto || "").slice(0, 120);
    $("lbCaption").textContent = p.texto || "";
    $("lbLink").href = p.enlace || igUrl;
    $("lbLink").textContent = p.tipo === "VIDEO" ? "Ver el video en Instagram ↗" : "Ver en Instagram ↗";
    lb.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function close() { lb.hidden = true; document.body.style.overflow = ""; }

  gallery.addEventListener("click", (e) => {
    const item = e.target.closest("[data-i]");
    if (item) open(+item.dataset.i);
  });
  $("lbClose").onclick = close;
  $("lbPrev").onclick = () => open(current - 1);
  $("lbNext").onclick = () => open(current + 1);
  lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
  // Deslizar con el dedo en el visor
  let touchX = null;
  lb.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) open(current + (dx < 0 ? 1 : -1));
    touchX = null;
  });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") open(current - 1);
    if (e.key === "ArrowRight") open(current + 1);
  });

  loadPosts().then((list) => { posts = list; render(); });
})();
