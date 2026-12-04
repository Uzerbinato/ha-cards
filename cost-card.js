// cost-card · spesa per l'energia prelevata dalla rete: oggi e mese in corso
//   Prende il contatore di prelievo e il prezzo dalla configurazione Energia di Home Assistant
//   (energy/get_prefs) e i kWh dalle statistiche del recorder, quindi segue da sola i cambi di prezzo.
//   config: name (default 'Spesa energia'), price (€/kWh, facoltativo: sostituisce quello della configurazione Energia)
const CC_CSS = `
  :host{display:block}
  ha-card{overflow:hidden;padding:14px 16px 14px;height:100%;box-sizing:border-box;background:linear-gradient(160deg,rgba(255,255,255,.05),rgba(255,255,255,0) 40%),var(--ha-card-background,var(--card-background-color));}
  .hd{display:flex;justify-content:space-between;align-items:center;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--secondary-text-color)}
  .pr{letter-spacing:.04em;text-transform:none}
  .top{display:flex;gap:14px;align-items:stretch;margin-top:10px}
  .main{flex:1.1;min-width:0}
  .kl{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--secondary-text-color)}
  .big{font-size:34px;font-weight:700;line-height:1.05;color:var(--primary-text-color);font-variant-numeric:tabular-nums;margin-top:2px}
  .big i,.kv i{font-style:normal;font-size:.55em;font-weight:500;color:var(--secondary-text-color);margin-left:3px}
  .sub{font-size:11px;color:var(--secondary-text-color);margin-top:3px;font-variant-numeric:tabular-nums}
  .side{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
  .kpi{background:rgba(148,163,184,.08);border:1px solid rgba(148,163,184,.12);border-radius:10px;padding:6px 10px}
  .kv{font-size:17px;font-weight:600;color:var(--primary-text-color);margin-top:1px;font-variant-numeric:tabular-nums}
  .bars{display:flex;align-items:flex-end;gap:2px;height:30px;margin-top:10px}
  .bars div{flex:1;border-radius:2px 2px 0 0;background:linear-gradient(180deg,#fbbf24,#f59e0b88);min-height:2px}
  .bars div.f{background:rgba(148,163,184,.12)}
  .bars div.t{background:linear-gradient(180deg,#fde68a,#fbbf24);box-shadow:0 0 8px #fbbf2466}
  .ax{display:flex;justify-content:space-between;font-size:9px;color:var(--secondary-text-color);margin-top:3px}
  .ld{color:var(--secondary-text-color);font-size:13px;padding:14px 0}
`;
const ccEur = (v, d = 2) => (v === null || isNaN(v) ? '–' : (v < 0 ? '-' : '') + Math.abs(v).toFixed(d).split('.').map((s, i) => (i ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, "'"))).join(','));
const ccKwh = (v) => (v === null || isNaN(v) ? '–' : ccEur(v, v >= 100 ? 0 : 1));
const CC_MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];

class CostCard extends HTMLElement {
  setConfig(c) { this._c = Object.assign({ name: 'Spesa energia' }, c); if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); this._d = null; this._render(); }
  getCardSize() { return 2; }
  getGridOptions() { return { columns: 6, min_columns: 4, rows: 'auto' }; }
  connectedCallback() { this._iv = setInterval(() => this._load(), 600000); }
  disconnectedCallback() { clearInterval(this._iv); }
  set hass(h) { this._h = h; if (!this._d && !this._busy) this._load(); }
  async _load() {
    const h = this._h; if (!h || this._busy) return; this._busy = true;
    try {
      const prefs = await h.callWS({ type: 'energy/get_prefs' });
      const g = (prefs.energy_sources || []).find((s) => s.type === 'grid') || {};
      const imp = g.stat_energy_from || (g.flow_from && g.flow_from[0] && g.flow_from[0].stat_energy_from);
      let price = this._c.price != null ? Number(this._c.price) : g.number_energy_price;
      if (price == null && g.entity_energy_price && h.states[g.entity_energy_price]) price = parseFloat(h.states[g.entity_energy_price].state);
      if (!imp || price == null || isNaN(price)) throw new Error('Contatore o prezzo non impostati nella configurazione Energia');
      const now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth(), 1), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const r = await h.callWS({ type: 'recorder/statistics_during_period', start_time: m0.toISOString(), end_time: now.toISOString(), statistic_ids: [imp], period: 'day', types: ['change'] });
      const days = (r[imp] || []).map((p) => ({ t: typeof p.start === 'number' ? p.start : Date.parse(p.start), k: Math.max(0, p.change || 0) }));
      const today = days.filter((p) => p.t >= t0.getTime()).reduce((a, p) => a + p.k, 0);
      const month = days.reduce((a, p) => a + p.k, 0);
      const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const elapsed = (now - m0) / 864e5;
      this._d = { price, today, month, days, dim, fc: elapsed > 0.5 ? month / elapsed * dim : null, mese: CC_MESI[now.getMonth()] };
      this._err = null;
    } catch (e) { this._err = e.message || 'Dati non disponibili'; }
    this._busy = false; this._render();
  }
  _render() {
    if (!this.shadowRoot) return;
    const d = this._d, c = this._c;
    let body;
    if (!d) body = `<div class="ld">${this._err || 'Caricamento…'}</div>`;
    else {
      const p = d.price, byDay = {};
      d.days.forEach((x) => { byDay[new Date(x.t).getDate()] = x.k * p; });
      const td = new Date().getDate(), mx = Math.max(0.01, ...Object.values(byDay));
      let bars = '';
      for (let i = 1; i <= d.dim; i++) {
        const v = byDay[i];
        bars += i > td ? '<div class="f"></div>' : `<div class="${i === td ? 't' : ''}" style="height:${Math.max(6, (v || 0) / mx * 100)}%" title="${i}: ${ccEur(v || 0)} €"></div>`;
      }
      body = `<div class="top">
          <div class="main"><div class="kl">Oggi</div><div class="big">${ccEur(d.today * p)}<i>€</i></div><div class="sub">${ccKwh(d.today)} kWh dalla rete</div></div>
          <div class="side">
            <div class="kpi"><div class="kl">${d.mese}</div><div class="kv">${ccEur(d.month * p)}<i>€</i></div></div>
            <div class="kpi"><div class="kl">Previsione mese</div><div class="kv">${d.fc === null ? '–' : ccEur(d.fc * p, 0)}<i>€</i></div></div>
          </div></div>
        <div class="bars">${bars}</div><div class="ax"><span>1</span><span>${ccKwh(d.month)} kWh nel mese</span><span>${d.dim}</span></div>`;
    }
    this.shadowRoot.innerHTML = `<style>${CC_CSS}</style><ha-card><div class="hd"><span>${c.name}</span>${d ? `<span class="pr">${ccEur(d.price, 3)} €/kWh</span>` : ''}</div>${body}</ha-card>`;
  }
}
customElements.define('cost-card', CostCard);
(window.customCards = window.customCards || []).push({ type: 'cost-card', name: 'Spesa energia', description: 'Spesa per l\'energia prelevata dalla rete: oggi, mese in corso, previsione e barre giornaliere' });
