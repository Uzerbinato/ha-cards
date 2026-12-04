// air-card · qualità dell'aria di una stanza (CO₂, temperatura, umidità)
//   config: co2 (sensore ppm, obbligatorio), name, temperature, humidity, battery
//   mode: 'compact' (anello e valori, senza grafico) · 'card' (default: anello + grafico ultime `hours` ore)
//         'day' (grafico grande della giornata, da mezzanotte a ora) · 'week' (ultimi 7 giorni: media oraria, fascia min–max, picco e media per giorno)
//   soglie: <800 ottima · <1200 buona · <1500 aprire la finestra · oltre cambiare aria subito
const AC_LEVELS = [
  { max: 800, label: 'Aria ottima', color: '#34d399' },
  { max: 1200, label: 'Aria buona', color: '#a3e635' },
  { max: 1500, label: 'Aprire la finestra', color: '#fb923c' },
  { max: Infinity, label: 'Cambiare aria subito', color: '#f87171' },
];
const acLevel = (v) => AC_LEVELS.find((l) => v < l.max) || AC_LEVELS[3];
const acEsc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const acNum = (h, id) => { const s = id && h.states[id]; const v = s ? parseFloat(s.state) : NaN; return isNaN(v) ? null : v; };
const acFmt = (v, d = 0) => (v === null || v === undefined || isNaN(v) ? '–' : Number(v).toFixed(d).replace('.', ','));
const acThou = (v) => (v === null || v === undefined || isNaN(v) ? '–' : String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "'"));
const AC_GG = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
// curva morbida monotona (Fritsch-Carlson): passa per i punti senza sbalzi oltre i valori misurati
const acSmooth = (P, start) => {
  const n = P.length; if (!n) return ''; const f = (v) => v.toFixed(1);
  let d = (start === false ? 'L' : 'M') + f(P[0][0]) + ' ' + f(P[0][1]); if (n === 1) return d;
  const dx = [], m = [], t = new Array(n);
  for (let i = 0; i < n - 1; i++) { dx[i] = P[i + 1][0] - P[i][0]; m[i] = dx[i] ? (P[i + 1][1] - P[i][1]) / dx[i] : 0; }
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += ' C' + f(P[i][0] + h) + ' ' + f(P[i][1] + h * t[i]) + ' ' + f(P[i + 1][0] - h) + ' ' + f(P[i + 1][1] - h * t[i + 1]) + ' ' + f(P[i + 1][0]) + ' ' + f(P[i + 1][1]); }
  return d;
};
// riduce i punti a una media per intervallo (le letture arrivano a gradini: la curva va tracciata sulle medie)
const acBin = (pts, t0, t1, nb) => { const w = (t1 - t0) / nb, b = []; for (let i = 0; i < nb; i++) b.push([0, 0]); pts.forEach((p) => { const k = Math.floor((p[0] - t0) / w); if (k >= 0 && k < nb) { b[k][0] += p[1]; b[k][1]++; } }); const out = []; b.forEach((x, i) => { if (x[1]) out.push([t0 + (i + 0.5) * w, x[0] / x[1]]); }); return out; };

const AC_CSS = `
  :host{display:block}
  ha-card{overflow:hidden;padding:14px 16px 14px;background:linear-gradient(160deg,rgba(255,255,255,.05),rgba(255,255,255,0) 40%),var(--ha-card-background,var(--card-background-color));}
  .hd{display:flex;justify-content:space-between;align-items:center;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--secondary-text-color)}
  .live{display:inline-flex;align-items:center;gap:6px;letter-spacing:.06em;font-weight:600}
  .dot{width:7px;height:7px;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor}
  .ring{position:relative;flex:0 0 auto;cursor:pointer}
  .ring svg{transform:rotate(135deg);display:block}
  .val{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-top:6px}
  .big{font-weight:700;color:var(--primary-text-color);line-height:1;font-variant-numeric:tabular-nums}
  .unit{font-size:11px;color:var(--secondary-text-color);margin-top:3px;letter-spacing:.04em}
  .lab{font-size:15px;font-weight:600}
  .peak{font-size:11px;color:var(--secondary-text-color);margin:2px 0 4px}
  .chart svg{width:100%;display:block}
  .tk text{font-size:9px;fill:var(--secondary-text-color)}
  .gl text{font-size:9px;fill:var(--secondary-text-color)}
  .row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
  .kpi{background:rgba(148,163,184,.08);border:1px solid rgba(148,163,184,.12);border-radius:10px;padding:7px 10px;cursor:pointer}
  .kl{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--secondary-text-color)}
  .kv{font-size:16px;font-weight:600;color:var(--primary-text-color);margin-top:2px;font-variant-numeric:tabular-nums}
  .kv small{font-size:11px;font-weight:500;color:var(--secondary-text-color)}
  .mini{margin-top:6px;display:flex;flex-direction:column;gap:3px}
  .mi{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:12px;color:var(--secondary-text-color);border-bottom:1px solid rgba(148,163,184,.10);padding-bottom:3px;cursor:pointer}
  .mi:last-child{border-bottom:0;padding-bottom:0}
  .mi span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .mi b{white-space:nowrap;flex:none;font-size:15px;font-weight:600;color:var(--primary-text-color);font-variant-numeric:tabular-nums}
  .mi small{font-size:11px;font-weight:500;color:var(--secondary-text-color)}
  .leg{display:flex;gap:14px;flex-wrap:wrap;font-size:11px;color:var(--secondary-text-color);margin-top:8px}
  .leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
`;

