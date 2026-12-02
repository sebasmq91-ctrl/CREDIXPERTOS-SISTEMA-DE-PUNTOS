// gestion_vivo.js — Tablero visual de la gestión diaria (admin y coordinador)
//
//   montarGestionVivo(elemento)
//
// Muestra, casi en vivo (se actualiza solo cada 30 segundos mientras la pestaña está abierta):
// cumplimiento de la meta, ranking de asesores, embudo (enviados, radicados, perdidos),
// producción por analista, canales y la tendencia de los últimos 14 días hábiles.
// Requiere cargar antes produccion.js (usa sus funciones de fechas y etiquetas).

(function(){
  if(document.getElementById('gvStyle')) return;
  const s = document.createElement('style'); s.id = 'gvStyle';
  s.textContent = `
  .gv-bar{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:14px;}
  .gv-chip{display:inline-flex;border:1px solid var(--border);border-radius:999px;overflow:hidden;background:#fff;}
  .gv-chip button{font-family:inherit;font-weight:700;font-size:12.5px;border:none;background:#fff;color:var(--muted);padding:9px 20px;cursor:pointer;}
  .gv-chip button.on{background:var(--brand,#16293A);color:#fff;}
  .gv-live{font-size:12px;color:var(--muted);display:flex;align-items:center;gap:6px;}
  .gv-dot{width:8px;height:8px;border-radius:50%;background:#1F9254;display:inline-block;animation:gvp 2s infinite;}
  @keyframes gvp{0%,100%{opacity:1}50%{opacity:.35}}
  .gv-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;margin-bottom:18px;}
  .gv-k{background:#fff;border-radius:16px;padding:16px 20px;box-shadow:0 2px 10px rgba(22,41,58,.06);display:flex;align-items:center;gap:16px;}
  .gv-k.acc{background:linear-gradient(135deg,#1AD4E0,#0E6472);color:#fff;}
  .gv-k .l{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px;color:var(--muted);}
  .gv-k.acc .l{color:#E6FBFC;}
  .gv-k .v{font-size:28px;font-weight:800;line-height:1.1;margin-top:4px;}
  .gv-k .s{font-size:12px;color:var(--muted);margin-top:2px;}
  .gv-k.acc .s{color:#E6FBFC;}
  .gv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(235px,1fr));gap:14px;}
  .gv-a{border:1px solid var(--border);border-radius:16px;padding:14px 16px;background:#fff;}
  .gv-a .top{display:flex;align-items:center;gap:10px;margin-bottom:8px;}
  .gv-av{width:34px;height:34px;border-radius:9px;background:var(--brand,#16293A);color:#fff;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0;}
  .gv-a .nm{font-size:13px;font-weight:700;line-height:1.2;}
  .gv-a .rk{margin-left:auto;font-size:11px;color:var(--muted);font-weight:700;}
  .gv-big{font-size:30px;font-weight:800;line-height:1;}
  .gv-big small{font-size:13px;font-weight:600;color:var(--muted);margin-left:4px;}
  .gv-track{height:9px;border-radius:999px;background:#EEF2F5;overflow:hidden;margin:10px 0 8px;}
  .gv-track>div{height:100%;border-radius:999px;}
  .gv-st{display:inline-block;font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;}
  .gv-ok{background:#E3F5EA;color:#1F9254;} .gv-md{background:#FBF3E2;color:#8A6D23;} .gv-lo{background:#FDE8E8;color:#991B1B;} .gv-gr{background:#EEF2F5;color:#6B7A89;}
  .gv-mini{font-size:11.5px;color:var(--muted);margin-top:8px;}
  .gv-mini b{color:var(--text);}
  .gv-row{display:flex;align-items:center;gap:10px;margin:9px 0;font-size:12.5px;}
  .gv-row .n{width:150px;flex-shrink:0;font-weight:600;}
  .gv-row .b{flex:1;height:16px;background:#EEF2F5;border-radius:6px;overflow:hidden;display:flex;}
  .gv-row .t{width:150px;flex-shrink:0;color:var(--muted);text-align:right;font-size:12px;}
  .gv-leg{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:var(--muted);margin-bottom:6px;}
  .gv-leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px;}
  .gv-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:18px;}
  @media(max-width:520px){.gv-row .n,.gv-row .t{width:100px}.gv-2{grid-template-columns:1fr}}
  `;
  document.head.appendChild(s);
})();

