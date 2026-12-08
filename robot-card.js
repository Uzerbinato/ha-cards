// robot-card — scheda completa per robot aspirapolvere/lavapavimenti Xiaomi (integrazione Xiaomi Home, entità *_p_x_y / *_a_x_y)
// config: entity (vacuum.*), prefix (es. xiaomi_de_1144269980_d102gl), name, subtitle, image (foto vera, vista dall'alto),
//         rooms: [{ id, name, icon }] (facoltativo), fault_map, water_count, water_capacity, water_refill (avviso acqua pulita)
const RC_CSS = `
:host{display:block}
ha-card{position:relative;overflow:hidden;padding:16px 16px 14px;border-radius:22px;color:#e6edf7;
  background:radial-gradient(120% 80% at 50% 0%,#1a2630 0%,#0e151a 60%,#0a0f12 100%);border:1px solid rgba(140,200,255,.10)}
ha-card.run{border-color:rgba(251,191,36,.35)}
.hd{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.nm{font-size:19px;font-weight:700;letter-spacing:.01em}.sb{font-size:12.5px;color:#9fb3bd;margin-top:2px}
.chips{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:600;background:rgba(148,163,184,.12);color:#e2e8f0;white-space:nowrap}
.chip i{width:7px;height:7px;border-radius:50%;display:inline-block}.chip ha-icon{--mdc-icon-size:15px}
.hero{position:relative;width:184px;height:184px;margin:10px auto 6px}
.hero svg{position:absolute;inset:0;width:100%;height:100%}
.ph{position:absolute;inset:22px;border-radius:50%;background:#e9edf0 center/112% no-repeat;box-shadow:0 14px 30px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.25)}
.ph.off{filter:grayscale(.4) brightness(.85)}
.dock{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);width:96px;height:7px;border-radius:4px;background:rgba(148,163,184,.25)}
@keyframes rcspin{to{transform:rotate(360deg)}}@keyframes rcblink{50%{opacity:.35}}
.panel{margin:8px 0 2px;padding:10px 12px;border-radius:14px;background:rgba(251,146,60,.10);border:1px solid rgba(251,146,60,.28)}
.panel .r1{display:flex;justify-content:space-between;align-items:center;font-size:13.5px;font-weight:600;color:#fdba74}
.panel .r1 ha-icon{--mdc-icon-size:17px;margin-right:6px}
.pb{height:5px;border-radius:3px;background:rgba(148,163,184,.18);margin:8px 0 5px;overflow:hidden}.pb div{height:100%;background:#fb923c;border-radius:3px}
.panel .r2{display:flex;justify-content:space-between;font-size:11px;color:#9fb3bd}
.panel button{all:unset;cursor:pointer;display:block;text-align:center;margin-top:8px;padding:7px;border-radius:10px;background:rgba(15,23,42,.6);color:#fdba74;font-size:13px;font-weight:600}
.al{display:flex;align-items:center;gap:8px;margin-top:8px;padding:7px 11px;border-radius:12px;font-size:13px;font-weight:600;color:#fbbf24;background:rgba(251,191,36,.12)}
.al.ok{color:#4ade80;background:rgba(74,222,128,.12)}.al ha-icon{--mdc-icon-size:17px;flex:none}
.al button{all:unset;cursor:pointer;margin-left:auto;padding:3px 10px;border-radius:999px;background:rgba(251,191,36,.22);font-size:12px}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.st{text-align:center;padding:9px 4px 8px;border-radius:14px;background:rgba(148,163,184,.07);border:1px solid rgba(148,163,184,.10)}
.st ha-icon{--mdc-icon-size:17px;color:#7dd3fc}.st b{display:block;font-size:20px;font-weight:700;margin-top:2px;font-variant-numeric:tabular-nums}
.st span{font-size:11px;color:#8fa3ad}
.acts{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px}
.acts button,.opt button,.qk button{all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:9px 4px;border-radius:14px;
  background:rgba(148,163,184,.08);border:1px solid rgba(148,163,184,.10);color:#cbd5e1;font-size:12.5px;font-weight:600;text-align:center;transition:background .15s}
.acts button ha-icon,.opt button ha-icon,.qk button ha-icon{--mdc-icon-size:20px}
.acts button:hover,.opt button:hover,.qk button:hover{background:rgba(148,163,184,.18)}
.acts button.go{background:rgba(251,191,36,.14);border-color:rgba(251,191,36,.35);color:#fcd34d}
.acts button.dis{opacity:.35;pointer-events:none}
.tabs{display:flex;gap:4px;margin-top:12px;padding:4px;border-radius:14px;background:rgba(148,163,184,.07)}
.tabs button{all:unset;cursor:pointer;flex:1;display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 4px;border-radius:10px;font-size:12.5px;font-weight:600;color:#9fb3bd}
.tabs button ha-icon{--mdc-icon-size:16px}.tabs button.on{background:rgba(56,189,248,.16);color:#7dd3fc}
.sec{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#8fa3ad;margin:12px 2px 6px;display:flex;align-items:center;gap:6px}
.sec ha-icon{--mdc-icon-size:14px;color:#fb923c}
.opt,.qk{display:grid;gap:7px}
.opt button.on{background:rgba(56,189,248,.16);border-color:rgba(56,189,248,.45);color:#7dd3fc}
.opt.dim{opacity:.4;pointer-events:none}
.mt{display:grid;gap:7px}.mi{padding:8px 11px;border-radius:12px;background:rgba(148,163,184,.07);border:1px solid rgba(148,163,184,.10)}
.mi .r{display:flex;align-items:center;gap:8px;font-size:13px}.mi .r b{margin-left:auto;font-variant-numeric:tabular-nums}
.mi .r ha-icon{--mdc-icon-size:17px;color:#9fb3bd}.mi .r small{color:#8fa3ad;font-size:11px}
.mi .bar{height:5px;border-radius:3px;background:rgba(148,163,184,.15);margin-top:6px;overflow:hidden}.mi .bar div{height:100%;border-radius:3px}
.mi .rs{all:unset;cursor:pointer;font-size:11px;padding:2px 8px;border-radius:999px;background:rgba(148,163,184,.14);color:#cbd5e1;margin-left:6px}
.mi .rs.arm{background:rgba(248,113,113,.25);color:#fca5a5}
.note{font-size:12.5px;color:#9fb3bd;padding:10px 12px;border-radius:12px;background:rgba(148,163,184,.07);line-height:1.45}
.rm{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.rm button{all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;padding:9px 10px;border-radius:12px;background:rgba(148,163,184,.08);border:1px solid rgba(148,163,184,.10);font-size:12.5px;font-weight:600;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rm button ha-icon{--mdc-icon-size:16px;flex:none}.rm button.on{background:rgba(251,191,36,.14);border-color:rgba(251,191,36,.4);color:#fcd34d}
`;
const rcEsc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RC_T = {
  mode: { Silent: ['Silenzioso', 'mdi:fan-speed-1'], Basic: ['Standard', 'mdi:fan-speed-2'], Strong: ['Forte', 'mdi:fan-speed-3'], 'Full Speed': ['Turbo', 'mdi:fan-plus'] },
  type: { Sweep: ['Aspira', 'mdi:broom'], 'Sweep Mop': ['Aspira + lava', 'mdi:robot-mower-outline'], Mop: ['Lava', 'mdi:water'], 'Sweep Before Mopping': ['Prima aspira poi lava', 'mdi:debug-step-over'] },
  water: { Off: ['Spento', 'mdi:water-off-outline'], Level1: ['Basso', 'mdi:water-outline'], Level2: ['Medio', 'mdi:water'], Level3: ['Alto', 'mdi:water-plus'] },
  times: { 'One Time': ['1 passata', 'mdi:numeric-1-circle-outline'], 'Two Time': ['2 passate', 'mdi:numeric-2-circle-outline'], 'Three Time': ['3 passate', 'mdi:numeric-3-circle-outline'] },
  route: { Quick: ['Rapido', 'mdi:run-fast'], Daily: ['Standard', 'mdi:walk'], Careful: ['Accurato', 'mdi:magnify'] },
};
const RC_STATE = { docked: ['In base', '#4ade80'], cleaning: ['Pulizia in corso', '#fbbf24'], returning: ['Rientro alla base', '#38bdf8'], paused: ['In pausa', '#fbbf24'], idle: ['In attesa', '#94a3b8'], error: ['Errore', '#f87171'] };

