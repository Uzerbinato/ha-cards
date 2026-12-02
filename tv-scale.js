// tv-scale · pagine TV della dashboard ufficio (/dashboard-ufficio/tv…) a tutta larghezza e con testi più grandi
// Sulle pagine il cui percorso inizia con /dashboard-ufficio/tv: ingrandisce tutta la pagina (zoom) in modo che lo
// spazio utile sia circa TARGET px CSS, e toglie il limite di larghezza delle colonne, così le schede occupano tutto lo schermo.
// Sulle altre pagine non cambia nulla.
(() => {
  const PATH = /^\/dashboard-ufficio\/tv/;
  const TARGET = 1680;           // larghezza utile in px CSS dopo lo zoom: 4 colonne da ~400 px (sotto, la scheda meteo si stringe troppo)
  const ZMIN = 1, ZMAX = 1.8;
  const root = document.documentElement;
  let last = '';
  function apply() {
    const on = PATH.test(location.pathname);
    const z = on ? Math.min(ZMAX, Math.max(ZMIN, window.innerWidth / TARGET)) : 1;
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
})();
