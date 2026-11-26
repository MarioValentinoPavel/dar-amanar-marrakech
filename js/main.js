// Dar Amanar · comportamiento de la página (sin dependencias).
// Todo el contenido es visible sin JS; aquí solo se añaden los momentos y las utilidades.
(() => {
  const D = window.DA || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const html = document.documentElement;
  const lang = () => html.lang || 'fr';
  const t = (m) => (window.I18N ? window.I18N.t(m) : m.fr);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desk = matchMedia('(min-width: 900px)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const top = $('#top');
  const hero = $('#accueil');

  /* ---------- menú móvil ---------- */
  const menu = $('#menu');
  const menuBtn = $('.menu-btn');
  function setMenu(open) {
    if (!menu) return;
    menu.hidden = !open;
    menu.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    html.classList.toggle('lock', open);
    top.classList.toggle('menu-open', open);
    menuLabel();
    if (open) $('a', menu)?.focus();
    onScroll();
  }
  function menuLabel() {
    const sp = menuBtn && $('span', menuBtn);
    if (sp) sp.textContent = menu.hidden ? t({ fr: 'Menu', en: 'Menu', es: 'Menú' }) : t({ fr: 'Fermer', en: 'Close', es: 'Cerrar' });
  }
  menuBtn?.addEventListener('click', () => setMenu(menu.hidden));
  menu?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
  desk.addEventListener('change', () => { if (desk.matches) setMenu(false); });

  /* ---------- vídeos de la portada ---------- */
  const vids = $$('.film video');
  const pauseBtn = $('.hero-pause');
  const saveData = navigator.connection && navigator.connection.saveData;
  let userPaused = reduced.matches || !!saveData;
  let heroOn = true;
  const shown = (v) => getComputedStyle(v.parentElement).display !== 'none';
  function syncVideos() {
    vids.forEach((v) => {
      if (!shown(v)) { v.pause(); return; }
      if (!v.getAttribute('poster')) v.poster = v.dataset.poster;
      if (!v.getAttribute('src')) { v.src = v.dataset.src; }
      if (userPaused || !heroOn) v.pause();
      else { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    });
    pauseBtn?.setAttribute('aria-pressed', String(userPaused));
  }
  pauseBtn?.addEventListener('click', () => {
    userPaused = !userPaused;
    pauseBtn.setAttribute('aria-label', userPaused
      ? t({ fr: 'Lire les vidéos', en: 'Play the videos', es: 'Reproducir los vídeos' })
      : t({ fr: 'Mettre les vidéos en pause', en: 'Pause the videos', es: 'Pausar los vídeos' }));
    syncVideos();
  });
  if ('IntersectionObserver' in window && hero) {
    new IntersectionObserver(([en]) => { heroOn = en.isIntersecting; syncVideos(); }, { threshold: 0.05 }).observe(hero);
  }
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { syncVideos(); onScroll(); }, 150); });
  syncVideos();

  /* ---------- la frase que se ilumina ---------- */
  const statement = $('.statement[data-split]');
  let words = [];
  function split() {
    if (!statement) return;
    const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const txt = statement.textContent.trim();
    statement.innerHTML = `<span class="sr">${esc(txt)}</span>` + txt.split(/ +/).map((w) => `<span class="w" aria-hidden="true">${esc(w)}</span>`).join(' ');
    words = $$('.w', statement);
    onScroll();
  }

  /* ---------- la casa en capítulos ---------- */
  const chapters = $('.chapters');
  const chs = $$('.ch');
  const idx = $$('.ch-index li');
  let cur = -1;
  function setChapter(i) {
    if (i === cur) return;
    cur = i;
    chs.forEach((c, k) => { c.classList.toggle('on', k === i); c.classList.toggle('past', k < i); });
    idx.forEach((l, k) => l.classList.toggle('on', k === i));
  }
  idx.forEach((li, i) => li.addEventListener('click', () => {
    const total = chapters.offsetHeight - innerHeight;
    const y = chapters.getBoundingClientRect().top + scrollY + ((i + 0.35) / chs.length) * total;
    scrollTo({ top: y, behavior: reduced.matches ? 'auto' : 'smooth' });
  }));

  /* ---------- scroll: cabecera, frase, capítulos, ruta, barra ---------- */
  const navLinks = $$('.nav a');
  const watched = ['maison', 'sejour', 'acces', 'questions'].map((id) => document.getElementById(id));
  const route = $('.route');
  const bar = $('.bar');
  const book = $('#reserver');
  const foot = $('.foot');
  function onScroll() {
    const vh = innerHeight;
    const heroH = hero ? hero.offsetHeight : vh;
    const y = scrollY;
    top.classList.toggle('solid', y > heroH - top.offsetHeight - 8 || !menu.hidden);

    // enlace activo
    let active = null;
    watched.forEach((s) => { if (!s) return; const r = s.getBoundingClientRect(); if (r.top < vh * 0.4 && r.bottom > vh * 0.4) active = s.id; });
    navLinks.forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + active));
    navLinks.forEach((a) => { if (a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'true'); });

    // frase
    if (words.length) {
      const r = statement.getBoundingClientRect();
      const p = clamp((vh * 0.86 - r.top) / (vh * 0.42 + r.height), 0, 1);
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    }

    // capítulos (solo escritorio con JS)
    if (chapters && desk.matches) {
      const r = chapters.getBoundingClientRect();
      const total = chapters.offsetHeight - vh;
      const p = clamp(-r.top / Math.max(1, total), 0, 0.9999);
      setChapter(Math.floor(p * chs.length));
    } else if (cur !== -1) { chs.forEach((c) => c.classList.remove('on', 'past')); idx.forEach((l) => l.classList.remove('on')); cur = -1; }

    // ruta de los 28 km
    if (route && !route.classList.contains('in') && route.getBoundingClientRect().top < vh * 0.8) route.classList.add('in');

    // barra móvil
    if (bar) {
      const late = (book && book.getBoundingClientRect().top < vh * 0.9) || (foot && foot.getBoundingClientRect().top < vh);
      bar.classList.toggle('show', y > heroH * 0.7 && !late && menu.hidden);
    }
  }
  addEventListener('scroll', onScroll, { passive: true });
  desk.addEventListener('change', () => { cur = -2; onScroll(); });

  /* ---------- visor de fotos ---------- */
  const viewer = $('.viewer');
  const shots = $$('.shot');
  let vi = 0;
  function show(i) {
    vi = (i + shots.length) % shots.length;
    const img = $('img', viewer);
    const src = shots[vi].querySelector('img');
    img.src = shots[vi].dataset.full;
    img.alt = src.alt;
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    $('.v-count', viewer).textContent = `${vi + 1} / ${shots.length}`;
  }
  shots.forEach((b, i) => b.addEventListener('click', () => { show(i); viewer.showModal(); }));
  $('.v-prev', viewer)?.addEventListener('click', () => show(vi - 1));
  $('.v-next', viewer)?.addEventListener('click', () => show(vi + 1));
  $('.v-close', viewer)?.addEventListener('click', () => viewer.close());
  viewer?.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
  viewer?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(vi - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(vi + 1); }
  });

  /* ---------- copiar ---------- */
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); }
    catch (_) {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (__) { /* nada */ } ta.remove();
    }
    if (!btn) return;
    const old = btn.innerHTML;
    btn.textContent = t({ fr: 'Copié', en: 'Copied', es: 'Copiado' });
    setTimeout(() => { btn.innerHTML = old; }, 1600);
  }
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => copy(b.dataset.copy, b)));

  /* ---------- formulario: prepara el e-mail ---------- */
  const form = $('#form');
  const stays = $('#f-stays');
  const when = $('#f-when');
  const total = $('[data-total]');
  const money = (n) => new Intl.NumberFormat(lang(), { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
  function nStays() { return clamp(parseInt(stays.value, 10) || 1, 1, D.maxStays || 10); }
  function renderTotal() {
    if (!total) return;
    const n = nStays();
    total.innerHTML = `${t({ fr: 'Total', en: 'Total', es: 'Total' })}&nbsp;: <b>${money(n * (D.price || 500))}</b>`.replace('&nbsp;:', lang() === 'fr' ? '&nbsp;:' : ':');
  }
  $$('[data-step]').forEach((b) => b.addEventListener('click', () => { stays.value = clamp(nStays() + Number(b.dataset.step), 1, D.maxStays || 10); renderTotal(); }));
  stays?.addEventListener('input', renderTotal);
  stays?.addEventListener('change', () => { stays.value = nStays(); renderTotal(); });

  function renderMonths() {
    if (!when) return;
    const keep = when.value;
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en', { timeZone: D.tz || 'Africa/Casablanca', year: 'numeric', month: 'numeric' }).formatToParts(now);
    let y = Number(parts.find((p) => p.type === 'year').value);
    let m = Number(parts.find((p) => p.type === 'month').value) - 1;
    const fmt = new Intl.DateTimeFormat(lang(), { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const first = when.options[0];
    when.innerHTML = '';
    when.appendChild(first);
    for (let i = 0; i < 12; i++) {
      const d = new Date(Date.UTC(y, m + i, 1));
      const o = document.createElement('option');
      o.value = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const label = fmt.format(d);
      o.textContent = label.charAt(0).toUpperCase() + label.slice(1);
      when.appendChild(o);
    }
    when.value = keep;
  }

  let lastMsg = '';
  function compose() {
    const f = new FormData(form);
    const n = nStays();
    const whenTxt = when.value ? when.options[when.selectedIndex].textContent : t({ fr: 'je choisirai mes dates plus tard', en: 'I will choose my dates later', es: 'elegiré mis fechas más tarde' });
    const L = {
      fr: [`Bonjour,`, ``, `Je souhaite réserver ${n} séjour${n > 1 ? 's' : ''} d'une semaine pour 2 personnes, petit-déjeuner inclus (${money(D.price)} le séjour, total ${money(n * D.price)}).`, `Période envisagée : ${whenTxt}`, ``, `Nom : ${f.get('name')}`, `E-mail : ${f.get('mail')}`, f.get('tel') ? `Téléphone : ${f.get('tel')}` : '', f.get('msg') ? `\nMessage :\n${f.get('msg')}` : '', ``, `Merci.`],
      en: [`Hello,`, ``, `I would like to book ${n} one-week stay${n > 1 ? 's' : ''} for 2 people, breakfast included (${money(D.price)} per stay, total ${money(n * D.price)}).`, `Preferred period: ${whenTxt}`, ``, `Name: ${f.get('name')}`, `Email: ${f.get('mail')}`, f.get('tel') ? `Phone: ${f.get('tel')}` : '', f.get('msg') ? `\nMessage:\n${f.get('msg')}` : '', ``, `Thank you.`],
      es: [`Hola:`, ``, `Quiero reservar ${n} estancia${n > 1 ? 's' : ''} de una semana para 2 personas, con desayuno incluido (${money(D.price)} la estancia, total ${money(n * D.price)}).`, `Época prevista: ${whenTxt}`, ``, `Nombre: ${f.get('name')}`, `E-mail: ${f.get('mail')}`, f.get('tel') ? `Teléfono: ${f.get('tel')}` : '', f.get('msg') ? `\nMensaje:\n${f.get('msg')}` : '', ``, `Gracias.`]
    };
    const body = (L[lang()] || L.fr).filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
    const subject = t({ fr: `Réservation Dar Amanar · ${n} séjour${n > 1 ? 's' : ''}`, en: `Dar Amanar booking · ${n} stay${n > 1 ? 's' : ''}`, es: `Reserva Dar Amanar · ${n} estancia${n > 1 ? 's' : ''}` });
    return { subject, body };
  }

  function check() {
    let first = null;
    const rules = [['#f-name', (v) => v.trim().length > 1], ['#f-mail', (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())]];
    rules.forEach(([sel, ok]) => {
      const el = $(sel);
      const good = ok(el.value);
      el.closest('.field').classList.toggle('bad', !good);
      el.setAttribute('aria-invalid', String(!good));
      el.setAttribute('aria-describedby', 'e-' + el.name);
      if (!good && !first) first = el;
    });
    return first;
  }
  form?.addEventListener('input', (e) => { const fl = e.target.closest('.field.bad'); if (fl) check(); });
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = check();
    if (bad) { bad.focus(); return; }
    const { subject, body } = compose();
    lastMsg = `${subject}\n\n${body}`;
    location.href = `mailto:${D.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const done = $('.done', form);
    done.hidden = false;
    setTimeout(() => done.focus(), 60);
  });
  D.preview = () => compose(); // para revisar el texto del e-mail sin enviarlo
  $('[data-copy-msg]')?.addEventListener('click', (e) => copy(lastMsg || compose().body, e.currentTarget));

  /* ---------- hora en Marrakech ---------- */
  const clock = $('[data-clock]');
  function tick() {
    if (!clock) return;
    const now = new Date();
    clock.textContent = new Intl.DateTimeFormat(lang(), { hour: '2-digit', minute: '2-digit', timeZone: D.tz || 'Africa/Casablanca' }).format(now);
    clock.setAttribute('datetime', now.toISOString());
  }
  setInterval(tick, 20000);

  /* ---------- idioma ---------- */
  const routeBtn = $('[data-mail="route"]');
  document.addEventListener('langchange', () => {
    split();
    menuLabel();
    if (routeBtn) routeBtn.href = `mailto:${D.email}?subject=${encodeURIComponent(t({ fr: 'Itinéraire Dar Amanar', en: 'Directions to Dar Amanar', es: 'Itinerario Dar Amanar' }))}`;
    renderMonths();
    renderTotal();
    tick();
    if (pauseBtn) pauseBtn.setAttribute('aria-label', userPaused
      ? t({ fr: 'Lire les vidéos', en: 'Play the videos', es: 'Reproducir los vídeos' })
      : t({ fr: 'Mettre les vidéos en pause', en: 'Pause the videos', es: 'Pausar los vídeos' }));
  });

  addEventListener('load', onScroll);
  tick();
  renderMonths();
  renderTotal();
  onScroll();
})();
