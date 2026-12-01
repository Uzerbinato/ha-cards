// air-card · qualità dell'aria di una stanza (CO₂, temperatura, umidità)
//   config: co2 (sensore ppm, obbligatorio), name, temperature, humidity, battery, hours (grafico, default 12)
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
const acFmt = (v, d = 0) => (v === null ? '–' : Number(v).toFixed(d).replace('.', ','));
const acThou = (v) => (v === null ? '–' : String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, "'"));

class AirCard extends HTMLElement {
  setConfig(c) { if (!c.co2) throw new Error('co2 richiesto'); this._c = Object.assign({ hours: 12 }, c); if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); }
  getCardSize() { return 3; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: 'auto' }; }
  connectedCallback() { this._t = setInterval(() => this._loadHist(true), 300000); }
  disconnectedCallback() { clearInterval(this._t); }
  set hass(h) {
    this._h = h; const c = this._c;
    if (!this._hist && !this._loading) this._loadHist();
    const v = acNum(h, c.co2), t = acNum(h, c.temperature), u = acNum(h, c.humidity), b = acNum(h, c.battery);
    if (v !== null && this._hist && this._hist.length && v !== this._hist[this._hist.length - 1][1]) this._hist.push([Date.now(), v]);
    const key = [v, t, u, b, this._hist ? this._hist.length : 0].join('|');
    if (key === this._key) return; this._key = key; this._render(v, t, u, b);
  }
  async _loadHist(force) {
    if (!this._h || (this._loading && !force)) return; this._loading = true;
    try {
      const start = new Date(Date.now() - this._c.hours * 3600e3).toISOString();
      const r = await this._h.callWS({ type: 'history/history_during_period', start_time: start, entity_ids: [this._c.co2], minimal_response: true, no_attributes: true });
      const a = r[this._c.co2] || [];
      this._hist = a.map((p) => [(p.lu || p.lc) * 1000, parseFloat(p.s)]).filter((p) => !isNaN(p[1]));
    } catch (e) { this._hist = []; }
    this._loading = false; this._key = null; if (this._h) this.hass = this._h;
  }
  _spark(now) {
    const W = 220, H = 92, pts = (this._hist || []).slice(), hrs = this._c.hours;
    const t0 = now - hrs * 3600e3; if (pts.length) pts.push([now, pts[pts.length - 1][1]]);
    const vmax = Math.max(1600, ...pts.map((p) => p[1])), vmin = 400;
    const x = (t) => ((Math.max(t, t0) - t0) / (now - t0)) * W, y = (v) => H - ((Math.min(Math.max(v, vmin), vmax) - vmin) / (vmax - vmin)) * H;
    const bands = AC_LEVELS.map((l, i) => { const lo = i ? AC_LEVELS[i - 1].max : vmin, hi = Math.min(l.max, vmax); return lo >= vmax ? '' : `<rect x="0" y="${y(hi)}" width="${W}" height="${y(lo) - y(hi)}" fill="${l.color}" opacity=".07"/>`; }).join('');
    const grid = [800, 1200, 1500].filter((g) => g < vmax).map((g) => `<line x1="0" x2="${W}" y1="${y(g)}" y2="${y(g)}" stroke="${acLevel(g).color}" stroke-opacity=".35" stroke-dasharray="3 4"/>`).join('');
    let line = '', area = '';
    if (pts.length > 1) {
      const d = pts.map((p, i) => (i ? ' H' + x(p[0]).toFixed(1) + ' V' + y(p[1]).toFixed(1) : 'M' + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1))).join('');
      line = `<path d="${d}" fill="none" stroke="url(#acg)" stroke-width="2.2" stroke-linejoin="round"/>`;
      area = `<path d="${d} V${H} H${x(pts[0][0]).toFixed(1)} Z" fill="url(#aca)"/>`;
    }
    const ticks = [];
    for (let k = hrs; k >= 0; k -= Math.max(1, Math.round(hrs / 4))) { const tt = now - k * 3600e3; ticks.push(`<text x="${x(tt)}" y="${H + 13}" text-anchor="${k === hrs ? 'start' : k === 0 ? 'end' : 'middle'}">${k === 0 ? 'ora' : new Date(tt).getHours() + ':00'}</text>`); }
    const stops = [[1600, '#f87171'], [1500, '#fb923c'], [1200, '#a3e635'], [800, '#34d399'], [400, '#34d399']].map(([v, col]) => `<stop offset="${((y(Math.min(v, vmax))) / H * 100).toFixed(1)}%" stop-color="${col}"/>`).join('');
    return `<svg viewBox="0 -2 ${W} ${H + 16}" preserveAspectRatio="none"><defs>
      <linearGradient id="acg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${H}">${stops}</linearGradient>
      <linearGradient id="aca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94a3b8" stop-opacity=".18"/><stop offset="1" stop-color="#94a3b8" stop-opacity="0"/></linearGradient></defs>
      ${bands}${grid}${area}${line}<g class="tk">${ticks.join('')}</g></svg>`;
  }
  _render(v, t, u, b) {
    const c = this._c, lv = v === null ? { label: 'Nessun dato', color: '#94a3b8' } : acLevel(v);
    const frac = v === null ? 0 : Math.min(1, Math.max(0, (v - 400) / 1200)), R = 46, C = 2 * Math.PI * R, arc = 0.75 * C;
    const vals = this._hist && this._hist.length ? this._hist.map((p) => p[1]) : [];
    const peak = vals.length ? Math.max(...vals) : null;
    this.shadowRoot.innerHTML = `<style>
      :host{display:block}
      ha-card{overflow:hidden;padding:14px 16px 14px;background:linear-gradient(160deg,rgba(255,255,255,.05),rgba(255,255,255,0) 40%),var(--ha-card-background,var(--card-background-color));}
      .hd{display:flex;justify-content:space-between;align-items:center;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--secondary-text-color)}
      .live{display:inline-flex;align-items:center;gap:6px;color:${lv.color};letter-spacing:.06em;font-weight:600}
      .dot{width:7px;height:7px;border-radius:50%;background:currentColor;box-shadow:0 0 8px currentColor}
      .body{display:flex;gap:14px;align-items:center;margin-top:8px}
      .ring{position:relative;flex:0 0 auto;width:118px;height:112px;cursor:pointer}
      .ring svg{width:118px;height:118px;transform:rotate(135deg)}
      .val{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-top:6px}
      .big{font-size:30px;font-weight:700;color:var(--primary-text-color);line-height:1;font-variant-numeric:tabular-nums}
      .unit{font-size:11px;color:var(--secondary-text-color);margin-top:3px;letter-spacing:.04em}
      .side{flex:1;min-width:0}
      .lab{font-size:15px;font-weight:600;color:${lv.color}}
      .peak{font-size:11px;color:var(--secondary-text-color);margin:2px 0 4px}
      .chart svg{width:100%;height:96px;display:block}
      .tk text{font-size:9px;fill:var(--secondary-text-color)}
      .row{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
      .kpi{background:rgba(148,163,184,.08);border:1px solid rgba(148,163,184,.12);border-radius:10px;padding:7px 10px;cursor:pointer}
      .kl{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--secondary-text-color)}
      .kv{font-size:16px;font-weight:600;color:var(--primary-text-color);margin-top:2px;font-variant-numeric:tabular-nums}
      .kv small{font-size:11px;font-weight:500;color:var(--secondary-text-color)}
    </style><ha-card>
      <div class="hd"><span>${acEsc(c.name || 'Aria')}</span><span class="live"><span class="dot"></span>CO₂</span></div>
      <div class="body">
        <div class="ring" data-e="${acEsc(c.co2)}"><svg viewBox="0 0 118 118">
          <circle cx="59" cy="59" r="${R}" fill="none" stroke="rgba(148,163,184,.14)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${arc} ${C}"/>
          <circle cx="59" cy="59" r="${R}" fill="none" stroke="${lv.color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${Math.max(0.01, frac * arc)} ${C}" style="filter:drop-shadow(0 0 6px ${lv.color}66);transition:stroke-dasharray .8s"/></svg>
          <div class="val"><div class="big">${acThou(v)}</div><div class="unit">ppm CO₂</div></div></div>
        <div class="side"><div class="lab">${acEsc(lv.label)}</div>
          <div class="peak">${peak !== null ? `Picco ultime ${c.hours} ore: ${acThou(peak)} ppm` : 'Andamento in arrivo'}</div>
          <div class="chart">${this._spark(Date.now())}</div></div>
      </div>
      <div class="row">
        ${c.temperature ? `<div class="kpi" data-e="${acEsc(c.temperature)}"><div class="kl">Temperatura</div><div class="kv">${acFmt(t, 1)}<small> °C</small></div></div>` : ''}
        ${c.humidity ? `<div class="kpi" data-e="${acEsc(c.humidity)}"><div class="kl">Umidità</div><div class="kv">${acFmt(u)}<small> %</small></div></div>` : ''}
        ${c.battery ? `<div class="kpi" data-e="${acEsc(c.battery)}"><div class="kl">Batteria</div><div class="kv">${acFmt(b)}<small> %</small></div></div>` : ''}
      </div></ha-card>`;
    this.shadowRoot.querySelectorAll('[data-e]').forEach((el) => el.addEventListener('click', () => this.dispatchEvent(new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: el.dataset.e } }))));
  }
}
if (!customElements.get('air-card')) customElements.define('air-card', AirCard);
(window.customCards = window.customCards || []).push({ type: 'air-card', name: 'Aria', description: 'Qualità dell\'aria: CO₂ con soglie, andamento, temperatura e umidità' });
