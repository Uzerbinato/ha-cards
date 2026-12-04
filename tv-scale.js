// tv-scale · pagine TV della dashboard ufficio (/dashboard-ufficio/tv…) a tutta larghezza e con testi più grandi
// Sulle pagine il cui percorso inizia con /dashboard-ufficio/tv: ingrandisce tutta la pagina (zoom) in modo che lo
// spazio utile sia circa TARGET px CSS, e toglie il limite di larghezza delle colonne, così le schede occupano tutto lo schermo.
// Sulle altre pagine non cambia nulla.
(() => {
  const PATH = /^\/dashboard-ufficio\/tv(?!-media)/;   // la pagina Musica (tv-media) resta com era
  const TARGET = 2300;           // pagine che devono stare tutte nello schermo (vista principale ecc.)
  const TARGET_SCROLL = { '/dashboard-ufficio/tv-clima': 1800 };   // pagine che si possono scorrere: testi più grandi
  const TGT = () => TARGET_SCROLL[location.pathname] || TARGET;           // larghezza utile in px CSS dopo lo zoom: 4 colonne da ~400 px (sotto, la scheda meteo si stringe troppo)
  const ZMIN = 0.3, ZMAX = 1.8;   // la TV ha una finestra di 960 px CSS: lo zoom è < 1 (rimpicciolisce) per avere 1800 px utili
  const root = document.documentElement;
  let last = '';
  function apply() {
    const on = PATH.test(location.pathname);
    const z = on ? Math.min(ZMAX, Math.max(ZMIN, window.innerWidth / TGT())) : 1;
    const key = on + '|' + z.toFixed(3);
    if (key === last) return; last = key;
    if (on) {
      root.style.zoom = z.toFixed(3);
      root.style.setProperty('--ha-view-sections-column-max-width', '100vw');
      root.style.setProperty('--ha-view-sections-column-min-width', '300px');
      root.style.setProperty('--ha-view-sections-column-gap', '20px');
    } else {
      root.style.zoom = '';
      ['--ha-view-sections-column-max-width', '--ha-view-sections-column-min-width', '--ha-view-sections-column-gap'].forEach((p) => root.style.removeProperty(p));
    }
  }
  ['pushState', 'replaceState'].forEach((f) => { const o = history[f]; history[f] = function () { const r = o.apply(this, arguments); setTimeout(apply, 0); return r; }; });
  window.addEventListener('popstate', apply);
  window.addEventListener('location-changed', apply);
  window.addEventListener('resize', () => { last = ''; apply(); });
  setInterval(apply, 2000);
  apply();
  // barra delle pagine e comandi rapidi per il telecomando a puntatore: compare in basso quando si muove il puntatore,
  // sparisce dopo qualche secondo di inattività. Clic sulle schede senza comandi propri: portano alla pagina collegata.
  const PAGES = [['tv', 'Casa', 'mdi:home'], ['tv-energia', 'Energia', 'mdi:lightning-bolt'], ['tv-clima', 'Clima', 'mdi:thermometer'], ['tv-camere', 'Camere', 'mdi:cctv'], ['tv-media', 'Musica', 'mdi:music']];
  const BASE = '/dashboard-ufficio/';
  const TV = 'media_player.ufficio_umberto_tv_umberto', WIIM = 'media_player.ufficio_umberto_wiim_umberto';
  const LINK = { 'cost-card': 'tv-energia', 'energy-hud-card': 'tv-energia', 'battery-card': 'tv-energia', 'air-card': 'tv-clima', 'heatpump-card': 'tv-clima', 'meteo-hero-card': 'tv-clima' };
  const go = (p) => { history.pushState(null, '', BASE + p); window.dispatchEvent(new CustomEvent('location-changed')); };
  const hass = () => { const ha = document.querySelector('home-assistant'); return ha && ha.hass; };
  let dock, hideT;
  function buildDock() {
    dock = document.createElement('div'); dock.id = 'tv-dock';
    dock.innerHTML = `<style>
      #tv-dock{position:fixed;left:50%;bottom:14px;transform:translate(-50%,24px);opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;z-index:9999;
        display:flex;gap:6px;align-items:center;padding:7px;border-radius:20px;background:rgba(10,15,19,.86);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
        border:1px solid rgba(140,200,255,.18);box-shadow:0 14px 40px rgba(0,0,0,.6);font-family:var(--primary-font-family,Roboto,sans-serif)}
      #tv-dock.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
      #tv-dock button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:62px;padding:7px 9px 6px;border-radius:14px;color:#cbd5e1;font-size:12px;font-weight:600;letter-spacing:.02em}
      #tv-dock button ha-icon{--mdc-icon-size:22px}
      #tv-dock button:hover{background:rgba(148,163,184,.16);color:#fff}
      #tv-dock button.cur{background:rgba(56,189,248,.18);color:#7dd3fc;box-shadow:inset 0 0 0 1px rgba(56,189,248,.45)}
      #tv-dock .sep{width:1px;align-self:stretch;margin:4px 3px;background:rgba(148,163,184,.25)}
      #tv-dock button.act{color:#fcd34d}#tv-dock button.off{color:#fca5a5}
    </style>` + PAGES.map(([p, l, i]) => `<button data-p="${p}"><ha-icon icon="${i}"></ha-icon>${l}</button>`).join('') +
      `<span class="sep"></span><button class="act" data-a="music"><ha-icon icon="mdi:play-pause"></ha-icon>Play/Pausa</button><button class="off" data-a="tv"><ha-icon icon="mdi:television-off"></ha-icon>Spegni TV</button>`;
    dock.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      if (b.dataset.p) go(b.dataset.p);
      else if (b.dataset.a === 'music') { const h = hass(); h && h.callService('media_player', 'media_play_pause', { entity_id: WIIM }); }
      else if (b.dataset.a === 'tv') { const h = hass(); if (h) { if (b.dataset.arm) { h.callService('media_player', 'turn_off', { entity_id: TV }); delete b.dataset.arm; b.lastChild.textContent = 'Spegni TV'; } else { b.dataset.arm = 1; b.lastChild.textContent = 'Conferma'; setTimeout(() => { delete b.dataset.arm; b.lastChild.textContent = 'Spegni TV'; }, 4000); } } }
      show();
    });
    document.body.appendChild(dock);
  }
  function show() {
    if (!PATH.test(location.pathname) && location.pathname !== BASE + 'tv-media') return;
    if (!dock) buildDock();
    const z = parseFloat(root.style.zoom) || 1; dock.style.zoom = (1 / z).toFixed(4);
    const cur = location.pathname.slice(BASE.length);
    dock.querySelectorAll('button[data-p]').forEach((b) => b.classList.toggle('cur', b.dataset.p === cur));
    dock.classList.add('on'); clearTimeout(hideT); hideT = setTimeout(() => dock.classList.remove('on'), 7000);
  }
  let lastMove = 0;
  window.addEventListener('mousemove', () => { const t = Date.now(); if (t - lastMove > 300) { lastMove = t; show(); } }, { passive: true });
  window.addEventListener('location-changed', () => { if (dock && dock.classList.contains('on')) setTimeout(show, 50); });
  // clic su una scheda senza comandi propri: apre la pagina collegata
  document.addEventListener('click', (e) => {
    if (!PATH.test(location.pathname)) return;
    const path = e.composedPath(); let tag = null;
    for (const el of path) {
      if (!el || !el.localName) continue;
      if (el.localName === 'button' || el.localName === 'a' || (el.dataset && Object.keys(el.dataset).length) || el.onclick || (el.classList && (el.classList.contains('row') || el.classList.contains('bn') || el.classList.contains('ink') || el.classList.contains('mi')))) return;
      if (LINK[el.localName]) { tag = el.localName; break; }
    }
    if (!tag) return;
    const target = LINK[tag]; if (BASE + target === location.pathname) return;
    go(target);
  }, true);
  // testi più grandi nelle schede della vista principale della TV, senza cambiare dimensioni e posizione delle schede:
  // un foglio di stile aggiunto (adoptedStyleSheets) allo shadow DOM di ogni scheda, che resta anche quando la scheda si ridisegna
  const BIG_PATH = '/dashboard-ufficio/tv';
  const BIG = {
    'meteo-hero-card': `.stx{font-size:.98em;padding:2px 10px}.rm span{font-size:.86em}.rm i{font-size:.9em}.day{font-size:.92em}.day span{font-size:.95em}.mm{font-size:1em}.cond{font-size:1.08em}.chip{font-size:1em;padding:3px 10px}.mtr .ml{font-size:.95em}.sub{font-size:1.1em}`,
    'house-alerts-card': `.t{font-size:17px}.s{font-size:15px}ha-card{padding:4px 14px}`,
    'energy-hud-card': `.ttl{font-size:17px}.live{font-size:15px}.k{font-size:15px}.v small{font-size:13px}`,
    'battery-card': `.w{font-size:15px}span{font-size:14px}`,
    'air-card': `ha-card{padding:11px 16px 11px}.hd{font-size:15px}.lab{font-size:22px}.mini{margin-top:6px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.mi{flex-direction:column;align-items:flex-start;gap:0;border:0;padding:4px 10px;border-radius:10px;background:rgba(148,163,184,.08);font-size:14px}.mi:last-child{padding-bottom:4px}.mi b{font-size:24px}.mi small{font-size:14px}.unit{font-size:14px}`,
    'net-card': `ha-card{padding:12px 16px 13px}.name{font-size:21px}.sub{font-size:16px;margin-top:0}.pill{font-size:15px;margin-top:5px;padding:3px 11px}.g{margin-top:9px}.bn{padding:6px 6px 7px}.bn .bv{font-size:44px!important;line-height:1}.bn .bl{font-size:16px;margin-top:2px}.row{font-size:16px;margin-top:8px}`,
    'host-card': `ha-card{padding:12px 16px 13px}.name{font-size:21px}.sub{font-size:16px;margin-top:0}.pill{font-size:15px;margin-top:5px;padding:3px 11px}.tg{margin-top:9px}.bn{padding:6px 4px 7px}.bn .bv{font-size:44px;line-height:1}.bn .bl{font-size:16px;margin-top:2px}.foot{margin-top:9px}.k{padding:5px 10px}.k span{font-size:15px}.k b{font-size:18px}`,
    'cost-card': `ha-card{padding:11px 16px 11px}.hd{font-size:15px}.pr{font-size:15px}.top{margin-top:4px}.kl{font-size:14px}.big{font-size:46px;line-height:1}.sub{font-size:15px;margin-top:2px}.kpi{padding:3px 10px}.kv{font-size:24px;line-height:1.1}.side{gap:5px}`,
    'waste-card': `.hd{margin-bottom:6px}.k{font-size:22px;letter-spacing:1.2px}.wh{font-size:22px}.wh ha-icon{--mdc-icon-size:20px}.bn{padding:8px 16px 9px}.bn .rc{font-size:17px}.bn .sb{font-size:21px}.wk{margin-top:8px;padding-top:7px}.d{padding:5px 3px;gap:2px}.d .g{font-size:21px}.d .n{font-size:27px}.d .t{font-size:18px}.d .x{font-size:20px;padding:2px 0}`,
    'heatpump-card': `ha-card{padding:11px 16px 12px}.hd{font-size:17px;margin-bottom:5px}.big{font-size:30px}.big small{font-size:18px}.sub{font-size:18px}.ch{margin-top:5px}.ch span{font-size:16px}.cs{margin-top:8px}.c{padding:7px 11px 8px}.cn{font-size:17px}.off{font-size:15px}.cv b{font-size:26px}.cv b.s{font-size:19px}.cv span{font-size:15px}.tank{margin-top:7px;padding:7px 12px}.tt b{font-size:28px}.tt small{font-size:17px}.tt div{font-size:17px}`,
    'printer-card': `ha-card{padding:12px 16px 12px}.name{font-size:20px}.pill{font-size:15px}.cmp .inks{margin-top:5px}.ink{gap:2px}.pct{font-size:20px}.cmp .iname{font-size:15px}.cmp .cart{height:36px}`,
    'receiver-card': `.hd{font-size:15px;margin-bottom:6px}.ampw{margin-bottom:6px}.badge{font-size:14px}.t{font-size:23px;margin-top:3px}.a{font-size:16px}.pg{margin-top:7px}.tr{margin:7px 0 2px}.vl{margin-top:6px}.pt{font-size:14px}.sv{font-size:15px}.sv b{font-size:17px}.lb{font-size:14px;margin:8px 0 4px}.src button{font-size:14px;padding:5px 4px}.grp span{font-size:13px}.grp button{font-size:15px}.modes button{font-size:15px}`,
    'vacuum-card': `ha-card{padding:10px 16px}.nm{font-size:14px;letter-spacing:1.6px}.big{font-size:25px;line-height:1.1}.sub{font-size:15px}.flt{font-size:14px;line-height:1.25;margin-top:4px;padding:3px 10px}.flt button{font-size:13px}.nx{font-size:14px}.bt{font-size:14px;margin-top:4px}.vc button{font-size:14px;padding:4px 12px}.vc ha-icon{--mdc-icon-size:17px}`
  };
  const SHEETS = {};
  const sheet = (t) => { if (!SHEETS[t]) { SHEETS[t] = new CSSStyleSheet(); SHEETS[t].replaceSync(BIG[t]); } return SHEETS[t]; };
  function walk(n, fn) { if (!n) return; if (n.nodeType === 1 && BIG[n.localName]) fn(n); if (n.shadowRoot) walk(n.shadowRoot, fn); for (const c of n.children || []) walk(c, fn); }
  let applied = false;
  function big() {
    const on = location.pathname === BIG_PATH;
    if (!on && !applied) return; applied = on;
    walk(document.body, (el) => {
      const sr = el.shadowRoot; if (!sr) return;
      const sh = sheet(el.localName), has = sr.adoptedStyleSheets.includes(sh);
      if (on && !has) sr.adoptedStyleSheets = [...sr.adoptedStyleSheets, sh];
      else if (!on && has) sr.adoptedStyleSheets = sr.adoptedStyleSheets.filter((x) => x !== sh);
    });
  }
  setInterval(big, 1500);
  // report della finestra sul TV (Android), per tarare lo zoom: scrive input_text.tv_viewport
  let rep = 0;
  setInterval(() => {
    if (rep > 3 || !PATH.test(location.pathname) || !/Android/i.test(navigator.userAgent)) return;
    const ha = document.querySelector('home-assistant'); const h = ha && ha.hass; if (!h) return;
    rep++;
    const v = innerWidth + 'x' + innerHeight + ' dpr' + devicePixelRatio + ' sw' + screen.width + ' vv' + (window.visualViewport ? Math.round(visualViewport.width) + '@' + visualViewport.scale : '-');
    h.callService('input_text', 'set_value', { entity_id: 'input_text.tv_viewport', value: v.slice(0, 100) }).catch(() => {});
  }, 5000);
})();