const GV = { el:null, vista:'dia', asesores:[], analistas:[], filas:[], meta:0, festivos:new Set(), timer:null, hora:'' };
const GV_CANAL_COL = { asesor:'#0072B2', call_center:'#E69F00', agente_ia:'#CC79A7', otro:'#8A99A6' };
const GV_RES_COL = { radicado:'#1F9254', en_consulta:'#B7C3CC', perdido:'#C0392B' };

async function montarGestionVivo(el){
  GV.el = el;
  el.innerHTML = '<div class="card"><p class="sub">Cargando…</p></div>';
  await gvCargar(); gvRender();
  if(GV.timer) clearInterval(GV.timer);
  GV.timer = setInterval(async ()=>{
    if(!document.body.contains(GV.el) || GV.el.offsetParent === null) return; // pestaña cerrada: no consulta
    await gvCargar(); gvRender();
  }, 30000);
}
async function gvRefrescar(){ await gvCargar(); gvRender(); }
function gvVista(v){ GV.vista = v; gvRender(); }

async function gvCargar(){
  const desde = pdSumar(pdHoy(), -45);
  const [rA, rP, rM, rF, rN] = await Promise.all([
    supabase.from('perfiles').select('id,nombre,analista_id').eq('rol','asesor').eq('activo',true).order('nombre'),
    supabase.from('produccion_diaria').select('*').gte('fecha',desde).order('created_at').limit(5000),
    supabase.from('parametros').select('valor').eq('clave','meta_diaria_consulta').maybeSingle(),
    supabase.from('festivos').select('fecha'),
    supabase.rpc('analistas_activas'),
  ]);
  GV.asesores = rA.data || [];
  GV.filas = rP.data || [];
  GV.meta = rM.data ? +rM.data.valor : 0;
  GV.festivos = new Set((rF.data||[]).map(x=>x.fecha));
  GV.analistas = rN.data || [];
  GV.hora = new Date().toLocaleTimeString('es-CO');
}
function gvHabil(iso){ return !pdFinde(iso) && !GV.festivos.has(iso); }
function gvHabiles(ini, fin){ const l=[]; for(let x=ini; x<=fin; x=pdSumar(x,1)){ if(gvHabil(x)) l.push(x); } return l; }
function gvIni(n){ return (n||'').trim().split(/\s+/).slice(0,2).map(p=>p[0]||'').join('').toUpperCase(); }

