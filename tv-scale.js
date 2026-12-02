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
