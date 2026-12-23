/* Voortman Stukadoors v3 */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const MIN = 100; // kleine klus: wanden + plafonds samen onder 100 m²
  const euro = (n, d = 0) => new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: d, minimumFractionDigits: d }).format(n);

  /* meten (alleen na toestemming) */
  let aan = false;
  const start = (id) => { if (aan || !id) return; aan = true; window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', id); const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id; document.head.append(s); };
  window.meet = (e, p = {}) => { aan && window.gtag?.('event', e, p); };
  const cb = $('[data-cookiebalk]');
  if (cb) {
    let k = null; try { k = localStorage.getItem('meten-toestemming'); } catch {}
    if (k === 'ja') start(cb.dataset.ga); else if (k !== 'nee') cb.hidden = false;
    cb.addEventListener('click', (e) => { const b = e.target.closest('[data-cb]'); if (!b) return; try { localStorage.setItem('meten-toestemming', b.dataset.cb); } catch {} cb.hidden = true; if (b.dataset.cb === 'ja') start(cb.dataset.ga); });
    $$('[data-cookie-instellingen]').forEach((b) => b.addEventListener('click', () => (cb.hidden = false)));
  }
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-cta]'); t && window.meet('cta_klik', { cta: t.dataset.cta }); });

  /* menu */
  const mk = $('[data-menu-toggle]'), mm = $('#mobiel-menu');
  mk?.addEventListener('click', () => { const open = mk.getAttribute('aria-expanded') === 'true'; mk.setAttribute('aria-expanded', String(!open)); mm.hidden = open; });

  /* contactformulier */
  $$('[data-contactform]').forEach((f) => {
    const fout = $('.cf-fout', f);
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); fout.hidden = true;
      for (const el of $$('input[required]', f)) if (!el.checkValidity()) { el.focus(); fout.textContent = el.type === 'email' ? 'Vul een geldig e-mailadres in.' : 'Vul je naam, telefoon en e-mail in.'; fout.hidden = false; return; }
      const data = Object.fromEntries(new FormData(f));
      Object.assign(data, { aanvraag: 'VC-' + Date.now().toString(36).slice(-6).toUpperCase(), route: 'Bericht via contactpagina', dienst: 'Contactformulier', pagina: 'Contact', akkoord: true, site: location.hostname, bron: document.referrer });
      const knop = $('button[type=submit]', f); knop.disabled = true;
      let ok = false;
      try { ok = (await fetch('/voortmanstukadoors-v3-preview/lead.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).ok; } catch {}
      knop.disabled = false;
      const preview = !/voortmanstukadoors\.nl$/.test(location.hostname);
      if (!ok && !preview) { fout.textContent = 'Versturen lukt niet. Bel ons op 0570 448 955, dan helpen we je direct.'; fout.hidden = false; return; }
      window.meet('generate_lead', { route: 'contact' });
      [...f.children].forEach((c) => { if (!c.classList.contains('cf-bedankt')) c.hidden = true; });
      $('.cf-bedankt', f).hidden = false;
    });
  });

  /* diensten-uitklapmenu */
  $$('[data-sub]').forEach((k) => {
    const li = k.closest('.heeft-sub');
    k.addEventListener('click', () => { const open = k.getAttribute('aria-expanded') === 'true'; k.setAttribute('aria-expanded', String(!open)); li.classList.toggle('open', !open); });
    document.addEventListener('click', (e) => { if (!li.contains(e.target)) { k.setAttribute('aria-expanded', 'false'); li.classList.remove('open'); } });
    li.addEventListener('keydown', (e) => { if (e.key === 'Escape') { k.setAttribute('aria-expanded', 'false'); li.classList.remove('open'); k.focus(); } });
  });

  /* galerij met redenen in de foto */
  $$('[data-galerij]').forEach((g) => {
    const figs = $$('figure', g), duimen = $$('[data-duim]', g.parentElement);
    let i = 0;
    const ga = (n) => { i = (n + figs.length) % figs.length; figs.forEach((f, j) => f.classList.toggle('aan', j === i)); duimen.forEach((d, j) => { d.classList.toggle('aan', j === i); d.setAttribute('aria-current', j === i); }); };
    const auto = () => {}; // niet automatisch doorschuiven: bezoeker klikt zelf
    duimen.forEach((d, j) => d.addEventListener('click', () => { ga(j); auto(); }));
    $('[data-vorige]', g)?.addEventListener('click', () => { ga(i - 1); auto(); });
    $('[data-volgende]', g)?.addEventListener('click', () => { ga(i + 1); auto(); });
    let x0 = null; g.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
    g.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { ga(i + (dx < 0 ? 1 : -1)); auto(); } x0 = null; });
    auto();
  });

  /* horizontale banen */
  $$('[data-baan-knoppen]').forEach((k) => {
    const baan = document.getElementById(k.dataset.baanKnoppen);
    $$('button', k).forEach((b) => b.addEventListener('click', () => baan.scrollBy({ left: (b.dataset.r === '1' ? 1 : -1) * baan.clientWidth * 0.8, behavior: 'smooth' })));
  });

  /* prijzen excl. btw */
  const SPOED = 2; // per m² bij start deze maand
  const MINIMUM = 750; // minimum per klus
  const TOESLAG = 5; // per m² extra onder 100 m²
  const VAST = { 'Toilet': [750, 1125], 'Badkamer (plafond)': [750, 1125], 'Keuken': [1500, 2250] }; // stucwerk: zonder / met sauzen
  const PRIJS = {
    stuc: { wand: 22.5, plafond: 25, saus: 15 },
    saus: { wand: 15, wandVlies: 10, plafond: 17 },
    reno: { wand: 16, saus: 10, plStuc: 25, plStucSaus: 40, plSaus: 17 },
  };

  /* uitleg-audio */
  $$('[data-speler]').forEach((sp) => {
    const au = $('audio', sp), staven = $$('.golf i', sp), tijd = $('[data-tijd]', sp);
    const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    $('[data-speel]', sp).addEventListener('click', () => { if (au.paused) { au.play(); window.meet('uitleg_afspelen', {}); } else au.pause(); });
    au.addEventListener('play', () => sp.classList.add('speelt'));
    au.addEventListener('pause', () => sp.classList.remove('speelt'));
    au.addEventListener('timeupdate', () => {
      const d = au.duration || 40, n = Math.round((au.currentTime / d) * staven.length);
      staven.forEach((s, i) => s.classList.toggle('af', i < n));
      tijd.textContent = mmss(Math.max(0, d - au.currentTime));
    });
    au.addEventListener('ended', () => { staven.forEach((s) => s.classList.remove('af')); tijd.textContent = mmss(au.duration); });
    $('.golf', sp).addEventListener('click', (e) => {
      const r = e.currentTarget.getBoundingClientRect(), d = au.duration;
      if (!d) { au.play(); return; }
      au.currentTime = ((e.clientX - r.left) / r.width) * d; if (au.paused) au.play();
    });
  });

  /* foto's vergroten */
  const fv = $('[data-fotovenster]');
  if (fv) {
    const groot = (img) => { const src = img.currentSrc || img.src; $('img', fv).src = src.replace(/-s\.webp/, '.webp'); $('img', fv).alt = img.alt; const cap = img.closest('figure')?.querySelector('figcaption'); $('p', fv).textContent = img.closest('.resultaat') && cap ? cap.textContent : ''; fv.showModal(); };
    document.addEventListener('click', (e) => { const img = e.target.closest('.resultaat img, .galerij-hoofd figure > img'); if (img) groot(img); });
    $('[data-sluit]', fv).addEventListener('click', () => fv.close());
    fv.addEventListener('click', (e) => { if (e.target === fv) fv.close(); });
  }

  /* video's in venster */
  const vm = $('[data-videomodal]');
  if (vm) {
    const frame = $('.vm-frame', vm);
    $$('[data-video]').forEach((b) => b.addEventListener('click', () => {
      frame.innerHTML = `<video src="${b.dataset.video}" controls autoplay playsinline loop></video>`;
      vm.showModal(); window.meet('video_open', {});
    }));
    $('[data-sluit]', vm).addEventListener('click', () => vm.close());
    vm.addEventListener('click', (e) => { if (e.target === vm) vm.close(); });
    vm.addEventListener('close', () => { frame.innerHTML = ''; });
  }

  /* kaartvideo's spelen stil af zodra ze in beeld zijn */
  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { rootMargin: '100px' });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $$('.video video').forEach((v) => io.observe(v));

  /* mobiele plakbalk na de hero */
  const pb = $('.plakbalk'), hero = $('.hero, .hero-home');
  const wizEl = $('#aanvraag'); const pbKnop = pb && $('a[data-cta=plakbalk]', pb);
  if (pb && hero) new IntersectionObserver(([e]) => pb.classList.toggle('zichtbaar', !e.isIntersecting), { rootMargin: '-120px 0px 0px 0px' }).observe(hero);

  /* offerte-wizard */
  const f = $('form[data-wizard]');
  if (f) {
    let metPrijs = !!f.dataset.tw;
    const stappen = $$('fieldset[data-stap]', f), tot = stappen.length - 1;
    const q = new URLSearchParams(location.search);
    const zet = (naam, val) => { const el = f.elements[naam]; if (el && val !== null && val !== '') el.value = val; };
    if (q.get('wat')) {
      const w = q.get('wat');
      const dv = { wand: 'Alleen wanden', plafond: 'Alleen plafond', beide: 'Wanden en plafond' }[w]; if (dv) $$('input[name=dienst]', f).forEach((c) => (c.checked = c.value === dv));
      zet('m2_wanden', q.get('wand') === '0' ? '' : q.get('wand')); zet('m2_plafonds', q.get('plafond') === '0' ? '' : q.get('plafond'));
      if (q.get('nieuw') === '1') f.elements.nieuwbouw.checked = true;
      const s = q.get('soort'); if (s) $$('input[name=soort]', f).forEach((r) => (r.checked = r.value.toLowerCase().startsWith(s)));
    }
    let nu = 0;
    const fout = $('[data-fout]', f);
    const toon = (n) => {
      nu = n; fout.hidden = true;
      stappen.forEach((s, j) => (s.hidden = j !== n));
      $('[data-stapnr]', f.parentElement).textContent = Math.min(n + 1, tot);
      $('[data-stapvan]', f.parentElement).textContent = tot;
      $('.voortgang i', f.parentElement).style.setProperty('--v', Math.min((n + 1) / tot, 1));
      $('[data-acties]', f).hidden = n === tot;
      $('[data-terug]', f).hidden = n === 0;
      $('[data-knoptekst]', f).textContent = n === tot - 1 ? (metPrijs ? 'Toon mijn richtprijs' : 'Verstuur mijn aanvraag') : 'Volgende stap';
      $('[data-stapkop]', f.parentElement).hidden = n === tot;
      $$('[data-uitleg-stap]', f.parentElement).forEach((u) => { const aan = +u.dataset.uitlegStap === n; if (!aan) { const au = $('audio', u); if (au && !au.paused) au.pause(); } u.hidden = !aan; });
      // alleen scrollen als de bovenkant van de wizard uit beeld is, en dan naar de wizard zelf (onder de header)
      const wiz = f.closest('.wizard') || f, kopH = (document.querySelector('header') || {}).offsetHeight || 80;
      const boven = wiz.getBoundingClientRect().top;
      if (n > 0 && (boven < kopH || boven > innerHeight * 0.6)) window.scrollTo({ top: scrollY + boven - kopH - 12, behavior: 'smooth' });
    };
    const type = f.dataset.type || 'stuc';
    const dezeMaand = () => { const v = f.elements.wanneer?.value; if (!v) return false; const d = new Date(v + 'T12:00'), n = new Date(); return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth(); };
    const getal = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.min(n, 5000) : 0; };
    const wveld = $('[data-wveld]', f), pveld = $('[data-plafondveld]', f);
    const nodig = () => { const d = f.elements.dienst?.value || ''; if (type === 'reno') return { w: true, p: (f.elements.plafond?.value || 'Nee') !== 'Nee' }; return { w: d !== 'Alleen plafond', p: d !== 'Alleen wanden' }; };
    const m2 = () => { const n = nodig(); return { w: n.w ? getal(f.elements.m2_wanden.value) : 0, p: n.p ? getal(f.elements.m2_plafonds.value) : 0 }; };
    const klein = () => { const m = m2(); return m.w + m.p < MIN; };
    const ruimtes = () => $$('input[name=ruimte]:checked', f).map((c) => c.value);
    const alleenVast = () => type === 'stuc' && klein() && ruimtes().length > 0 && ruimtes().every((r) => VAST[r]);
    const toonKlein = () => { const k = $('[data-klein]', f); if (k) k.hidden = !klein(); const vh = $('[data-vasthint]', f); if (vh && type === 'stuc') vh.hidden = !(ruimtes().some((r) => VAST[r]) && ruimtes().includes('Andere ruimte')); };
    const toonVelden = () => { const n = nodig(); if (wveld) wveld.hidden = !n.w; if (pveld) pveld.hidden = !n.p; toonKlein(); };
    ['m2_wanden', 'm2_plafonds'].forEach((nm) => f.elements[nm]?.addEventListener('input', toonKlein));
    $$('input[name=dienst], input[name=plafond]', f).forEach((i) => i.addEventListener('change', toonVelden));
    $$('input[name=ruimte]', f).forEach((i) => i.addEventListener('change', toonKlein));
    toonVelden();
    const markeer = (el) => { if (!el) return; el.classList.add('fout-veld'); el.focus?.(); el.addEventListener('input', () => el.classList.remove('fout-veld'), { once: true }); };
    const gekozen = (naam) => !f.querySelector(`input[name=${naam}]`) || !!f.querySelector(`input[name=${naam}]:checked`);
    const groep = (naam) => f.querySelector(`input[name=${naam}]`)?.closest('.keuzes');
    const geldig = () => {
      const s = stappen[nu];
      $$('.fout-veld', f).forEach((x) => x.classList.remove('fout-veld'));
      if (nu === 0) {
        if (!gekozen('dienst')) { markeer(groep('dienst')); return 'Kies wat je wilt laten doen.'; }
        if (!gekozen('plafond')) { markeer(groep('plafond')); return 'Kies wat we met het plafond doen.'; }
        if (!gekozen('soort')) { markeer(groep('soort')); return 'Kies welke afwerking je wilt.'; }
      }
      if (nu === 1) {
        const n = nodig(), m = m2(), wv = f.elements.m2_wanden, pv = f.elements.m2_plafonds;
        if (!alleenVast()) {
          if (n.w && !m.w) { markeer(wv); return 'Vul in hoeveel m² wanden het ongeveer is.'; }
          if (n.p && !m.p) { markeer(pv); return 'Vul in hoeveel m² plafond het ongeveer is.'; }
        }
        if (klein() && !gekozen('ruimte')) { markeer(groep('ruimte')); return 'Kies om welke ruimte(s) het gaat.'; }
        if (!gekozen('afwerking')) { markeer(groep('afwerking')); return 'Kies of wij ook sauzen.'; }
        if (!f.elements.wanneer.value) { markeer(f.elements.wanneer); return 'Vul in wanneer je ongeveer wilt beginnen.'; }
      }
      for (const el of $$('input[required]', s)) if (!el.checkValidity()) { markeer(el); return el.type === 'email' ? 'Vul een geldig e-mailadres in.' : 'Vul alle velden met een * in.'; }
      return '';
    };
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      const m = geldig(); if (m) { fout.textContent = m; fout.hidden = false; return; }
      if (nu < tot - 1) return toon(nu + 1);
      const nl = (x) => euro(x, 2);
      const isKlein = klein(), toe = isKlein ? TOESLAG : 0, rz = isKlein ? ruimtes() : [];
      const vast = type === 'stuc' ? rz.filter((r) => VAST[r]) : [];
      let { w, p } = m2(); if (alleenVast()) { w = 0; p = 0; }
      const spoed = dezeMaand();
      const regels = []; const r_ = (t, b) => regels.push([t, b]); const m2r = (t, n, prijs) => { if (n) r_(`${t} · ${n} m² × ${nl(prijs)}`, n * prijs); };
      let saus = false;
      if (type === 'stuc') {
        const P = PRIJS.stuc; saus = f.elements.afwerking?.value === 'Ja, sauzen';
        vast.forEach((nm) => r_(`${nm} · vaste prijs${saus ? ', incl. sauzen' : ''}`, VAST[nm][saus ? 1 : 0]));
        m2r('Wanden stucen', w, P.wand + toe); m2r('Plafond stucen', p, P.plafond + toe);
        if (saus) m2r('Sauzen', w + p, P.saus);
      } else if (type === 'saus') {
        const P = PRIJS.saus, vlies = f.elements.soort?.value === 'Renovlies of glasvlies';
        m2r('Wanden sauzen', w, (vlies ? P.wandVlies : P.wand) + toe); m2r('Plafond sauzen', p, P.plafond + toe);
      } else {
        const P = PRIJS.reno, pk = f.elements.plafond?.value; saus = f.elements.soort?.value === 'Ja, sauzen';
        m2r('Wanden ' + ({ Renovlies: 'renovlies', Glasvlies: 'glasvlies' }[f.elements.dienst?.value] || 'renovlies of glasvlies'), w, P.wand + toe);
        if (saus) m2r('Wanden sauzen', w, P.saus);
        if (pk === 'Stucen') m2r('Plafond stucen', p, P.plStuc + toe);
        if (pk === 'Stucen en sauzen') m2r('Plafond stucen en sauzen', p, P.plStucSaus + toe);
        if (pk === 'Alleen sauzen') m2r('Plafond sauzen', p, P.plSaus + toe);
      }
      if (spoed && w + p) m2r('Spoedtoeslag', w + p, SPOED);
      const werk = regels.reduce((t, x) => t + x[1], 0), aanvul = Math.max(0, MINIMUM - werk);
      if (aanvul) r_('Aanvulling tot minimumprijs per klus (€ 750)', aanvul);
      const excl = werk + aanvul, pct = f.elements.nieuwbouw.checked ? 21 : 9;
      const r = { excl, aanvul, pct, incl: excl * (1 + pct / 100) };
      const data = Object.fromEntries(new FormData(f));
      data.dienst = f.elements.dienst?.value || '';
      data.ruimte = rz.join(', ');
      data.berekening = regels.map((x) => x[0] + ' = ' + nl(x[1])).join(' | ');
      data.spoed = spoed ? 'ja, +€ 2 per m²' : 'nee';
      data.sauzen = saus ? 'ja' : 'nee';
      Object.assign(data, { aanvraag: 'VS-' + Date.now().toString(36).slice(-6).toUpperCase(), route: isKlein ? 'Kleine klus (' + (data.ruimte || '-') + ')' : 'Prijsindicatie op afstand', indicatie: metPrijs ? euro(r.incl, 2) + ' incl. btw' + (r.aanvul ? ' (minimaal dagtarief)' : '') : 'prijs volgt (geen richtprijs getoond)', pagina: f.dataset.soort || 'Stucwerk', akkoord: true, site: location.hostname, bron: [q.get('utm_source'), q.get('utm_campaign'), q.get('gclid') && 'gclid', document.referrer].filter(Boolean).join(' | ') });
      const knop = $('button[type=submit]', f); knop.disabled = true;
      let ok = false;
      try { ok = (await fetch('/voortmanstukadoors-v3-preview/lead.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).ok; } catch {}
      knop.disabled = false;
      const preview = !/voortmanstukadoors\.nl$/.test(location.hostname);
      if (!ok && !preview) { fout.textContent = 'Versturen lukt niet. Bel ons op 0570 448 955, dan helpen we je direct.'; fout.hidden = false; return; }
      $('[data-u=naam]', f).textContent = (data.naam || '').split(' ')[0];
      const rg = $('[data-u=regels]', f); rg.textContent = '';
      regels.forEach(([t, b]) => { const d = document.createElement('div'); d.className = 'regel'; const a = document.createElement('span'); a.textContent = t; const c = document.createElement('span'); c.textContent = nl(b); d.append(a, c); rg.append(d); });
      const sn = $('[data-u=spoednoot]', f); if (sn) sn.hidden = !(spoed && w + p);
      const wn = $('[data-u=wanneer]', f); if (wn) wn.textContent = data.wanneer ? 'rond ' + new Date(data.wanneer + 'T12:00').toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : 'in overleg';
      $('[data-u=btw]', f).textContent = `Btw ${r.pct}%`; $('[data-u=btwb]', f).textContent = euro(r.incl - r.excl, 2);
      $('[data-u=incl]', f).textContent = euro(r.incl, 2);
      if (!metPrijs) { $('[data-u=groot]', f).hidden = true; $('[data-u=geenprijs]', f).hidden = false; $('fieldset[data-stap="3"] legend', f).innerHTML = 'Bedankt ' + ((data.naam || '').split(' ')[0]) + ', je aanvraag is binnen'; const sn2 = $('[data-u=spoednoot]', f); if (sn2) sn2.hidden = true; }
      window.meet('generate_lead', { route: data.route });
      laatste = data;
      toon(tot);
    });
    const sd = f.elements.wanneer; if (sd) { const n = new Date(); sd.min = new Date(n.getTime() - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
    let laatste = null;
    $('[data-afspraak]', f)?.addEventListener('click', async (e) => {
      const b = e.currentTarget; b.disabled = true;
      const d = Object.assign({}, laatste, { aanvraag: (laatste?.aanvraag || '') + '-A', omschrijving: 'WIL LOCATIEBEZOEK + INMETING. ' + (laatste?.omschrijving || '') });
      try { await fetch('/voortmanstukadoors-v3-preview/lead.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); } catch {}
      window.meet('afspraak_gevraagd', {});
      $('[data-afspraak-tekst]', f).innerHTML = '<b>Top, we nemen contact met je op.</b> We bellen je binnen 1 werkdag om een moment te plannen voor het locatiebezoek en de inmeting.';
      b.hidden = true;
    });
    $('[data-terug]', f).addEventListener('click', () => toon(nu - 1));
    toon(0);
  }
})();
