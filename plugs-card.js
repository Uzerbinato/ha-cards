// plugs-card — prese misurate: potenza in tempo reale, kWh di oggi, interruttore
// config: title, devices: [{ name, icon, power, energy, switch, protect }]
//   protect: true → per spegnere serve un secondo tocco di conferma (es. base del robot)
const PL_CSS = `
:host{display:block}
ha-card{padding:14px 14px 10px;border-radius:20px;color:#e6edf7;background:radial-gradient(120% 80% at 50% 0%,#18242b 0%,#0d1317 62%,#0a0f12 100%);border:1px solid rgba(140,200,255,.10)}
.hd{display:flex;justify-content:space-between;align-items:baseline;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#8fa3ad;margin:0 2px 8px}
.hd b{letter-spacing:.02em;text-transform:none;font-size:13px;color:#e6edf7;font-variant-numeric:tabular-nums}
.row{display:grid;grid-template-columns:30px 1fr auto auto 44px;align-items:center;gap:10px;padding:7px 4px;border-top:1px solid rgba(148,163,184,.08)}
.row:first-of-type{border-top:0}
.ic{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(148,163,184,.10);cursor:pointer}
.ic ha-icon{--mdc-icon-size:18px;color:#94a3b8}.row.act .ic{background:rgba(251,191,36,.15)}.row.act .ic ha-icon{color:#fbbf24}
.nm{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
.nm small{display:block;font-size:11px;font-weight:400;color:#8fa3ad}
.bar{height:3px;border-radius:2px;background:rgba(148,163,184,.12);margin-top:4px;overflow:hidden}.bar div{height:100%;border-radius:2px;background:#fbbf24}
.w{font-size:15px;font-weight:700;text-align:right;font-variant-numeric:tabular-nums;min-width:58px;cursor:pointer}.w small{font-size:11px;font-weight:500;color:#8fa3ad;margin-left:2px}
.row:not(.act) .w{color:#8fa3ad;font-weight:600}
.k{font-size:12px;color:#9fb3bd;text-align:right;font-variant-numeric:tabular-nums;min-width:62px}
.sw{all:unset;cursor:pointer;width:40px;height:22px;border-radius:999px;background:rgba(148,163,184,.25);position:relative;transition:background .2s}
.sw::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#e2e8f0;transition:left .2s}
.sw.on{background:#22c55e}.sw.on::after{left:21px}.sw.arm{background:#ef4444}.sw.na{opacity:.35;pointer-events:none}
`;
const plFmt = (v, d) => (v === null || isNaN(v) ? '–' : v.toFixed(d).replace('.', ','));
class PlugsCard extends HTMLElement {
  setConfig(c) { this._c = Object.assign({ title: 'Prese e apparecchi' }, c); if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); this._key = null; this._kwh = this._kwh || {}; }
  getCardSize() { return 1 + (this._c.devices || []).length; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: 'auto' }; }
  connectedCallback() { this._iv = setInterval(() => this._load(), 300000); }
  disconnectedCallback() { clearInterval(this._iv); }
  _n(id) { const s = id && this._h.states[id]; const v = s ? parseFloat(s.state) : NaN; return isNaN(v) ? null : v; }
  async _load() {
    const h = this._h; if (!h || this._busy) return; this._busy = true;
    try {
      const ids = this._c.devices.map((d) => d.energy).filter(Boolean); const t0 = new Date(); t0.setHours(0, 0, 0, 0);
      const r = await h.callWS({ type: 'recorder/statistics_during_period', start_time: t0.toISOString(), statistic_ids: ids, period: 'hour', types: ['change'] });
      const k = {}; ids.forEach((id) => { k[id] = (r[id] || []).reduce((a, x) => a + Math.max(0, x.change || 0), 0); }); this._kwh = k; this._key = null; this._render();
    } catch (e) { /* nessun dato */ }
    this._busy = false;
  }
  set hass(h) {
    this._h = h; if (!this._loaded) { this._loaded = true; this._load(); }
    const k = this._c.devices.map((d) => [this._h.states[d.power]?.state, this._h.states[d.switch]?.state].join(',')).join('|');
    if (k !== this._key) { this._key = k; this._render(); }
  }
  _more(id) { const e = new Event('hass-more-info', { bubbles: true, composed: true }); e.detail = { entityId: id }; this.dispatchEvent(e); }
  _render() {
    if (!this._h || !this.shadowRoot) return;
    const c = this._c, ds = c.devices || [];
    const rows = ds.map((d, i) => ({ d, i, w: this._n(d.power), on: d.switch ? this._h.states[d.switch]?.state : null, kwh: d.energy ? this._kwh[d.energy] : undefined }));
    const tot = rows.reduce((a, r) => a + (r.w || 0), 0), totK = rows.reduce((a, r) => a + (r.kwh || 0), 0);
    const mx = Math.max(100, ...rows.map((r) => r.w || 0));
    this.shadowRoot.innerHTML = `<style>${PL_CSS}</style><ha-card><div class="hd"><span>${c.title}</span><b>${tot >= 1000 ? plFmt(tot / 1000, 2) + ' kW' : Math.round(tot) + ' W'} · ${plFmt(totK, 2)} kWh oggi</b></div>
      ${rows.map(({ d, i, w, on, kwh }) => { const act = (w || 0) >= 5;
        return `<div class="row ${act ? 'act' : ''}"><div class="ic" data-m="${d.power}"><ha-icon icon="${d.icon || 'mdi:power-socket-eu'}"></ha-icon></div>
        <div class="nm" data-m="${d.power}">${d.name}<div class="bar"><div style="width:${act ? Math.max(3, (w / mx) * 100) : 0}%"></div></div></div>
        <div class="w" data-m="${d.power}">${w === null ? '–' : w >= 1000 ? plFmt(w / 1000, 2) + '<small>kW</small>' : Math.round(w) + '<small>W</small>'}</div>
        <div class="k">${kwh === undefined ? '–' : plFmt(kwh, kwh < 1 ? 2 : 1) + ' kWh'}</div>
        ${d.switch ? `<button class="sw ${on === 'on' ? 'on' : ''} ${on === undefined || on === 'unavailable' ? 'na' : ''}" data-i="${i}" title="${d.protect ? 'Protetta: tocca due volte per spegnere' : ''}"></button>` : '<span></span>'}</div>`; }).join('')}</ha-card>`;
    this.shadowRoot.querySelectorAll('[data-m]').forEach((el) => el.onclick = () => this._more(el.dataset.m));
    this.shadowRoot.querySelectorAll('.sw').forEach((b) => b.onclick = () => {
      const d = ds[+b.dataset.i], on = this._h.states[d.switch]?.state === 'on';
      if (on && d.protect && !b.classList.contains('arm')) { b.classList.add('arm'); setTimeout(() => b.classList.remove('arm'), 4000); return; }
      this._h.callService('switch', on ? 'turn_off' : 'turn_on', { entity_id: d.switch });
    });
  }
}
customElements.define('plugs-card', PlugsCard);
(window.customCards = window.customCards || []).push({ type: 'plugs-card', name: 'Prese e apparecchi', description: 'Prese misurate: potenza, kWh di oggi, interruttore' });