function gvRender(){
  const hoy = pdHoy();
  const r = pdRango(GV.vista, hoy);
  const filas = GV.filas.filter(x=>x.fecha>=r.ini && x.fecha<=r.fin);
  const hab = gvHabiles(r.ini, r.fin < hoy ? r.fin : hoy);   // días hábiles transcurridos
  const nAs = GV.asesores.length;
  const metaPer = GV.meta * hab.length;                        // meta por asesor en el período
  const metaTot = metaPer * nAs;
  const c = pdCuenta(filas);
  const pctTot = metaTot ? Math.round(100*c.n/metaTot) : null;

  // --- Anillo de cumplimiento ---
  const C = 2*Math.PI*30, p = pctTot===null ? 0 : Math.min(100, pctTot);
  const anillo = `<svg width="76" height="76" viewBox="0 0 76 76" role="img" aria-label="Cumplimiento ${pctTot===null?'sin meta':pctTot+'%'}">
    <circle cx="38" cy="38" r="30" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="8"/>
    <circle cx="38" cy="38" r="30" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="${p*C/100} ${C}" transform="rotate(-90 38 38)"/>
    <text x="38" y="43" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">${pctTot===null?'—':pctTot+'%'}</text></svg>`;

  const kpis = `<div class="gv-kpis">
    <div class="gv-k acc">${anillo}<div><div class="l">Cumplimiento de la meta</div><div class="v">${c.n}${metaTot?` <span style="font-size:15px;font-weight:600">de ${metaTot}</span>`:''}</div><div class="s">${GV.meta?`Meta: ${GV.meta} por asesor por día hábil`:'Meta sin definir'}</div></div></div>
    <div class="gv-k"><div><div class="l">Enviados a consulta</div><div class="v">${c.n}</div><div class="s">${nAs} asesor(es) activos</div></div></div>
    <div class="gv-k"><div><div class="l">Radicados</div><div class="v" style="color:#1F9254">${c.rad}</div><div class="s">${pdPct(c.rad,c.n)} de los enviados</div></div></div>
    <div class="gv-k"><div><div class="l">En consulta</div><div class="v">${c.con}</div><div class="s">Esperando respuesta</div></div></div>
    <div class="gv-k"><div><div class="l">Perdidos</div><div class="v" style="color:#C0392B">${c.per}</div><div class="s">${pdPct(c.per,c.n)} de los enviados</div></div></div>
  </div>`;

  // --- Tarjetas por asesor (ranking) ---
  const lista = GV.asesores.map(a=>{ const m = filas.filter(x=>x.asesor_id===a.id); return { a, m, k:pdCuenta(m) }; })
    .sort((x,y)=> y.k.n - x.k.n || x.a.nombre.localeCompare(y.a.nombre));
  const tarjetas = lista.map((x,i)=>{
    const cum = metaPer ? Math.round(100*x.k.n/metaPer) : null;
    let est = '<span class="gv-st gv-gr">Sin meta definida</span>', col = '#8A99A6';
    if(!hab.length) est = '<span class="gv-st gv-gr">Día no hábil</span>';
    else if(cum!==null){
      if(cum>=100){ est='<span class="gv-st gv-ok">Meta cumplida</span>'; col='#1F9254'; }
      else if(cum>=50){ est=`<span class="gv-st gv-md">En camino · ${cum}%</span>`; col='#B7791F'; }
      else { est=`<span class="gv-st gv-lo">Por debajo · ${cum}%</span>`; col='#C0392B'; }
    }
    return `<div class="gv-a"><div class="top"><div class="gv-av">${pdEsc(gvIni(x.a.nombre))}</div><div class="nm">${pdEsc(x.a.nombre)}</div><div class="rk">#${i+1}</div></div>
      <div class="gv-big">${x.k.n}${metaPer?`<small>de ${metaPer}</small>`:''}</div>
      <div class="gv-track" role="img" aria-label="${x.k.n} de ${metaPer||'sin meta'}"><div style="width:${metaPer?Math.min(100,Math.round(100*x.k.n/metaPer)):0}%;background:${col}"></div></div>
      ${est}${x.k.n===0 && hab.length ? ' <span class="gv-st gv-gr">Sin registros</span>' : ''}
      <div class="gv-mini"><b>${x.k.rad}</b> radicados · <b>${x.k.con}</b> en consulta · <b>${x.k.per}</b> perdidos</div></div>`;
  }).join('') || '<p class="sub">No hay asesores activos.</p>';

  // --- Por analista (barras apiladas) ---
  const ids = [...new Set(GV.analistas.map(a=>a.id).concat(filas.map(x=>x.analista_id).filter(Boolean)))];
  const nomAn = id => (GV.analistas.find(a=>a.id===id)||{}).nombre || '—';
  const an = ids.map(id=>({ nombre:nomAn(id), k:pdCuenta(filas.filter(x=>x.analista_id===id)) }));
  const sinAn = filas.filter(x=>!x.analista_id); if(sinAn.length) an.push({ nombre:'Sin analista', k:pdCuenta(sinAn) });
  an.sort((x,y)=>y.k.n-x.k.n);
  const maxAn = Math.max(1, ...an.map(x=>x.k.n));
  const barraRes = (k, mx)=>['radicado','en_consulta','perdido'].map(q=>{
    const v = q==='radicado'?k.rad:(q==='perdido'?k.per:k.con);
    return v ? `<div title="${PD_RESULTADOS[q]}: ${v}" style="width:${100*v/mx}%;background:${GV_RES_COL[q]};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:${q==='en_consulta'?'#16293A':'#fff'};margin-right:2px;border-radius:4px">${v}</div>` : '';
  }).join('');
  const bloqueAn = an.length ? an.map(x=>`<div class="gv-row"><div class="n">${pdEsc(x.nombre)}</div><div class="b">${barraRes(x.k, maxAn)}</div><div class="t">${x.k.n} recibido(s) · ${pdPct(x.k.rad,x.k.n)} radicados</div></div>`).join('') : '<p class="sub">Sin clientes enviados en este período.</p>';
  const leyRes = `<div class="gv-leg">${['radicado','en_consulta','perdido'].map(q=>`<span><i style="background:${GV_RES_COL[q]}"></i>${PD_RESULTADOS[q]}</span>`).join('')}</div>`;

  // --- Por canal ---
  const cn = Object.keys(PD_CANALES).map(k=>({ k, nombre:PD_CANALES[k], c:pdCuenta(filas.filter(x=>x.canal===k)) })).filter(x=>x.c.n).sort((x,y)=>y.c.n-x.c.n);
  const maxCn = Math.max(1, ...cn.map(x=>x.c.n));
  const bloqueCn = cn.length ? cn.map(x=>`<div class="gv-row"><div class="n">${pdEsc(x.nombre)}</div><div class="b"><div style="width:${100*x.c.n/maxCn}%;background:${GV_CANAL_COL[x.k]};border-radius:6px"></div></div><div class="t">${x.c.n} · ${pdPct(x.c.rad,x.c.n)} radicados</div></div>`).join('') : '<p class="sub">Sin clientes enviados en este período.</p>';

  // --- Tendencia 14 días hábiles ---
  const dias = []; for(let x=hoy, g=0; g<60 && dias.length<14; x=pdSumar(x,-1), g++){ if(gvHabil(x)) dias.unshift(x); }
  const tot = dias.map(d=>GV.filas.filter(x=>x.fecha===d).length);
  const metaDia = GV.meta * nAs;
  const W=720, H=210, L=34, B=28, T=14, R=10, ancho=(W-L-R)/Math.max(1,dias.length);
  const mx = Math.max(1, ...tot, metaDia) * 1.15;
  const y = v => T + (H-T-B) * (1 - v/mx);
  const barras = dias.map((d,i)=>{
    const x0 = L + i*ancho + ancho*0.18, bw = ancho*0.64, esHoy = d===hoy;
    return `<rect x="${x0}" y="${y(tot[i])}" width="${bw}" height="${(H-B)-y(tot[i])}" rx="4" fill="${esHoy?'#0E6472':'#7FB9C1'}"><title>${pdDia(d)}: ${tot[i]} enviados</title></rect>
      <text x="${x0+bw/2}" y="${y(tot[i])-4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#16293A">${tot[i]||''}</text>
      <text x="${x0+bw/2}" y="${H-10}" text-anchor="middle" font-size="10" fill="#6B7A89">${d.slice(8)}/${d.slice(5,7)}</text>`;
  }).join('');
  const lineaMeta = metaDia ? `<line x1="${L}" x2="${W-R}" y1="${y(metaDia)}" y2="${y(metaDia)}" stroke="#C0392B" stroke-width="1.6" stroke-dasharray="6 4"/><text x="${W-R}" y="${y(metaDia)-5}" text-anchor="end" font-size="10.5" font-weight="700" fill="#C0392B">Meta del equipo: ${metaDia}</text>` : '';
  const grafico = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Clientes enviados a consulta por día, últimos 14 días hábiles">
    <line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" stroke="#E6EAEE"/>${barras}${lineaMeta}</svg>`;

  GV.el.innerHTML = `
    <div class="gv-bar">
      <div class="gv-chip"><button class="${GV.vista==='dia'?'on':''}" onclick="gvVista('dia')">Hoy</button><button class="${GV.vista==='semana'?'on':''}" onclick="gvVista('semana')">Esta semana</button><button class="${GV.vista==='mes'?'on':''}" onclick="gvVista('mes')">Este mes</button></div>
      <button class="btn btn-ghost" onclick="gvRefrescar()">Actualizar</button>
      <div class="gv-live"><span class="gv-dot"></span>Actualizado ${GV.hora} · se refresca solo cada 30 segundos</div>
    </div>
    ${kpis}
    <div class="card"><h2>Ranking de asesores</h2><p class="sub">Clientes listos para consulta contra la meta, ${GV.vista==='dia'?'hoy':(GV.vista==='semana'?'esta semana':'este mes')}. Se ordena de mayor a menor.</p><div class="gv-grid">${tarjetas}</div></div>
    <div class="card"><h2>Tendencia: últimos 14 días hábiles</h2><p class="sub">Clientes enviados a consulta por día entre todo el equipo. La barra oscura es hoy y la línea punteada es la meta del equipo.</p>${grafico}</div>
    <div class="gv-2">
      <div class="card"><h2>Producción de analistas</h2><p class="sub">Qué pasó con los clientes que recibió cada analista.</p>${leyRes}${bloqueAn}</div>
      <div class="card"><h2>Por canal de ingreso</h2><p class="sub">De dónde llegan los clientes enviados a consulta y cuántos se radican.</p>${bloqueCn}</div>
    </div>`;
}