class AirCard extends HTMLElement {
  setConfig(c) { if (!c.co2) throw new Error('co2 richiesto'); this._c = Object.assign({ hours: 12, mode: 'card' }, c); this._data = null; if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); }
  getCardSize() { return { compact: 2, card: 3, day: 5, week: 6 }[this._c.mode] || 3; }
  getGridOptions() { return ['day', 'week'].includes(this._c.mode) ? { columns: 'full', rows: 'auto' } : { columns: 12, min_columns: 6, rows: 'auto' }; }
  connectedCallback() { this._t = setInterval(() => this._load(true), this._c && this._c.mode === 'week' ? 1800000 : 300000); }
  disconnectedCallback() { clearInterval(this._t); }
  set hass(h) {
    this._h = h; const c = this._c;
    if (c.mode !== 'compact' && !this._data && !this._loading) this._load();
    const v = acNum(h, c.co2), t = acNum(h, c.temperature), u = acNum(h, c.humidity), b = acNum(h, c.battery);
    if (v !== null && c.mode !== 'week' && this._data && this._data.pts && this._data.pts.length && v !== this._data.pts[this._data.pts.length - 1][1]) this._data.pts.push([Date.now(), v]);
    const key = [v, t, u, b, this._data ? (this._data.pts || this._data.stats || []).length : 0].join('|');
    if (key === this._key) return; this._key = key; this._render(v, t, u, b);
  }
  _range() {
    const now = Date.now(), c = this._c;
    if (c.mode === 'day') { const d = new Date(); d.setHours(0, 0, 0, 0); return [d.getTime(), Math.max(now, d.getTime() + 3600e3)]; }
    if (c.mode === 'week') { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6); return [d.getTime(), now]; }
    return [now - c.hours * 3600e3, now];
  }
  async _load(force) {
    if (!this._h || (this._loading && !force)) return; this._loading = true; const c = this._c, [t0] = this._range();
    try {
      if (c.mode === 'week') {
        const r = await this._h.callWS({ type: 'recorder/statistics_during_period', start_time: new Date(t0).toISOString(), statistic_ids: [c.co2], period: 'hour', types: ['mean', 'min', 'max'] });
        const a = (r[c.co2] || []).map((p) => ({ t: typeof p.start === 'number' ? p.start : Date.parse(p.start), mean: p.mean, min: p.min, max: p.max })).filter((p) => p.mean != null);
        this._data = { stats: a };
      } else {
        const r = await this._h.callWS({ type: 'history/history_during_period', start_time: new Date(t0).toISOString(), entity_ids: [c.co2], minimal_response: true, no_attributes: true });
        const a = r[c.co2] || [];
        this._data = { pts: a.map((p) => [(p.lu || p.lc) * 1000, parseFloat(p.s)]).filter((p) => !isNaN(p[1])) };
      }
    } catch (e) { this._data = { pts: [], stats: [] }; }
    this._loading = false; this._key = null; if (this._h) this.hass = this._h;
  }
  _ring(v, size) {
    const lv = v === null ? { color: '#94a3b8' } : acLevel(v), frac = v === null ? 0 : Math.min(1, Math.max(0, (v - 400) / 1200));
    const R = size * 0.39, C = 2 * Math.PI * R, arc = 0.75 * C, sw = Math.max(7, size * 0.076), cx = size / 2;
    return `<div class="ring" data-e="${acEsc(this._c.co2)}" style="width:${size}px;height:${size * 0.95}px"><svg viewBox="0 0 ${size} ${size}" style="width:${size}px;height:${size}px">
      <circle cx="${cx}" cy="${cx}" r="${R}" fill="none" stroke="rgba(148,163,184,.14)" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${arc} ${C}"/>
      <circle cx="${cx}" cy="${cx}" r="${R}" fill="none" stroke="${lv.color}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${Math.max(0.01, frac * arc)} ${C}" style="filter:drop-shadow(0 0 6px ${lv.color}66);transition:stroke-dasharray .8s"/></svg>
      <div class="val"><div class="big" style="font-size:${Math.round(size * 0.25)}px">${acThou(v)}</div><div class="unit">ppm CO₂</div></div></div>`;
  }
  // elenco compatto (modo compact): una riga per valore, sta anche a mezza larghezza
  _mini(t, u, b) {
    const c = this._c, r = (e, l, v) => `<div class="mi" data-e="${acEsc(e)}"><span>${l}</span><b>${v}</b></div>`;
    return `<div class="mini">${c.temperature ? r(c.temperature, 'Temperatura', acFmt(t, 1) + '<small> °C</small>') : ''}${c.humidity ? r(c.humidity, 'Umidità', acFmt(u) + '<small> %</small>') : ''}${c.battery ? r(c.battery, 'Batteria', acFmt(b) + '<small> %</small>') : ''}</div>`;
  }
  _kpis(t, u, b) {
    const c = this._c;
    return `<div class="row">
      ${c.temperature ? `<div class="kpi" data-e="${acEsc(c.temperature)}"><div class="kl">Temperatura</div><div class="kv">${acFmt(t, 1)}<small> °C</small></div></div>` : ''}
      ${c.humidity ? `<div class="kpi" data-e="${acEsc(c.humidity)}"><div class="kl">Umidità</div><div class="kv">${acFmt(u)}<small> %</small></div></div>` : ''}
      ${c.battery ? `<div class="kpi" data-e="${acEsc(c.battery)}"><div class="kl">Batteria</div><div class="kv">${acFmt(b)}<small> %</small></div></div>` : ''}</div>`;
  }
  // scala verticale e fasce di soglia comuni ai grafici
  _frame(W, H, vmax, padL) {
    const vmin = 400, y = (v) => H - ((Math.min(Math.max(v, vmin), vmax) - vmin) / (vmax - vmin)) * H;
    const bands = AC_LEVELS.map((l, i) => { const lo = i ? AC_LEVELS[i - 1].max : vmin, hi = Math.min(l.max, vmax); return lo >= vmax ? '' : `<rect x="${padL}" y="${y(hi)}" width="${W - padL}" height="${y(lo) - y(hi)}" fill="${l.color}" opacity=".07"/>`; }).join('');
    const grid = [800, 1200, 1500].filter((g) => g < vmax).map((g) => `<line x1="${padL}" x2="${W}" y1="${y(g)}" y2="${y(g)}" stroke="${acLevel(g).color}" stroke-opacity=".4" stroke-dasharray="3 4"/>${padL ? `<text x="${padL - 6}" y="${y(g) + 3}" text-anchor="end">${acThou(g)}</text>` : ''}`).join('');
    const stops = [[1600, '#f87171'], [1500, '#fb923c'], [1200, '#a3e635'], [800, '#34d399'], [400, '#34d399']].map(([v, col]) => `<stop offset="${(y(Math.min(v, vmax)) / H * 100).toFixed(1)}%" stop-color="${col}"/>`).join('');
    const defs = `<linearGradient id="acg${this._c.mode}" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}">${stops}</linearGradient>
      <linearGradient id="aca${this._c.mode}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94a3b8" stop-opacity=".2"/><stop offset="1" stop-color="#94a3b8" stop-opacity="0"/></linearGradient>`;
    return { y, bands, grid, defs };
  }
  _lineChart(W, H, padL, hourStep) {
    const [t0, t1] = this._range(), now = Date.now(), pts = ((this._data && this._data.pts) || []).slice(), m = this._c.mode;
    if (pts.length) pts.push([now, pts[pts.length - 1][1]]);
    const vmax = Math.max(1600, ...pts.map((p) => p[1])), f = this._frame(W, H, vmax, padL);
    const x = (t) => padL + ((Math.min(Math.max(t, t0), t1) - t0) / (t1 - t0)) * (W - padL);
    let line = '', area = '';
    if (pts.length > 1) {
      // media ogni 10 minuti (giornata) o ogni 5 minuti (scheda piccola), poi curva morbida fino al valore attuale
      const span = Math.max(1, Math.min(now, t1) - t0), nb = Math.max(4, Math.round(span / (m === 'day' ? 600e3 : 300e3)));
      const bins = acBin(pts, t0, Math.min(now, t1), nb); bins.push([now, pts[pts.length - 1][1]]);
      const P = bins.map((p) => [x(p[0]), f.y(p[1])]);
      const d = acSmooth(P);
      line = `<path d="${d}" fill="none" stroke="url(#acg${m})" stroke-width="2.2" stroke-linejoin="round"/>`;
      area = `<path d="${d} V${H} H${P[0][0].toFixed(1)} Z" fill="url(#aca${m})"/>`;
    }
    const ticks = [];
    if (m === 'day') { for (let hh = 0; hh <= 24; hh += hourStep) { const tt = t0 + hh * 3600e3; if (tt > t1 + 1) break; ticks.push(`<text x="${x(tt)}" y="${H + 14}" text-anchor="${hh === 0 ? 'start' : 'middle'}">${hh}:00</text><line x1="${x(tt)}" x2="${x(tt)}" y1="0" y2="${H}" stroke="rgba(148,163,184,.08)"/>`); } }
    else { const hrs = this._c.hours; for (let k = hrs; k >= 0; k -= Math.max(1, Math.round(hrs / 4))) { const tt = now - k * 3600e3; ticks.push(`<text x="${x(tt)}" y="${H + 13}" text-anchor="${k === hrs ? 'start' : k === 0 ? 'end' : 'middle'}">${k === 0 ? 'ora' : new Date(tt).getHours() + ':00'}</text>`); } }
    const nowMark = m === 'day' ? `<line x1="${x(now)}" x2="${x(now)}" y1="0" y2="${H}" stroke="rgba(226,232,240,.35)" stroke-dasharray="2 3"/>` : '';
    return `<svg viewBox="0 -4 ${W} ${H + 20}" preserveAspectRatio="none" style="height:${H + 22}px"><defs>${f.defs}</defs>${f.bands}<g class="gl">${f.grid}</g>${area}${line}${nowMark}<g class="tk">${ticks.join('')}</g></svg>`;
  }
  _weekChart(W, H, padL) {
    const [t0, t1] = this._range(), st = (this._data && this._data.stats) || [];
    const vmax = Math.max(1600, ...st.map((p) => p.max || 0)), f = this._frame(W, H, vmax, padL);
    const x = (t) => padL + ((t - t0) / (t1 - t0)) * (W - padL);
    let band = '', line = '';
    if (st.length > 1) {
      const hi = st.map((p) => [x(p.t + 18e5), f.y(p.max)]), lo = st.map((p) => [x(p.t + 18e5), f.y(p.min)]).reverse(), me = st.map((p) => [x(p.t + 18e5), f.y(p.mean)]);
      band = `<path d="${acSmooth(hi)} ${acSmooth(lo, false)} Z" fill="#94a3b8" opacity=".16"/>`;
      line = `<path d="${acSmooth(me)}" fill="none" stroke="url(#acgweek)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d0 = t0 + i * 864e5, dd = new Date(d0);
      days.push(`<line x1="${x(d0)}" x2="${x(d0)}" y1="0" y2="${H}" stroke="rgba(148,163,184,.12)"/><text x="${x(d0 + 432e5)}" y="${H + 14}" text-anchor="middle">${AC_GG[dd.getDay()]} ${dd.getDate()}</text>`);
    }
    return `<svg viewBox="0 -4 ${W} ${H + 20}" preserveAspectRatio="none" style="height:${H + 22}px"><defs>${f.defs}</defs>${f.bands}<g class="gl">${f.grid}</g>${band}${line}<g class="tk">${days.join('')}</g></svg>`;
  }
  _dayTable() {
    const [t0] = this._range(), st = (this._data && this._data.stats) || [], out = [];
    for (let i = 0; i < 7; i++) {
      const d0 = t0 + i * 864e5, d1 = d0 + 864e5, s = st.filter((p) => p.t >= d0 && p.t < d1), dd = new Date(d0);
      const peak = s.length ? Math.max(...s.map((p) => p.max)) : null, mean = s.length ? s.reduce((a, p) => a + p.mean, 0) / s.length : null;
      const over = s.filter((p) => p.mean >= 1200).length, col = peak === null ? '#94a3b8' : acLevel(peak).color;
      out.push(`<div class="dy"><div class="dn">${AC_GG[dd.getDay()]} ${dd.getDate()}</div><div class="dp" style="color:${col}">${acThou(peak)}</div><div class="dl">picco ppm</div><div class="dm">media ${acThou(mean)}</div><div class="do">${over ? over + ' h sopra 1\'200' : s.length ? 'sempre sotto 1\'200' : 'nessun dato'}</div></div>`);
    }
    return out.join('');
  }
  _render(v, t, u, b) {
    const c = this._c, m = c.mode, lv = v === null ? { label: 'Nessun dato', color: '#94a3b8' } : acLevel(v);
    const pts = (this._data && this._data.pts) || [], vals = pts.map((p) => p[1]);
    const peak = vals.length ? Math.max(...vals) : null, mean = vals.length ? vals.reduce((a, x) => a + x, 0) / vals.length : null;
    let body = '';
    if (m === 'compact') {
      body = `<div style="display:flex;gap:14px;align-items:center;margin-top:6px">${this._ring(v, 92)}<div style="flex:1;min-width:0"><div class="lab" style="color:${lv.color}">${acEsc(lv.label)}</div>${this._mini(t, u, b)}</div></div>`;
    } else if (m === 'day') {
      body = `<div style="display:flex;gap:18px;align-items:center;margin-top:8px">${this._ring(v, 132)}
        <div style="flex:1;min-width:0"><div class="lab" style="color:${lv.color};font-size:18px">${acEsc(lv.label)}</div>
        <div class="peak" style="font-size:12px">Oggi: picco ${acThou(peak)} ppm · media ${acThou(mean)} ppm</div>
        <div class="chart">${this._lineChart(900, 170, 34, 2)}</div></div></div>
        <div class="leg">${AC_LEVELS.map((l, i) => `<span><i style="background:${l.color}"></i>${l.label}${i < 3 ? ' (<' + acThou(l.max) + ')' : ' (oltre 1\'500)'}</span>`).join('')}</div>`;
    } else if (m === 'week') {
      body = `<style>.days{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin-top:12px}.dy{background:rgba(148,163,184,.07);border:1px solid rgba(148,163,184,.12);border-radius:10px;padding:8px 10px}.dn{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--secondary-text-color)}.dp{font-size:20px;font-weight:700;margin-top:2px;font-variant-numeric:tabular-nums}.dl{font-size:10px;color:var(--secondary-text-color)}.dm{font-size:12px;color:var(--primary-text-color);margin-top:4px}.do{font-size:11px;color:var(--secondary-text-color)}</style>
        <div class="chart" style="margin-top:8px">${this._weekChart(1000, 150, 34)}</div>
        <div class="leg"><span><i style="background:linear-gradient(90deg,#34d399,#a3e635,#fb923c)"></i>media oraria</span><span><i style="background:rgba(148,163,184,.35)"></i>minimo–massimo dell'ora</span></div>
        <div class="days">${this._dayTable()}</div>`;
    } else {
      body = `<div style="display:flex;gap:14px;align-items:center;margin-top:8px">${this._ring(v, 118)}
        <div style="flex:1;min-width:0"><div class="lab" style="color:${lv.color}">${acEsc(lv.label)}</div>
        <div class="peak">${peak !== null ? `Picco ultime ${c.hours} ore: ${acThou(peak)} ppm` : 'Andamento in arrivo'}</div>
        <div class="chart">${this._lineChart(220, 92, 0)}</div></div></div>${this._kpis(t, u, b)}`;
    }
    const title = c.name || (m === 'week' ? 'Aria · ultimi 7 giorni' : m === 'day' ? 'Aria · oggi' : 'Aria');
    this.shadowRoot.innerHTML = `<style>${AC_CSS}</style><ha-card>
      <div class="hd"><span>${acEsc(title)}</span><span class="live" style="color:${lv.color}"><span class="dot"></span>CO₂ ${m === 'week' ? '' : acThou(v)}</span></div>
      ${body}${m === 'day' ? this._kpis(t, u, b) : ''}</ha-card>`;
    this.shadowRoot.querySelectorAll('[data-e]').forEach((el) => el.addEventListener('click', () => this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: el.dataset.e } }))));
  }
}
if (!customElements.get('air-card')) customElements.define('air-card', AirCard);
(window.customCards = window.customCards || []).push({ type: 'air-card', name: 'Aria', description: 'Qualità dell\'aria: CO₂ con soglie; modi compact, card, day (giornata) e week (7 giorni)' });
