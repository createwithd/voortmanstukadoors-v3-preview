/* Voortman Stukadoors v2: prijsberekening op een eigen pagina, één vraag per scherm */
(() => {
  const f = document.querySelector('form[data-wiz2]');
  if (!f) return;
  const $ = (s, el = f) => el.querySelector(s);
  const $$ = (s, el = f) => [...el.querySelectorAll(s)];
  const euro = (n) => new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  const getal = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.min(n, 5000) : 0; };
  const waarde = (naam) => f.querySelector(`input[name="${naam}"]:checked`)?.value || '';

  /* prijzen excl. btw */
  const MIN = 100, SPOED = 2, MINIMUM = 750, TOESLAG = 5;
  const VAST = { 'Toilet': [750, 1125], 'Badkamer (plafond)': [750, 1125], 'Keuken': [1500, 2250] };
  const PRIJS = { stuc: { wand: 22.5, plafond: 25, saus: 15 }, saus: { wand: 15, wandVlies: 10, plafond: 17 }, reno: { wand: 16, saus: 10, plStuc: 25, plStucSaus: 40, plSaus: 17 } };
  // werktempo per werkdag (m²) en droogtijd: aannames, aan te passen
  const DUUR = { wandHoog: 60, wandLaag: 45, plafHoog: 40, plafLaag: 30, sausHoog: 120, sausLaag: 80, droogLo: 1, droogHi: 2 };
  const NAAM = { stuc: 'Stucwerk', saus: 'Sauswerk', reno: 'Renovlies en glasvlies' };

  const q = new URLSearchParams(location.search);
  const vooraf = ['saus', 'reno'].includes(q.get('dienst')) ? q.get('dienst') : 'stuc'; // standaard alleen stucwerk
  if (vooraf) { const r = f.querySelector(`input[name=type][value=${vooraf}]`); if (r) r.checked = true; }
  const type = () => vooraf;

  const nodig = () => {
    if (type() === 'reno') return { w: true, p: (waarde('plafond') || 'Nee') !== 'Nee' };
    const o = waarde('omvang'); return { w: o !== 'Alleen plafond', p: o !== 'Alleen wanden' };
  };
  const m2 = () => { const n = nodig(); return { w: n.w ? getal(f.elements.m2_wanden.value) : 0, p: n.p ? getal(f.elements.m2_plafonds.value) : 0 }; };
  const klein = () => { const m = m2(); return m.w + m.p < MIN; };
  const ruimtes = () => $$('[data-s=ruimte] .wz-tegels:not([hidden]) input:checked').map((c) => c.value);

  const volgorde = () => {
    const t = type(), v = ['intro'];
    if (t === 'stuc') v.push('omvang', 'afwerking', 'm2');
    if (t === 'saus') v.push('omvang', 'ondergrond', 'm2');
    if (t === 'reno') v.push('wand', 'renosaus', 'plafond', 'm2');
    if (klein()) v.push('ruimte');
    if (t === 'stuc') v.push('sauzen');
    v.push('start', 'gegevens');
    return v;
  };

  let nu = volgorde()[0];
  const fout = $('[data-fout]');
  const toon = (key) => {
    nu = key; fout.hidden = true;
    const t = type(), v = volgorde(), i = v.indexOf(key);
    $$('.wz-scherm').forEach((s) => (s.hidden = s.dataset.s !== key));
    $$('[data-als]').forEach((e) => (e.hidden = e.dataset.als !== t));
    // uitleg-opnames: alleen bij stucwerk, opname 1 alleen op het eerste scherm
    $$('[data-speler-als]').forEach((u) => { const a = u.dataset.spelerAls; u.hidden = !((a === 'start') || (a === 'stuc' && t === 'stuc')); });
    $$('audio').forEach((a) => { if (!a.paused) a.pause(); });
    if (key === 'm2') { const n = nodig(); $('[data-wveld]').hidden = !n.w; $('[data-plafondveld]').hidden = !n.p; }
    if (key === 'ruimte') { $('[data-ruimtes-stuc]').hidden = t === 'reno'; $('[data-ruimtes-reno]').hidden = t !== 'reno'; vastHint(); }
    if (key === 'start') { const n = new Date(); f.elements.wanneer.min = new Date(n.getTime() - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
    const uit = key === 'uitkomst';
    document.querySelector('[data-wz-balk]').style.width = uit ? '100%' : `${Math.round(((i + 1) / (v.length + 1)) * 100)}%`;
    document.querySelector('[data-wz-stap]').textContent = uit || key === 'intro' ? '' : `Vraag ${i} van ${v.length - 1}`;
    document.querySelector('[data-wz-terug]').hidden = uit;
    window.scrollTo({ top: 0 });
    const eerste = $(`[data-s="${key}"] input:not([type=radio]):not([type=checkbox])`);
    if (eerste && matchMedia('(min-width: 821px)').matches) eerste.focus({ preventScroll: true });
  };
  const vastHint = () => { const r = ruimtes(), h = $('[data-vasthint]'); if (h) h.hidden = !(type() === 'stuc' && r.some((x) => VAST[x])); };
  $$('[data-s=ruimte] input').forEach((i) => i.addEventListener('change', vastHint));

  const markeer = (el) => { if (!el) return; el.classList.add('fout-veld'); el.focus?.({ preventScroll: true }); el.addEventListener('input', () => el.classList.remove('fout-veld'), { once: true }); };
  const geldig = () => {
    $$('.fout-veld').forEach((x) => x.classList.remove('fout-veld'));
    const s = $(`[data-s="${nu}"]`), radio = s.querySelector('input[type=radio]');
    if (radio && !s.querySelector('input[type=radio]:checked')) return 'Maak een keuze.';
    if (nu === 'm2') {
      const n = nodig(), m = m2();
      if (n.w && n.p) { if (!m.w && !m.p) { markeer(f.elements.m2_wanden); return 'Vul in hoeveel m² wanden of plafond het ongeveer is.'; } }
      else if (n.w && !m.w) { markeer(f.elements.m2_wanden); return 'Vul in hoeveel m² wanden het ongeveer is.'; }
      else if (n.p && !m.p) { markeer(f.elements.m2_plafonds); return 'Vul in hoeveel m² plafond het ongeveer is.'; }
    }
    if (nu === 'ruimte' && !ruimtes().length) return 'Kies om welke ruimte(s) het gaat.';
    if (nu === 'start' && !f.elements.wanneer.value) { markeer(f.elements.wanneer); return 'Vul in wanneer je ongeveer wilt beginnen.'; }
    if (nu === 'gegevens') for (const el of $$('[data-s=gegevens] input[required]')) if (!el.checkValidity()) { markeer(el); return el.type === 'email' ? 'Vul een geldig e-mailadres in.' : 'Vul je naam, plaats, telefoon en e-mail in.'; }
    return '';
  };
  const verder = () => {
    const m = geldig(); if (m) { fout.textContent = m; fout.hidden = false; return; }
    const v = volgorde(), i = v.indexOf(nu);
    if (nu === 'gegevens') return versturen();
    toon(v[i + 1]);
  };
  f.addEventListener('submit', (e) => { e.preventDefault(); verder(); });
  // één keuze = meteen door naar de volgende vraag
  $$('.wz-scherm input[type=radio]').forEach((r) => r.addEventListener('click', () => { if (r.closest('.wz-scherm').dataset.s === nu) setTimeout(verder, 220); }));
  document.querySelector('[data-wz-terug]').addEventListener('click', () => {
    const v = volgorde(), i = v.indexOf(nu);
    if (i > 0) toon(v[i - 1]); else if (history.length > 1) history.back(); else location.href = document.querySelector('.wz-kop .logo').href;
  });

  /* berekening */
  const bereken = () => {
    const t = type(), isKlein = klein(), toe = isKlein ? TOESLAG : 0, rz = isKlein ? ruimtes() : [];
    const vast = t === 'stuc' ? rz.filter((r) => VAST[r]) : [];
    let { w, p } = m2(); if (t === 'stuc' && vast.length && !rz.includes('Andere ruimte')) { w = 0; p = 0; }
    const v = f.elements.wanneer.value, d = v ? new Date(v + 'T12:00') : null, n = new Date();
    const spoed = !!d && d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
    const regels = [], r_ = (tx, b) => regels.push([tx, b]), m2r = (tx, m, pr) => { if (m) r_(`${tx} · ${m} m² × ${euro(pr)}`, m * pr); };
    let saus = false;
    if (t === 'stuc') {
      const P = PRIJS.stuc; saus = waarde('sauzen') === 'Ja, sauzen';
      vast.forEach((nm) => r_(`${nm} · vaste prijs${saus ? ', incl. sauzen' : ''}`, VAST[nm][saus ? 1 : 0]));
      m2r('Wanden stucen', w, P.wand + toe); m2r('Plafond stucen', p, P.plafond + toe);
      if (saus) m2r('Sauzen', w + p, P.saus);
    } else if (t === 'saus') {
      const P = PRIJS.saus, vlies = waarde('ondergrond') === 'Renovlies of glasvlies';
      m2r('Wanden sauzen', w, (vlies ? P.wandVlies : P.wand) + toe); m2r('Plafond sauzen', p, P.plafond + toe);
    } else {
      const P = PRIJS.reno, pk = waarde('plafond'); saus = waarde('renosaus') === 'Ja, sauzen';
      m2r('Wanden ' + ({ Renovlies: 'renovlies', Glasvlies: 'glasvlies' }[waarde('wand')] || 'renovlies of glasvlies'), w, P.wand + toe);
      if (saus) m2r('Wanden sauzen', w, P.saus);
      if (pk === 'Stucen') m2r('Plafond stucen', p, P.plStuc + toe);
      if (pk === 'Stucen en sauzen') m2r('Plafond stucen en sauzen', p, P.plStucSaus + toe);
      if (pk === 'Alleen sauzen') m2r('Plafond sauzen', p, P.plSaus + toe);
    }
    if (spoed && w + p) m2r('Spoedtoeslag', w + p, SPOED);
    const werk = regels.reduce((s, x) => s + x[1], 0), aanvul = Math.max(0, MINIMUM - werk);
    if (aanvul) r_('Aanvulling tot minimumprijs per klus (€ 750)', aanvul);
    const excl = werk + aanvul, pct = f.elements.nieuwbouw.checked ? 21 : 9;
    // duur (stucwerk): werkdagen stucen, droogtijd, werkdagen sauzen
    let duur = null;
    if (t === 'stuc') {
      const VD = { 'Toilet': 1, 'Badkamer (plafond)': 1, 'Keuken': 2 };
      const vastD = vast.reduce((s, x) => s + VD[x], 0);
      const lo = Math.max(1, Math.ceil(w / DUUR.wandHoog + p / DUUR.plafHoog) + vastD), hi = Math.max(lo, Math.ceil(w / DUUR.wandLaag + p / DUUR.plafLaag) + vastD);
      const sm = w + p, slo = Math.max(1, Math.ceil(sm / DUUR.sausHoog)), shi = Math.max(slo, Math.ceil(sm / DUUR.sausLaag) + (vast.length > 1 ? 1 : 0));
      duur = { lo, hi, slo, shi, saus };
    }
    return { regels, excl, pct, incl: excl * (1 + pct / 100), spoed, saus, rz, isKlein, w, p, datum: d, duur };
  };

  let laatste = null;
  const versturen = async () => {
    const r = bereken(), t = type();
    const data = Object.fromEntries(new FormData(f));
    Object.assign(data, {
      aanvraag: 'VS-' + Date.now().toString(36).slice(-6).toUpperCase(), pagina: NAAM[t],
      dienst: NAAM[t] + ': ' + (t === 'reno' ? waarde('wand') : waarde('omvang')),
      soort: t === 'stuc' ? waarde('soort') : t === 'saus' ? 'Ondergrond: ' + waarde('ondergrond') : 'Wanden sauzen: ' + waarde('renosaus'),
      afwerking: t === 'stuc' ? 'Sauzen: ' + waarde('sauzen') : '', plafond: t === 'reno' ? waarde('plafond') : '',
      ruimte: r.rz.join(', '), route: r.isKlein ? 'Kleine klus (' + (r.rz.join(', ') || '-') + ')' : 'Prijsindicatie op afstand',
      berekening: r.regels.map((x) => x[0] + ' = ' + euro(x[1])).join(' | '), indicatie: euro(r.incl) + ' incl. btw',
      spoed: r.spoed ? 'ja, +€ 2 per m²' : 'nee', akkoord: true, site: location.hostname,
      bron: [q.get('utm_source'), q.get('utm_campaign'), q.get('gclid') && 'gclid', document.referrer].filter(Boolean).join(' | '),
    });
    const knop = $('[data-s=gegevens] button[type=submit]'); knop.disabled = true;
    let ok = false;
    try { ok = (await fetch('/voortmanstukadoors-v3-preview/lead.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).ok; } catch {}
    knop.disabled = false;
    const preview = !/voortmanstukadoors\.nl$/.test(location.hostname);
    if (!ok && !preview) { fout.textContent = 'Versturen lukt nu niet. Probeer het over een paar minuten nog eens, of stuur ons een WhatsApp.'; fout.hidden = false; return; }
    $('[data-u=naam]').textContent = (data.naam || '').split(' ')[0];
    const rg = $('[data-u=regels]'); rg.textContent = '';
    r.regels.forEach(([tx, b]) => { const d = document.createElement('div'); d.className = 'regel'; const a = document.createElement('span'); a.textContent = tx; const c = document.createElement('span'); c.textContent = euro(b); d.append(a, c); rg.append(d); });
    $('[data-u=btw]').textContent = `Btw ${r.pct}%`; $('[data-u=btwb]').textContent = euro(r.incl - r.excl);
    $('[data-u=incl]').textContent = euro(r.incl);
    $('[data-u=wanneer]').textContent = r.datum ? 'rond ' + r.datum.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : 'in overleg';
    $('[data-u=spoednoot]').hidden = !(r.spoed && r.w + r.p);
    const du = $('[data-u=duur]');
    if (r.duur) {
      const dg = (a, b) => a === b ? `${a} werkdag${a > 1 ? 'en' : ''}` : `${a} tot ${b} werkdagen`;
      const D = r.duur;
      du.innerHTML = '<b>Zo lang zijn we ongeveer bezig</b><ol>'
        + `<li><span>Stucen</span><span>${dg(D.lo, D.hi)}</span></li>`
        + `<li><span>Drogen</span><span>${DUUR.droogLo} tot ${DUUR.droogHi} weken</span></li>`
        + (D.saus ? `<li><span>Sauzen</span><span>${dg(D.slo, D.shi)}</span></li>` : '')
        + '</ol><small>' + (D.saus ? 'Na het drogen komen we terug om te sauzen.' : 'Na het drogen kun je verven of behangen.') + ' Bij het locatiebezoek maken we de planning precies.</small>';
      du.hidden = false;
      data.duur = `stucen ${dg(D.lo, D.hi)}, drogen ${DUUR.droogLo}-${DUUR.droogHi} weken` + (D.saus ? `, sauzen ${dg(D.slo, D.shi)}` : '');
    } else du.hidden = true;
    window.meet?.('generate_lead', { route: data.route });
    laatste = data;
    toon('uitkomst');
  };
  $('[data-afspraak]').addEventListener('click', async (e) => {
    const b = e.currentTarget; b.disabled = true;
    const d = Object.assign({}, laatste, { aanvraag: (laatste?.aanvraag || '') + '-A', omschrijving: 'WIL LOCATIEBEZOEK + INMETING. ' + (laatste?.omschrijving || '') });
    try { await fetch('/voortmanstukadoors-v3-preview/lead.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) }); } catch {}
    window.meet?.('afspraak_gevraagd', {});
    $('[data-afspraak-tekst]').innerHTML = '<b>Top, we nemen contact met je op.</b> We bellen je binnen 1 werkdag om een moment te plannen voor het locatiebezoek en de inmeting.';
    b.hidden = true;
  });

  toon(nu);
})();