class RobotCard extends HTMLElement {
  setConfig(c) { if (!c.entity || !c.prefix) throw new Error('entity e prefix richiesti'); this._c = c; this._tab = this._tab || 'mode'; if (!this.shadowRoot) this.attachShadow({ mode: 'open' }); this._key = null; }
  getCardSize() { return 12; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: 'auto' }; }
  _e(d, k) { return d + '.' + this._c.prefix + '_' + k; }
  _s(id) { const s = this._h && this._h.states[id]; return s ? s.state : undefined; }
  _n(id) { const v = parseFloat(this._s(id)); return isNaN(v) ? null : v; }
  get _ids() {
    const e = (d, k) => this._e(d, k), c = this._c;
    return [c.entity, e('sensor', 'battery_level_p_3_1'), e('sensor', 'charging_state_p_3_2'), e('sensor', 'fault_p_2_3'), e('sensor', 'cleaning_area_p_2_6'), e('sensor', 'cleaning_time_p_2_7'),
      e('sensor', 'base_station_working_status_p_2_18'), e('select', 'sweep_mop_type_p_2_4'), e('select', 'mode_p_2_9'), e('select', 'mop_water_output_level_p_2_10'), e('select', 'clean_times_p_2_8'),
      e('select', 'sweep_route_p_2_74'), e('sensor', 'mop_life_level_p_9_1'), e('sensor', 'brush_life_level_p_12_1'), e('sensor', 'brush_life_level_p_13_1'), e('sensor', 'filter_life_level_p_14_1'),
      e('sensor', 'dust_bag_life_level_p_19_1'), e('sensor', 'detergent_left_level_p_18_1'), e('sensor', 'last_clean_time_p_2_17'), c.water_count, c.water_capacity, c.water_refill].filter(Boolean);
  }
  set hass(h) { this._h = h; const k = this._ids.map((i) => this._s(i)).join('|') + '|' + this._tab; if (k !== this._key) { this._key = k; this._render(); } }
  _call(d, s, data) { return this._h.callService(d, s, data); }
  _press(k) { return this._call('button', 'press', { entity_id: this._e('button', k) }); }
  _alerts() {
    const c = this._c, f = String(this._s(this._e('sensor', 'fault_p_2_3')) || '').trim(), out = [];
    const fs = this._h.states[this._e('sensor', 'fault_p_2_3')];
    if (f && !['0', 'unknown', 'unavailable', ''].includes(f)) {
      if (f === '100008') { const t = new Date(fs.last_changed), now = new Date(); if (now - t < 20 * 3600e3) out.push(['ok', 'mdi:check-circle', 'Pulizia completata ' + (t.toDateString() === now.toDateString() ? 'oggi' : 'ieri') + ' alle ' + t.toTimeString().slice(0, 5)]); }
      else { let hide = false; if (f === '210030' && c.water_refill) { const rs = this._h.states[c.water_refill]; const tr = rs ? Date.parse(rs.state) : NaN; hide = !isNaN(tr) && tr > Date.parse(fs.last_changed); }
        if (!hide) out.push(['', 'mdi:alert', (Object.assign({ 210030: 'Acqua pulita da riempire' }, c.fault_map || {}))[f] || 'Segnalazione del robot (codice ' + f + ')', f === '210030']); }
    }
    if (c.water_count && c.water_capacity) { const n = this._n(c.water_count), k = this._n(c.water_capacity); if (n !== null && k) { if (n >= k) out.push(['', 'mdi:water-alert', 'Acqua pulita probabilmente finita: riempire', true]); else if (n >= k - 1) out.push(['', 'mdi:water-alert-outline', 'Riempire l\'acqua pulita prima della prossima pulizia', true]); } }
    return out;
  }
  _sel(key, map, sel, extra = '') {
    const id = this._e('select', sel), st = this._h.states[id]; if (!st) return '';
    const opts = (st.attributes.options || []).filter((o) => map[o]);
    return `<div class="opt ${extra}" style="grid-template-columns:repeat(${opts.length},1fr)">${opts.map((o) => `<button class="${st.state === o ? 'on' : ''}" data-sel="${id}" data-opt="${rcEsc(o)}"><ha-icon icon="${map[o][1]}"></ha-icon>${map[o][0]}</button>`).join('')}</div>`;
  }
  _render() {
    if (!this._h || !this.shadowRoot) return;
    const c = this._c, e = (d, k) => this._e(d, k), s = this._s(c.entity) || 'unavailable';
    const [lab, col] = RC_STATE[s] || ['Non disponibile', '#64748b'];
    const bat = this._n(e('sensor', 'battery_level_p_3_1')), chg = this._s(e('sensor', 'charging_state_p_3_2'));
    const run = s === 'cleaning', ret = s === 'returning', busy = run || ret;
    const type = this._s(e('select', 'sweep_mop_type_p_2_4')), fan = this._s(e('select', 'mode_p_2_9'));
    const sub = c.subtitle || [RC_T.type[type] && RC_T.type[type][0], RC_T.mode[fan] && RC_T.mode[fan][0]].filter(Boolean).join(' · ');
    // anello: batteria (verde), animato durante la pulizia
    const R = 84, C = 2 * Math.PI * R, k = bat === null ? 0 : bat / 100;
    const ring = `<svg viewBox="0 0 184 184"><circle cx="92" cy="92" r="${R}" fill="none" stroke="rgba(148,163,184,.14)" stroke-width="7"/>
      <circle cx="92" cy="92" r="${R}" fill="none" stroke="${bat !== null && bat < 20 ? '#f87171' : '#4ade80'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * k).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 92 92)" style="filter:drop-shadow(0 0 6px ${bat !== null && bat < 20 ? '#f8717188' : '#4ade8088'})"/>
      ${busy ? `<circle cx="92" cy="92" r="${R - 11}" fill="none" stroke="${col}" stroke-width="2.5" stroke-dasharray="6 10" style="transform-origin:92px 92px;animation:rcspin 5s linear infinite"/>` : ''}</svg>`;
    // stazione (lavaggio/asciugatura panno)
    let st = {}; try { st = JSON.parse(this._s(e('sensor', 'base_station_working_status_p_2_18')) || '{}'); } catch (x) { st = {}; }
    const stOn = st && st.mode && st.total_time > 0;
    const panel = stOn ? (() => { const tot = st.total_time, rt = Math.min(st.runtime || 0, tot), left = tot - rt, h = (m) => (m >= 60 ? Math.floor(m / 60) + ' h ' : '') + (m % 60) + ' min';
      return `<div class="panel"><div class="r1"><span><ha-icon icon="mdi:fan"></ha-icon>Asciugatura panno ad aria calda</span><span>${h(left)}</span></div><div class="pb"><div style="width:${(rt / tot * 100).toFixed(0)}%"></div></div>
      <div class="r2"><span>${h(rt)} trascorsi</span><span>su ${h(tot)}</span></div><button data-press="stop_dry_a_2_32">Ferma asciugatura</button></div>`; })() : '';
    const al = this._alerts().map(([cls, ic, t, refill]) => `<div class="al ${cls}"><ha-icon icon="${ic}"></ha-icon><span>${rcEsc(t)}</span>${refill && c.water_refill ? '<button data-refill="1">Riempita</button>' : ''}</div>`).join('');
    // statistiche dell'ultima pulizia
    const area = this._n(e('sensor', 'cleaning_area_p_2_6')), tm = this._n(e('sensor', 'cleaning_time_p_2_7')), last = this._n(e('sensor', 'last_clean_time_p_2_17'));
    const times = this._s(e('select', 'clean_times_p_2_8'));
    let lastTxt = '–'; if (last) { const d = new Date(last * 1000), now = new Date(), y = new Date(now - 864e5); lastTxt = (d.toDateString() === now.toDateString() ? 'oggi ' : d.toDateString() === y.toDateString() ? 'ieri ' : d.toLocaleDateString('it-IT', { weekday: 'short' }) + ' ') + d.toTimeString().slice(0, 5); }
    const stats = `<div class="stats"><div class="st"><ha-icon icon="mdi:texture-box"></ha-icon><b>${area === null ? '–' : Math.round(area / 100)}</b><span>m² ultima</span></div>
      <div class="st"><ha-icon icon="mdi:timer-outline"></ha-icon><b>${tm === null ? '–' : Math.round(tm / 60)}</b><span>min ultima</span></div>
      <div class="st"><ha-icon icon="mdi:history"></ha-icon><b style="font-size:15px;line-height:24px">${lastTxt}</b><span>ultimo lavoro</span></div></div>`;
    const acts = `<div class="acts">
      <button class="${run ? '' : 'go'}" data-v="${s === 'paused' ? 'start' : run ? 'pause' : 'start'}"><ha-icon icon="mdi:${run ? 'pause' : 'play'}"></ha-icon>${run ? 'Pausa' : s === 'paused' ? 'Riprendi' : 'Avvia'}</button>
      <button class="${busy || s === 'paused' ? '' : 'dis'}" data-v="stop"><ha-icon icon="mdi:stop"></ha-icon>Stop</button>
      <button class="${s === 'docked' ? 'dis' : ''}" data-v="return_to_base"><ha-icon icon="mdi:home-import-outline"></ha-icon>Base</button>
      <button data-v="locate"><ha-icon icon="mdi:map-marker-radius-outline"></ha-icon>Trova</button></div>`;
    const tabs = `<div class="tabs">${[['mode', 'Modalità', 'mdi:tune-variant'], ['rooms', 'Stanze', 'mdi:floor-plan'], ['maint', 'Manutenzione', 'mdi:wrench-outline']].map(([t, l, i]) => `<button class="${this._tab === t ? 'on' : ''}" data-tab="${t}"><ha-icon icon="${i}"></ha-icon>${l}</button>`).join('')}</div>`;
    let body = '';
    if (this._tab === 'mode') {
      const mop = type && type !== 'Sweep';
      body = `<div class="sec"><ha-icon icon="mdi:lightning-bolt"></ha-icon>Avvio rapido</div>
        <div class="qk" style="grid-template-columns:repeat(3,1fr)"><button data-press="start_only_sweep_a_2_4"><ha-icon icon="mdi:broom"></ha-icon>Solo aspira</button><button data-press="start_sweep_mop_a_2_6"><ha-icon icon="mdi:robot-mower-outline"></ha-icon>Aspira + lava</button><button data-press="start_mop_a_2_5"><ha-icon icon="mdi:water"></ha-icon>Solo lava</button></div>
        <div class="sec"><ha-icon icon="mdi:shape-outline"></ha-icon>Tipo di pulizia</div>${this._sel('type', RC_T.type, 'sweep_mop_type_p_2_4')}
        <div class="sec"><ha-icon icon="mdi:fan"></ha-icon>Potenza aspirazione</div>${this._sel('mode', RC_T.mode, 'mode_p_2_9')}
        <div class="sec"><ha-icon icon="mdi:water-outline"></ha-icon>Acqua del panno${mop ? '' : ' (solo lavaggio)'}</div>${this._sel('water', RC_T.water, 'mop_water_output_level_p_2_10', mop ? '' : 'dim')}
        <div class="sec"><ha-icon icon="mdi:repeat"></ha-icon>Passate</div>${this._sel('times', RC_T.times, 'clean_times_p_2_8')}
        <div class="sec"><ha-icon icon="mdi:routes"></ha-icon>Percorso</div>${this._sel('route', RC_T.route, 'sweep_route_p_2_74')}`;
    } else if (this._tab === 'rooms') {
      const rooms = c.rooms || [];
      body = rooms.length ? `<div class="sec"><ha-icon icon="mdi:floor-plan"></ha-icon>Pulisci una stanza</div><div class="rm">${rooms.map((r) => `<button data-room="${r.id}"><ha-icon icon="${r.icon || 'mdi:door'}"></ha-icon>${rcEsc(r.name)}</button>`).join('')}</div>`
        : `<div class="sec"><ha-icon icon="mdi:floor-plan"></ha-icon>Stanze</div><div class="note">La mappa del robot ha ${(() => { try { return JSON.parse(this._s(e('sensor', 'room_information_p_2_16')) || '{}').rooms.length; } catch (x) { return 'alcune'; } })()} stanze, ma senza nomi. Quando le nomini, qui compaiono i pulsanti per pulire una stanza alla volta.</div>`;
    } else {
      const it = (ic, name, key, reset, warn = 20) => { const v = this._n(e('sensor', key)); if (v === null) return ''; const colr = v <= warn ? '#f87171' : v <= 40 ? '#fbbf24' : '#4ade80';
        return `<div class="mi"><div class="r"><ha-icon icon="${ic}"></ha-icon>${name}<b style="color:${colr}">${Math.round(v)}%</b>${reset ? `<button class="rs" data-reset="${reset}">Azzera</button>` : ''}</div><div class="bar"><div style="width:${Math.max(2, v)}%;background:${colr}"></div></div></div>`; };
      body = `<div class="sec"><ha-icon icon="mdi:wrench-outline"></ha-icon>Usura dei ricambi</div><div class="mt">
        ${it('mdi:rotate-3d-variant', 'Spazzola principale', 'brush_life_level_p_12_1', 'reset_brush_life_a_12_1')}${it('mdi:fan', 'Spazzola laterale', 'brush_life_level_p_13_1', 'reset_brush_life_a_13_1')}
        ${it('mdi:air-filter', 'Filtro', 'filter_life_level_p_14_1', 'reset_filter_life_a_14_1')}${it('mdi:water-circle', 'Panno', 'mop_life_level_p_9_1', 'reset_mop_life_a_9_1')}
        ${it('mdi:delete-variant', 'Sacchetto della base', 'dust_bag_life_level_p_19_1', 'reset_dust_bag_life_a_19_1')}${it('mdi:bottle-tonic-outline', 'Detergente', 'detergent_left_level_p_18_1', null, 15)}</div>
        <div class="sec"><ha-icon icon="mdi:home-variant-outline"></ha-icon>Stazione</div>
        <div class="qk" style="grid-template-columns:repeat(3,1fr)"><button data-press="start_mop_wash_a_2_19"><ha-icon icon="mdi:water-sync"></ha-icon>Lava panno</button><button data-press="start_dry_a_2_20"><ha-icon icon="mdi:fan"></ha-icon>Asciuga panno</button><button data-press="start_dust_arrest_a_2_18"><ha-icon icon="mdi:delete-empty-outline"></ha-icon>Svuota</button></div>`;
    }
    const chgLab = chg === 'Charging' ? (bat >= 100 ? 'Carica completa' : 'In carica') : '';
    this.shadowRoot.innerHTML = `<style>${RC_CSS}</style><ha-card class="${run ? 'run' : ''}">
      <div class="hd"><div><div class="nm">${rcEsc(c.name || 'Robot')}</div><div class="sb">${rcEsc(sub)}</div></div>
      <div class="chips"><span class="chip"><ha-icon icon="mdi:battery${bat === null ? '-unknown' : bat >= 95 ? '' : '-' + Math.max(10, Math.round(bat / 10) * 10)}" style="color:${bat !== null && bat < 20 ? '#f87171' : '#4ade80'}"></ha-icon>${bat === null ? '–' : Math.round(bat) + '%'}</span>
      <span class="chip"><i style="background:${col};${busy ? 'animation:rcblink 1.2s infinite' : ''}"></i>${chgLab && s === 'docked' ? chgLab : lab}</span></div></div>
      <div class="hero">${ring}<div class="ph ${s === 'unavailable' ? 'off' : ''}" style="background-image:url('${rcEsc(c.image || '')}')"></div>${s === 'docked' ? '<div class="dock"></div>' : ''}</div>
      ${panel}${al}${stats}${acts}${tabs}${body}</ha-card>`;
    const R0 = this.shadowRoot, ent = { entity_id: c.entity };
    R0.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { b.style.opacity = '.5'; this._call('vacuum', b.dataset.v, ent); });
    R0.querySelectorAll('[data-press]').forEach((b) => b.onclick = () => { b.style.opacity = '.5'; this._press(b.dataset.press); });
    R0.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { this._tab = b.dataset.tab; this._key = null; this.hass = this._h; });
    R0.querySelectorAll('[data-sel]').forEach((b) => b.onclick = () => { b.style.opacity = '.5'; this._call('select', 'select_option', { entity_id: b.dataset.sel, option: b.dataset.opt }); });
    R0.querySelectorAll('[data-reset]').forEach((b) => b.onclick = () => { if (!b.classList.contains('arm')) { b.classList.add('arm'); b.textContent = 'Conferma'; setTimeout(() => { b.classList.remove('arm'); b.textContent = 'Azzera'; }, 4000); return; } this._press(b.dataset.reset); b.textContent = 'Fatto'; });
    const rf = R0.querySelector('[data-refill]'); if (rf) rf.onclick = () => this._call('input_button', 'press', { entity_id: c.water_refill });
  }
}
customElements.define('robot-card', RobotCard);
(window.customCards = window.customCards || []).push({ type: 'robot-card', name: 'Robot completo', description: 'Robot Xiaomi: stato, foto, comandi, modalità, stanze e manutenzione' });
