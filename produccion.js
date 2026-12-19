// produccion.js (v2) — Clientes listos para consulta: por asesor, por analista y por período
//
// "Listo para consulta" = el cliente ya envió toda la información para pasarlo al analista.
//
//   montarProduccion(elemento, opciones)
//
//   - Coordinador:  { perfilId: PERFIL.id, puedeConfigurar: true, incluirDirecto: true, soloPropioDirecto: true }
//   - Admin:        { perfilId: PERFIL.id, puedeConfigurar: true, incluirDirecto: true }
//   - Asesor:       { autoRegistro: true, asesorId: PERFIL.id, perfilId: PERFIL.id }
//
// Usa las mismas clases y variables de estilo que asistencia.js. No depende de otros archivos.

const PD_CANALES = { asesor:'Cliente propio del asesor', call_center:'Call center', agente_ia:'Agente IA Diego', otro:'Otro' };
const PD_RESULTADOS = { en_consulta:'En consulta', radicado:'Radicado', perdido:'Perdido' };

function pdISO(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function pdParse(iso){ const [y,m,d] = iso.split('-').map(Number); return new Date(y, m-1, d, 12, 0, 0); }
function pdHoy(){ return pdISO(new Date()); }
function pdSumar(iso, n){ const d = pdParse(iso); d.setDate(d.getDate()+n); return pdISO(d); }
function pdFinde(iso){ const g = pdParse(iso).getDay(); return g===0 || g===6; }
function pdEsc(t){ return String(t==null?'':t).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function pdPct(a,b){ return b ? Math.round(100*a/b)+'%' : '0%'; }
function pdDig(t){ return String(t||'').replace(/\D/g,''); }
function pdDia(iso){ return pdParse(iso).toLocaleDateString('es-CO', { weekday:'short', day:'2-digit', month:'short' }); }
function pdRango(vista, f){
  if(vista==='dia') return { ini:f, fin:f };
  if(vista==='semana'){ const g = pdParse(f).getDay(); const ini = pdSumar(f, -((g+6)%7)); return { ini, fin: pdSumar(ini, 6) }; }
  const d = pdParse(f);
  return { ini: pdISO(new Date(d.getFullYear(), d.getMonth(), 1, 12)), fin: pdISO(new Date(d.getFullYear(), d.getMonth()+1, 0, 12)) };
}
function pdEtiqueta(vista, r){
  if(vista==='dia') return pdParse(r.ini).toLocaleDateString('es-CO', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
  if(vista==='semana') return 'Semana del '+pdParse(r.ini).toLocaleDateString('es-CO',{day:'numeric',month:'short'})+' al '+pdParse(r.fin).toLocaleDateString('es-CO',{day:'numeric',month:'short',year:'numeric'});
  return pdParse(r.ini).toLocaleDateString('es-CO', { month:'long', year:'numeric' });
}

(function(){
  if(document.getElementById('pdStyle')) return;
  const s = document.createElement('style'); s.id = 'pdStyle';
  s.textContent = `
  .pd-fila{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--border);flex-wrap:wrap;}
  .pd-fila:last-child{border-bottom:none;}
  .pd-barra{height:8px;border-radius:999px;background:#EEF2F5;overflow:hidden;min-width:110px;}
  .pd-barra>div{height:100%;background:#1F9254;}
  .pd-barra.bajo>div{background:#B7791F;}
  .pd-tag{display:inline-block;font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;background:#EEF2F5;color:#6B7A89;}
  .pd-ok{background:#E3F5EA;color:#1F9254;} .pd-no{background:#FDE8E8;color:#991B1B;} .pd-am{background:#FBF3E2;color:#8A6D23;}
  .pd-sel,.pd-mot{font-family:inherit;font-size:12px;padding:5px 8px;border:1px solid var(--border);border-radius:8px;background:#fff;width:auto;}
  .pd-vista{display:inline-flex;border:1px solid var(--border);border-radius:999px;overflow:hidden;}
  .pd-vista button{font-family:inherit;font-weight:700;font-size:12px;border:none;background:#fff;color:var(--muted);padding:8px 18px;cursor:pointer;}
  .pd-vista button.on{background:var(--brand,#16293A);color:#fff;}
  .pd-celda{text-align:center;font-weight:700;}
  `;
  document.head.appendChild(s);
  const q = document.createElement('style'); q.id = 'pdSlaStyle';
  q.textContent = `
  .sla-resumen{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 14px;}
  .sla-k{border:1px solid var(--border);border-radius:12px;padding:8px 14px;min-width:120px;background:#fff;}
  .sla-k small{display:block;font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.04em;}
  .sla-k b{font-size:22px;} .sla-k.rojo{border-color:#E8A0A0;background:#FEF2F2;} .sla-k.rojo b{color:#991B1B;} .sla-k.amar{border-color:#E6CF8E;background:#FDF8E8;} .sla-k.amar b{color:#8A6D23;}
  .sla-an{border:1px solid var(--border);border-radius:14px;margin-bottom:12px;overflow:hidden;background:#fff;}
  .sla-an>header{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;background:#F4F8FA;}
  .sla-an>header b{font-size:14.5px;} .sla-an>header .chips{display:flex;gap:6px;flex-wrap:wrap;}
  .sla-fila{display:grid;grid-template-columns:minmax(170px,2fr) minmax(110px,1fr) 110px minmax(170px,1.4fr);gap:10px;align-items:center;padding:9px 14px;border-top:1px solid var(--border);font-size:12.5px;}
  .sla-fila.vencido{background:#FEF2F2;} .sla-fila.espera{background:#FAF7FE;} .sla-fila.rezagado{background:#FDF8E8;}
  .sla-fila .n{font-weight:700;} .sla-fila .s{color:var(--muted);font-size:11.5px;}
  .sla-pill{display:inline-block;border-radius:999px;padding:3px 10px;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;}
  .sla-pill.con{background:#FDF3D8;color:#8A6D23;} .sla-pill.rad{background:#E4F7EC;color:#1F9254;} .sla-pill.per{background:#FEE2E2;color:#991B1B;}
  .sla-pill.esp{background:#EDE6FA;color:#5B3FA0;} .sla-pill.ges{background:#E0F2FE;color:#075985;} .sla-k.morado{border-color:#C9B8EE;background:#F5F1FC;} .sla-k.morado b{color:#5B3FA0;}
  .pd-ov{position:fixed;inset:0;background:rgba(10,37,64,.55);z-index:95;display:flex;align-items:center;justify-content:center;padding:20px;} .pd-modal{background:#fff;border-radius:16px;max-width:520px;width:100%;max-height:92vh;overflow:auto;padding:22px 26px;} .pd-modal h2{margin:0 0 4px;font-size:19px;} .pd-modal label{display:block;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#0E6472;margin:14px 0 5px;} .pd-modal select,.pd-modal input,.pd-modal textarea{width:100%;font-family:inherit;font-size:13.5px;padding:9px 11px;border:1px solid var(--border,#D5DDE3);border-radius:10px;box-sizing:border-box;} .pd-tipos{display:flex;gap:8px;flex-wrap:wrap;} .pd-tipo{border:1px solid #D5DDE3;border-radius:999px;padding:7px 14px;font-size:13px;font-weight:700;cursor:pointer;background:#fff;font-family:inherit;} .pd-tipo.on{background:#EDE6FA;border-color:#7C5CC4;color:#5B3FA0;}
  .sla-pill.hoy{background:#E6FBFC;color:#0a5c6e;} .sla-pill.rez{background:#FDF3D8;color:#8A6D23;} .sla-pill.venc{background:#991B1B;color:#fff;}
  .sla-nota{grid-column:1/-1;background:#F4F8FA;border-left:3px solid #1AD4E0;border-radius:6px;padding:6px 10px;font-size:12px;color:var(--text);} .sla-nota b{font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:#0E6472;margin-right:6px;} .sla-nota input{width:100%;font-family:inherit;font-size:12px;padding:6px 8px;border:1px solid var(--border);border-radius:8px;margin-top:4px;}
  .sla-res{border-top:1px solid var(--border);} .sla-res summary{cursor:pointer;padding:9px 14px;font-size:12px;font-weight:700;color:#1F9254;background:#F3FBF6;list-style:none;} .sla-res summary::-webkit-details-marker{display:none;}
  .sla-barra{height:7px;background:#E6EAEE;border-radius:99px;overflow:hidden;margin-top:4px;} .sla-barra i{display:block;height:100%;border-radius:99px;}
  @media(max-width:760px){.sla-fila{grid-template-columns:1fr 1fr;}}
  .pd-nota-g{border-left-color:#C99A2E !important;background:#FFF8E6 !important;} .pd-nota-g b{color:#8A6D23 !important;} .pd-nota-g.nueva{background:#FFEFC7 !important;box-shadow:0 0 0 2px #F1C95B inset;}
  .sla-fila.nota-nueva{background:#FFFBF0;} .pd-alerta-nota{background:#FFF4D6;border:1px solid #F1C95B;border-radius:12px;padding:12px 16px;margin-bottom:14px;font-weight:700;color:#6B4F0E;}
  .sla-fila.clic{cursor:pointer;transition:background .12s;} .sla-fila.clic:hover{background:#F2F8FA;}
  .pdf-modal{max-width:780px !important;} .pdf-cab{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;}
  .pdf-x{border:0;background:#EEF2F5;border-radius:10px;width:34px;height:34px;font-size:18px;cursor:pointer;font-family:inherit;}
  .pdf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-top:14px;}
  .pdf-k{background:#F6F8FA;border-radius:10px;padding:9px 12px;} .pdf-k small{display:block;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:#6B7A89;} .pdf-k b{font-size:13.5px;}
  .pdf-sec{margin-top:18px;} .pdf-sec h3{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#0E6472;margin:0 0 8px;}
  .pdf-tl{list-style:none;margin:0;padding:0 0 0 14px;border-left:2px solid #D5DDE3;} .pdf-tl li{position:relative;padding:0 0 12px 10px;font-size:13px;}
  .pdf-tl li::before{content:'';position:absolute;left:-21px;top:4px;width:10px;height:10px;border-radius:50%;background:var(--c,#16293A);}
  .pdf-tl .t{font-size:11.5px;color:#6B7A89;}
  .pdf-acc{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;} .pdf-acc label{margin-top:0 !important;}
  .pdf-tab{width:100%;border-collapse:collapse;font-size:12.5px;} .pdf-tab td,.pdf-tab th{padding:7px 8px;border-top:1px solid #E5EAEE;text-align:left;} .pdf-tab th{font-size:10.5px;text-transform:uppercase;color:#6B7A89;}
  `;
  document.head.appendChild(q);
  const p = document.createElement('style'); p.id = 'pdPrintStyle';
  p.textContent = `
  #pdPrintDoc{display:none;}
  @media print{
    @page{size:A4;margin:12mm;}
    body.pd-imprimiendo > *:not(#pdPrintDoc){display:none !important;}
    body.pd-imprimiendo #pdPrintDoc{display:block !important;}
    body.pd-imprimiendo{background:#fff !important;-webkit-print-color-adjust:exact;print-color-adjust:exact;}
  }
  #pdPrintDoc{font-family:Arial,Helvetica,sans-serif;color:#16293A;font-size:10pt;line-height:1.4;}
  #pdPrintDoc .band{background:#16293A;color:#fff;padding:14px 18px;border-bottom:4px solid #1AD4E0;display:flex;justify-content:space-between;align-items:center;}
  #pdPrintDoc .band img{height:34px;background:#fff;padding:5px 10px;border-radius:6px;}
  #pdPrintDoc .band .t{text-align:right;} #pdPrintDoc .band .t b{display:block;font-size:15pt;} #pdPrintDoc .band .t span{font-size:9pt;color:#9FE7EE;}
  #pdPrintDoc h3{font-size:9pt;letter-spacing:.1em;text-transform:uppercase;color:#0E6472;margin:16px 0 6px;border-left:4px solid #1AD4E0;padding-left:8px;break-after:avoid;}
  #pdPrintDoc .kp{display:flex;gap:8px;margin-top:14px;} #pdPrintDoc .kp div{flex:1;border:1px solid #DDE5EA;border-radius:8px;padding:8px 10px;}
  #pdPrintDoc .kp small{display:block;font-size:7.5pt;text-transform:uppercase;letter-spacing:.05em;color:#6B7A89;font-weight:700;} #pdPrintDoc .kp b{font-size:17pt;}
  #pdPrintDoc table{width:100%;border-collapse:collapse;font-size:8.8pt;} #pdPrintDoc th{background:#16293A;color:#fff;text-align:left;padding:5px 7px;font-size:7.8pt;text-transform:uppercase;}
  #pdPrintDoc td{padding:5px 7px;border-bottom:1px solid #E6EAEE;vertical-align:top;} #pdPrintDoc tr{break-inside:avoid;}
  #pdPrintDoc tr.tt td{font-weight:700;background:#F2F7F9;}
  #pdPrintDoc .nota{font-size:8pt;color:#6B7A89;margin-top:14px;}
  #pdPrintDoc .ok{color:#1F9254;font-weight:700;} #pdPrintDoc .no{color:#C0392B;font-weight:700;}
  `;
  document.head.appendChild(p);
})();

const PD = { el:null, opts:{}, vista:'dia', fecha:null, asesores:[], directos:[], analistas:[], filas:[], meta:0, festivos:new Set(), perfilId:null, ini:null, fin:null, autoN:0 };

async function montarProduccion(el, opts){
  PD.el = el; PD.opts = opts || {}; PD.perfilId = PD.opts.perfilId || null;
  PD.vista = PD.opts.vista || 'dia';
  if(!PD.fecha) PD.fecha = pdHoy();
  el.innerHTML = '<div class="card"><p class="sub">Cargando…</p></div>';
  await pdCargar();
  pdRender();
}

function pdEsAuto(){ return !!PD.opts.autoRegistro; }
function pdEsGestor(){ return !PD.opts.autoRegistro && !PD.opts.soloLectura; }

async function pdCargar(){
  const r = pdRango(PD.vista, PD.fecha); PD.ini = r.ini; PD.fin = r.fin;
  let qa = supabase.from('perfiles').select('id,nombre,analista_id').eq('rol','asesor').eq('activo',true).order('nombre');
  let qp = supabase.from('produccion_diaria').select('*').gte('fecha',PD.ini).lte('fecha',PD.fin).order('created_at');
  if((PD.opts.soloLectura || PD.opts.autoRegistro) && PD.opts.asesorId){ qa = qa.eq('id', PD.opts.asesorId); qp = qp.eq('asesor_id', PD.opts.asesorId); }
  const qd = PD.opts.incluirDirecto ? supabase.from('perfiles').select('id,nombre,rol').in('rol',['admin','coordinador']).eq('activo',true).order('rol') : Promise.resolve({ data:[] });
  const [rA, rP, rM, rF, rN, rD] = await Promise.all([
    qa, qp,
    supabase.from('parametros').select('valor').eq('clave','meta_diaria_consulta').maybeSingle(),
    supabase.from('festivos').select('fecha'),
    supabase.rpc('analistas_activas'),
    qd,
  ]);
  PD.directos = (rD.data || []).filter(p=> !PD.opts.soloPropioDirecto || p.id === PD.perfilId);   // el coordinador solo se ve a sí mismo
  PD.asesores = rA.data || [];
  PD.filas = rP.data || [];
  PD.meta = rM.data ? +rM.data.valor : 0;
  PD.festivos = new Set((rF.data||[]).map(x=>x.fecha));
  PD.analistas = rN.data || [];
  PD.autoN = 0;
  if(pdEsGestor()){ await pdAutoRadicados(); await pdCargarExternos(); }
  await pdCargarSla();
  await pdCargarMensajes();
}

// ---------- SLA de analistas: todo lo que sigue en consulta (de cualquier día) + lo resuelto hoy ----------
const PD_SLA_HORAS = 24;   // horas hábiles (sin sábados, domingos ni festivos) antes de alertar
PD.pend = []; PD.resHoy = []; PD.resPer = [];
async function pdCargarSla(){
  PD.pend = []; PD.resHoy = []; PD.resPer = [];
  if(pdEsAuto() || PD.opts.soloLectura) return;
  const ini = new Date(); ini.setHours(0,0,0,0);
  const [rE, rH] = await Promise.all([
    supabase.from('produccion_diaria').select('*').eq('resultado','en_consulta').order('created_at').limit(1000),
    supabase.from('produccion_diaria').select('*').in('resultado',['radicado','perdido']).gte('resuelto_en', ini.toISOString()).limit(500),
  ]);
  PD.pend = rE.data || [];
  PD.resHoy = rH.error ? [] : (rH.data || []);   // si aún no existe la columna resuelto_en, solo se omite esta parte
  // Resueltos DENTRO del período del informe (sin importar el día en que se enviaron a consulta)
  const a = pdParse(PD.ini), b = pdParse(PD.fin);
  const d0 = new Date(a.getFullYear(), a.getMonth(), a.getDate(), 0,0,0), d1 = new Date(b.getFullYear(), b.getMonth(), b.getDate()+1, 0,0,0);
  const rP = await supabase.from('produccion_diaria').select('*').in('resultado',['radicado','perdido']).gte('resuelto_en', d0.toISOString()).lt('resuelto_en', d1.toISOString()).limit(2000);
  PD.resPer = rP.error ? [] : (rP.data || []);
  await Promise.all([pdCargarEventos(PD.pend.concat(PD.resHoy, PD.resPer)), pdCargarEntidadesNom(), pdCargarNotas(PD.pend.concat(PD.resHoy))]);
}
// Radicados del período: los resueltos como radicado en el período (cualquiera sea su fecha de envío) + los de fuera de consulta
function pdRadPeriodo(id){ return (PD.ext||[]).filter(e=> id===undefined || (e.analista_id||null)===id).length; }
// Tiempo de respuesta de la analista, de los clientes resueltos dentro del período (horas hábiles):
// gestión = total menos esperas (lo que cuenta para su SLA); primera = hasta que lo tomó; total = punta a punta.
// id null = sin analista; undefined = todo el equipo.
function pdTiempoResp(id){
  const l = (PD.resPer||[]).filter(r=> r.resuelto_en && (id===undefined || (r.analista_id||null)===id));
  if(!l.length) return { n:0 };
  const ts = l.map(r=>pdTiempos(r));
  const prom = f => { const v = ts.map(f).filter(x=>x!==null && x!==undefined); return v.length ? v.reduce((s,x)=>s+x,0)/v.length : null; };
  const g = ts.map(t=>t.gestion);
  return { n:ts.length, prom:prom(t=>t.gestion), max:Math.max(...g), venc:g.filter(h=>h>PD_SLA_HORAS).length,
           primera:prom(t=>t.primera), total:prom(t=>t.total), conEspera:ts.filter(t=>t.espera>0).length };
}
function pdTiempoCelda(t, txt){
  if(!t.n) return txt ? '—' : '<span class="sub">Sin resueltos</span>';
  const pctE = Math.round(100*t.conEspera/t.n);
  if(txt) return pdDuracion(t.prom) + ' de gestión (' + t.n + (t.n===1?' caso':' casos')
    + (t.primera!==null ? ', primera respuesta ' + pdDuracion(t.primera) : '')
    + ', total con esperas ' + pdDuracion(t.total)
    + (t.conEspera ? ', ' + pctE + '% tuvo espera' : '')
    + (t.venc ? ', ' + t.venc + ' con más de 24 h de gestión' : '') + ')';
  const col = t.prom > PD_SLA_HORAS ? '#991B1B' : (t.prom > PD_SLA_HORAS/2 ? '#8A6D23' : '#1F9254');
  return `<b style="color:${col}">${pdDuracion(t.prom)}</b> <span class="sub">de gestión</span>
    <div class="sub">${t.n} caso(s)${t.primera!==null?' · 1a respuesta '+pdDuracion(t.primera):''} · total ${pdDuracion(t.total)}</div>
    <div class="sub">${t.conEspera?`<span style="color:#5B3FA0;font-weight:700">${pctE}% tuvo espera</span> · `:''}máx. ${pdDuracion(t.max)}${t.venc?` · <span style="color:#991B1B;font-weight:700">${t.venc} con más de 24 h</span>`:''}</div>`;
}
// Esperas del período (resueltos en el período + los que siguen en consulta): por motivo y por entidad
function pdEsperasResumen(){
  const filas = (PD.resPer||[]).concat(PD.pend||[]);
  const visto = new Set(), todas = [];
  filas.forEach(r=>{ if(visto.has(r.id)) return; visto.add(r.id); pdTiempos(r).esperas.forEach(e=>todas.push(e)); });
  const porMotivo = {}, porEnt = {};
  todas.forEach(e=>{
    const k = ((PD_ESPERA[e.tipo]||{}).t || 'Sin tipo') + ' · ' + (e.motivo || 'Sin motivo');
    (porMotivo[k] = porMotivo[k] || { n:0, h:0 }); porMotivo[k].n++; porMotivo[k].h += e.h;
    if(e.tipo === 'entidad' && e.entidad){ (porEnt[e.entidad] = porEnt[e.entidad] || { n:0, h:0 }); porEnt[e.entidad].n++; porEnt[e.entidad].h += e.h; }
  });
  const motivos = Object.entries(porMotivo).map(([k,v])=>({ k, n:v.n, prom:v.h/v.n })).sort((a,b)=>b.n-a.n);
  const entidades = Object.entries(porEnt).map(([id,v])=>({ nombre:PD.entNom[id]||'—', n:v.n, prom:v.h/v.n })).sort((a,b)=>b.prom-a.prom);
  return { n:todas.length, motivos, entidades };
}
function pdEsperasHTML(pdf){
  const E = pdEsperasResumen();
  if(!E.n) return pdf ? '' : `<div class="card" style="margin-top:18px"><h2>Esperas</h2><p class="sub">No hubo clientes en espera en este período.</p></div>`;
  const tM = `<table><thead><tr><th>De quién y motivo</th><th>Veces</th><th>Espera promedio</th></tr></thead><tbody>${E.motivos.map(x=>`<tr><td>${pdEsc(x.k)}</td><td>${x.n}</td><td>${pdDuracion(x.prom)}</td></tr>`).join('')}</tbody></table>`;
  const tE = E.entidades.length ? `<table><thead><tr><th>Entidad</th><th>Veces que se esperó</th><th>Espera promedio</th></tr></thead><tbody>${E.entidades.map(x=>`<tr><td><b>${pdEsc(x.nombre)}</b></td><td>${x.n}</td><td>${pdDuracion(x.prom)}</td></tr>`).join('')}</tbody></table>` : '<p class="sub">Ninguna espera por entidad en este período.</p>';
  if(pdf) return `<h3>Esperas por motivo</h3>${tM}<h3>Entidades que más demoran en responder</h3>${tE}`;
  return `<div class="card" style="margin-top:18px"><h2>Esperas del período</h2>
    <p class="sub">Cuántas veces los clientes quedaron detenidos y cuánto duró en promedio cada espera (horas hábiles). Incluye los resueltos en el período y los que siguen en consulta.</p>
    <div class="grid2" style="gap:18px"><div><h3 style="font-size:14px;margin:0 0 8px">Por motivo</h3><div style="overflow-x:auto">${tM}</div></div>
      <div><h3 style="font-size:14px;margin:0 0 8px">Entidades que más demoran en responder</h3><div style="overflow-x:auto">${tE}</div></div></div></div>`;
}
function pdPerPeriodo(id){ return (PD.resPer||[]).filter(r=>r.resultado==='perdido' && (id===undefined || (r.analista_id||null)===id)).length; }
// Horas hábiles entre dos momentos (solo cuentan los días hábiles)
function pdHorasHabiles(desde, hasta){
  let t = new Date(desde), fin = new Date(hasta), h = 0, g = 0;
  while(t < fin && g++ < 400){
    const iso = pdISO(t), finDia = new Date(t.getFullYear(), t.getMonth(), t.getDate()+1, 0, 0, 0);
    const corte = finDia < fin ? finDia : fin;
    if(pdHabil(iso)) h += (corte - t) / 3600000;
    t = finDia;
  }
  return h;
}
function pdDuracion(h){
  if(h < 1) return Math.max(1, Math.round(h*60)) + ' min';
  if(h < 24) return Math.floor(h) + ' h ' + Math.round((h%1)*60) + ' min';
  return Math.floor(h/24) + ' d ' + Math.round(h%24) + ' h';
}
// ---------- Estados de gestión (SQL 38) ----------
const PD_GESTION = { sin_tomar:'Sin tomar', en_gestion:'En gestión', en_espera:'En espera' };
const PD_ESPERA = {
  cliente: { t:'Del cliente', m:['Documentos o desprendibles','No contesta','Firma pendiente','Autorización de consulta','Otro'] },
  entidad: { t:'De la entidad', m:['Respuesta de viabilidad','Preaprobación','Certificado de deuda','Visita o validación','Otro'] },
  asesor:  { t:'Del asesor', m:['Falta información del asesor','Otro'] },
};
const PD_ESPERA_AMAR = 48, PD_ESPERA_ROJO = 120;   // 2 y 5 días hábiles en espera
PD.ev = {}; PD.entNom = PD.entNom || {};
async function pdCargarEventos(filas){
  const ids = [...new Set((filas||[]).map(r=>r.id))].filter(id=>!(id in PD.ev));
  for(let i=0;i<ids.length;i+=120){
    const lote = ids.slice(i, i+120);
    const { data, error } = await supabase.from('produccion_eventos').select('*').in('produccion_id', lote).order('creado_en');
    if(error) return;   // sin el SQL 38: se mide como antes
    lote.forEach(id=>{ PD.ev[id] = []; });
    (data||[]).forEach(e=>{ (PD.ev[e.produccion_id] = PD.ev[e.produccion_id] || []).push(e); });
  }
}
// Notas del admin / coordinador para la analista (SQL 47)
PD.notas = {};
async function pdCargarNotas(filas){
  PD.notas = {};
  const ids = [...new Set((filas||[]).map(r=>r.id))];
  for(let i=0;i<ids.length;i+=120){
    const { data, error } = await supabase.from('produccion_notas').select('*').in('produccion_id', ids.slice(i,i+120)).order('creado_en');
    if(error){ PD.notasOff = true; return; }
    PD.notasOff = false;
    (data||[]).forEach(n=>{ (PD.notas[n.produccion_id] = PD.notas[n.produccion_id] || []).push(n); });
  }
}
function pdNotasSinVer(id){ return (PD.notas[id]||[]).filter(n=>!n.leida_en); }
function pdHoraCorta(t){ return new Date(t).toLocaleString('es-CO', { day:'2-digit', month:'short', hour:'numeric', minute:'2-digit' }); }
// Bloque de notas debajo de cada cliente
function pdNotasFilaHTML(r, editable){
  const ns = PD.notas[r.id] || []; if(!ns.length) return '';
  if(!editable){   // admin / coordinador: la última nota y si ya la vio
    const n = ns[ns.length-1];
    const est = n.respuesta ? `respondió: ${pdEsc(n.respuesta)}` : (n.leida_en ? 'vista ' + pdEsc(pdHoraCorta(n.leida_en)) : '<b style="color:#991B1B;display:inline">sin ver</b>');
    return `<div class="sla-nota pd-nota-g"><b>Nota de ${pdEsc(n.autor_nombre||'Admin')}${ns.length>1?' ('+ns.length+')':''}</b>${pdEsc(n.texto)} · ${est}</div>`;
  }
  return ns.map(n=>{
    const nueva = !n.leida_en;
    return `<div class="sla-nota pd-nota-g ${nueva?'nueva':''}"><b>${nueva?'Nota nueva de ':'Nota de '}${pdEsc(n.autor_nombre||'Admin')} · ${pdEsc(pdHoraCorta(n.creado_en))}</b>${pdEsc(n.texto)}
      ${n.respuesta ? `<div style="margin-top:4px"><b style="display:inline">Tu respuesta:</b> ${pdEsc(n.respuesta)}</div>` : `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">
        ${nueva ? `<button class="btn btn-ghost" style="padding:5px 12px" onclick="paNotaVisto(${n.id})">Visto</button>` : ''}
        <input type="text" id="paResp_${n.id}" style="flex:1;min-width:200px" placeholder="Responder (opcional)">
        <button class="btn btn-primary" style="padding:5px 12px" onclick="paNotaResponder(${n.id})">Responder</button></div>`}</div>`;
  }).join('');
}
async function paNotaVisto(nid){
  const { error } = await supabase.rpc('produccion_nota_visto', { p_id:nid });
  if(error){ alert('No se pudo marcar: ' + error.message); return; }
  await paCargar(); paRender();
}
async function paNotaResponder(nid){
  const el = document.getElementById('paResp_' + nid), t = (el && el.value || '').trim();
  if(!t){ alert('Escribe la respuesta.'); return; }
  const { error } = await supabase.rpc('produccion_nota_responder', { p_id:nid, p_texto:t });
  if(error){ alert('No se pudo enviar: ' + error.message); return; }
  await paCargar(); paRender();
}
async function pdCargarEntidadesNom(){
  if(Object.keys(PD.entNom).length) return;
  const { data } = await supabase.from('entidades').select('id,nombre');
  (data||[]).forEach(e=>{ PD.entNom[e.id] = e.nombre; });
}
// Tiempos de un cliente: total, en espera, de gestión (total - espera) y primera respuesta, en horas hábiles
function pdTiempos(r, ahora){
  ahora = ahora || new Date();
  const creado = new Date(r.created_at || (r.fecha + 'T12:00:00'));
  const resuelto = r.resultado !== 'en_consulta';
  const fin = resuelto ? (r.resuelto_en ? new Date(r.resuelto_en) : creado) : ahora;
  let ev = (PD.ev[r.id] || []).map(e=>({ estado:e.estado, tipo:e.espera_tipo, motivo:e.espera_motivo, entidad:e.espera_entidad_id, t:new Date(e.creado_en) })).sort((a,b)=>a.t-b.t);
  if(!ev.length){
    ev = [{ estado:'sin_tomar', t:creado }];
    if(!resuelto && r.gestion && r.gestion !== 'sin_tomar')
      ev.push({ estado:r.gestion, tipo:r.espera_tipo, motivo:r.espera_motivo, entidad:r.espera_entidad_id, t:new Date(r.espera_desde || r.tomado_en || creado) });
    if(resuelto && r.resuelto_en) ev.push({ estado:r.resultado, t:new Date(r.resuelto_en) });
  }
  let total = 0, espera = 0, esperaActual = null; const esperas = [];
  ev.forEach((e,i)=>{
    if(e.estado === 'radicado' || e.estado === 'perdido') return;
    const a = e.t < creado ? creado : e.t, b = i+1 < ev.length ? (ev[i+1].t > fin ? fin : ev[i+1].t) : fin;
    if(b <= a) return;
    const h = pdHorasHabiles(a, b); total += h;
    if(e.estado === 'en_espera'){
      espera += h; esperas.push({ tipo:e.tipo, motivo:e.motivo, entidad:e.entidad, h });
      if(i === ev.length-1 && !resuelto) esperaActual = { tipo:e.tipo, motivo:e.motivo, entidad:e.entidad, h };
    }
  });
  const tom = ev.find(e=>e.estado !== 'sin_tomar');
  const primera = tom ? pdHorasHabiles(creado, tom.t < creado ? creado : (tom.t > fin ? fin : tom.t)) : null;
  return { total, espera, gestion: Math.max(0, total - espera), primera, sinTomar: !tom && !resuelto, esperas, esperaActual };
}
function pdEstadoActual(r){ return r.resultado === 'en_consulta' ? (r.gestion || 'sin_tomar') : r.resultado; }
// Lista desplegable del estado (panel de la analista)
function pdSelEstadoHTML(r, notaId){
  const act = pdEstadoActual(r);
  const ops = { sin_tomar:'Sin tomar', en_gestion:'En gestión', en_espera:'En espera…', radicado:'Radicado', perdido:'Perdido' };
  return `<select class="pd-sel" style="width:auto;font-weight:700" title="Estado del cliente" onchange="paEstado('${r.id}', this.value, (document.getElementById('${notaId}')||{}).value||'')">
    ${Object.keys(ops).map(k=>`<option value="${k}" ${act===k?'selected':''}>${ops[k]}</option>`).join('')}</select>`;
}

// Estado de una fila para el SLA (el reloj de la analista se detiene mientras está en espera)
function pdSlaInfo(r, ahora){
  const T = pdTiempos(r, ahora);
  const h = T.gestion;
  const base = { h, T, venc: h > PD_SLA_HORAS, pct: Math.min(100, 100*h/PD_SLA_HORAS) };
  if(r.resultado === 'en_consulta') return Object.assign(base, { rez: r.fecha < pdHoy(), espera: r.gestion === 'en_espera' });
  return Object.assign(base, { rez:false, resuelto:true });
}
function pdSlaFilaHTML(r, ahora, nombreAsesor, editable){
  const i = pdSlaInfo(r, ahora), T = i.T, act = pdEstadoActual(r);
  const est = { sin_tomar:['con','Sin tomar'], en_gestion:['ges','En gestión'], en_espera:['esp','En espera'], radicado:['rad','Radicado'], perdido:['per','Perdido'] }[act] || ['con', act];
  const color = i.venc ? '#991B1B' : (i.pct > 60 ? '#C99A2E' : '#1F9254');
  let marca = '';
  if(r.resultado === 'en_consulta'){
    if(i.espera && T.esperaActual){
      const he = T.esperaActual.h;
      marca = he > PD_ESPERA_ROJO ? '<span class="sla-pill venc">En espera más de 5 días</span>' : (he > PD_ESPERA_AMAR ? '<span class="sla-pill rez">En espera más de 2 días</span>' : '<span class="sla-pill esp">Reloj detenido</span>');
    } else marca = i.venc ? '<span class="sla-pill venc">Pasó de 1 día</span>' : (i.rez ? '<span class="sla-pill rez">Rezagado de ayer</span>' : '<span class="sla-pill hoy">De hoy</span>');
  }
  const extraEsp = T.espera > 0 ? ' · ' + pdDuracion(T.espera) + ' en espera' : '';
  const tiempo = r.resultado === 'en_consulta'
    ? (T.sinTomar ? 'Sin tomar hace ' + pdDuracion(T.total) : 'Gestión: ' + pdDuracion(i.h) + extraEsp)
    : 'Resuelto: ' + pdDuracion(i.h) + ' de gestión' + extraEsp;
  const espera = (r.resultado === 'en_consulta' && r.gestion === 'en_espera')
    ? `<div class="sla-nota" style="border-left-color:#7C5CC4;background:#F5F1FC"><b style="color:#5B3FA0">En espera · ${pdEsc((PD_ESPERA[r.espera_tipo]||{}).t||'')}</b>${pdEsc(r.espera_motivo||'')}${r.espera_entidad_id && PD.entNom[r.espera_entidad_id] ? ' · ' + pdEsc(PD.entNom[r.espera_entidad_id]) : ''}${r.espera_nota ? ' · ' + pdEsc(r.espera_nota) : ''}${T.esperaActual ? ' · lleva ' + pdDuracion(T.esperaActual.h) : ''}${r.espera_fecha ? ' · respuesta esperada ' + pdEsc(pdDia(r.espera_fecha)) : ''}</div>`
    : '';
  return `<div class="sla-fila ${i.espera ? 'espera' : (i.venc && r.resultado==='en_consulta' ? 'vencido' : (i.rez ? 'rezagado' : ''))}${editable ? '' : ' clic'}${pdNotasSinVer(r.id).length ? ' nota-nueva' : ''}"${editable ? '' : ` onclick="pdFicha('${r.id}')" title="Clic para ver la ficha del cliente"`}>
    <div><div class="n">${pdEsc(r.cliente||'Sin nombre')}</div><div class="s">${pdCodigoHTML(r)}${r.cedula?' · '+pdEsc(r.cedula):''}</div></div>
    <div class="s">Asesor: ${pdEsc(nombreAsesor(r.asesor_id))}<br>Enviado ${pdEsc(pdDia(r.fecha))}</div>
    <div><span class="sla-pill ${est[0]}">${est[1]}</span></div>
    <div>${marca}<div class="s" style="margin-top:3px">${tiempo}</div><div class="sla-barra"><i style="width:${i.pct}%;background:${i.espera ? '#7C5CC4' : color}"></i></div></div>
    ${espera}
    ${pdNotasFilaHTML(r, editable)}
    ${editable
      ? `<div class="sla-nota"><b>Mi nota</b><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          ${pdSelEstadoHTML(r, 'slaNota_' + r.id)}
          <input type="text" id="slaNota_${r.id}" style="flex:1;min-width:220px" placeholder="Escribe aquí una nota o comentario sobre este cliente" value="${pdEsc(r.motivo||'')}" onchange="paNota('${r.id}', this.value)"></div></div>`
      : (r.motivo ? `<div class="sla-nota"><b>Nota de la analista</b>${pdEsc(r.motivo)}</div>` : '')}
    ${(r.resultado==='perdido' && (r.causales||[]).length) ? `<div class="sla-nota"><b>Causales</b>${r.causales.map(pdEsc).join(' · ')}</div>` : ''}
  </div>`;
}
function pdSlaPanelHTML(pend, resHoy, nombreAnalista, nombreAsesor, porAnalista, editable){
  const ahora = new Date(), hoy = pdHoy();
  const info = pend.map(r=>({ r, i:pdSlaInfo(r, ahora) }));
  const nHoy = info.filter(x=>!x.i.rez).length, nRez = info.filter(x=>x.i.rez).length, nVen = info.filter(x=>x.i.venc).length;
  const nEsp = info.filter(x=>x.i.espera).length, nEsp5 = info.filter(x=>x.i.espera && x.i.T.esperaActual && x.i.T.esperaActual.h > PD_ESPERA_ROJO).length;
  const nSin = info.filter(x=>x.i.T.sinTomar).length;
  const resumen = `<div class="sla-resumen">
    <div class="sla-k"><small>En consulta ahora</small><b>${pend.length}</b></div>
    <div class="sla-k"><small>Llegaron hoy</small><b>${nHoy}</b></div>
    <div class="sla-k ${nRez?'amar':''}"><small>Rezagados de días anteriores</small><b>${nRez}</b></div>
    <div class="sla-k"><small>Sin tomar</small><b>${nSin}</b></div>
    <div class="sla-k ${nVen?'rojo':''}"><small>Pasaron de 1 día de gestión</small><b>${nVen}</b></div>
    <div class="sla-k ${nEsp?'morado':''}"><small>En espera (reloj detenido)</small><b>${nEsp}</b></div>
    ${nEsp5 ? `<div class="sla-k rojo"><small>En espera más de 5 días</small><b>${nEsp5}</b></div>` : ''}
    <div class="sla-k"><small>Resueltos hoy</small><b>${resHoy.length}</b></div></div>`;
  const ids = porAnalista ? [...new Set(pend.concat(resHoy).map(r=>r.analista_id||''))] : [''];
  const bloques = ids.map(id=>{
    const p = pend.filter(r=>(porAnalista ? (r.analista_id||'') : '')===id || !porAnalista);
    const h = resHoy.filter(r=>(porAnalista ? (r.analista_id||'') : '')===id || !porAnalista);
    const ver = p.filter(r=>pdSlaInfo(r,ahora).venc).length, rez = p.filter(r=>r.fecha<hoy).length, esp = p.filter(r=>r.gestion==='en_espera').length;
    const filasP = p.map(r=>pdSlaFilaHTML(r, ahora, nombreAsesor, editable)).join('') || '<div class="sla-fila"><div class="s" style="grid-column:1/-1">Sin clientes pendientes.</div></div>';
    const filasR = h.length ? `<details class="sla-res"><summary>Resueltos hoy (${h.length}) · ver</summary>${h.map(r=>pdSlaFilaHTML(r, ahora, nombreAsesor, editable)).join('')}</details>` : '';
    const filas = filasP + filasR;
    const titulo = porAnalista ? (id ? nombreAnalista(id) : 'Sin analista asignada') : 'Mis clientes';
    return `<div class="sla-an"><header><b>${pdEsc(titulo)}</b><div class="chips">
      <span class="sla-pill con">${p.length} en consulta</span>
      ${esp?`<span class="sla-pill esp">${esp} en espera</span>`:''}
      ${rez?`<span class="sla-pill rez">${rez} rezagado(s)</span>`:''}
      ${ver?`<span class="sla-pill venc">${ver} pasó de 1 día</span>`:''}
      ${h.length?`<span class="sla-pill rad">${h.length} resuelto(s) hoy</span>`:''}
      ${(()=>{ const k = p.concat(h).reduce((a,r)=>a + pdNotasSinVer(r.id).length, 0); return k ? `<span class="sla-pill" style="background:#FFEFC7;color:#8A6D23">${k} nota(s) sin ver</span>` : ''; })()}</div></header>${filas}</div>`;
  }).join('');
  return resumen + (bloques || '<p class="sub">No hay clientes pendientes con ninguna analista.</p>');
}


// Si la cédula del cliente ya tiene un crédito radicado o desembolsado (registrado después de enviarlo a consulta),
// pasa solo a "radicado". Solo lo hace el coordinador o el admin al abrir la pantalla.
async function pdAutoRadicados(){
  const pend = PD.filas.filter(r=>r.resultado==='en_consulta' && pdDig(r.cedula));
  if(!pend.length) return;
  const { data, error } = await supabase.from('creditos_coord').select('cedula_cliente,estado,fecha_radicado,fecha_desembolso')
    .in('estado',['radicado','desembolsado']).gte('fecha_radicado', PD.ini).limit(2000);
  if(error || !data) return;
  const porCed = {};
  data.forEach(c=>{ const k = pdDig(c.cedula_cliente); if(k) (porCed[k] = porCed[k] || []).push(c); });
  const upd = [];
  pend.forEach(r=>{
    const hit = (porCed[pdDig(r.cedula)]||[]).find(c=> (c.fecha_radicado||'') >= r.fecha);
    if(hit) upd.push(r);
  });
  if(!upd.length) return;
  const res = await Promise.all(upd.map(r=>supabase.from('produccion_diaria').update({ resultado:'radicado' }).eq('id', r.id)));
  res.forEach((x,i)=>{ if(!x.error){ upd[i].resultado = 'radicado'; PD.autoN++; } });
}

// Créditos radicados en el período que NO vienen de un cliente enviado a consulta
// (asesores free, mercado natural de las analistas, oficinas aliadas, directos).
async function pdCargarExternos(){
  PD.ext = [];
  const desde = pdSumar(PD.ini, -45);
  let [rC, rP, rE] = await Promise.all([
    supabase.rpc('radicados_periodo', { p_ini: PD.ini, p_fin: PD.fin }),
    supabase.from('produccion_diaria').select('cedula,fecha').gte('fecha', desde).limit(5000),
    supabase.from('entidades').select('id,nombre'),
  ]);
  if(rC.error){   // sin el SQL 36: vista anterior (no trae analista ni nombre del titular)
    rC = await supabase.from('creditos_coord').select('*').in('estado',['radicado','desembolsado']).gte('fecha_radicado', PD.ini).lte('fecha_radicado', PD.fin).order('fecha_radicado',{ascending:false}).limit(2000);
  }
  if(rC.error || !rC.data) return;
  const ent = {}; (rE.data||[]).forEach(e=>{ ent[e.id] = e.nombre; });
  const enConsulta = {}; (rP.data||[]).forEach(r=>{ const k = pdDig(r.cedula); if(k) (enConsulta[k] = enConsulta[k]||[]).push(r.fecha); });
  const nombreDe = c => { if(c.titular_nombre) return c.titular_nombre; const x = PD.asesores.find(a=>a.id===c.titular_id) || PD.analistas.find(a=>a.id===c.titular_id) || PD.directos.find(a=>a.id===c.titular_id); return x ? x.nombre : '—'; };
  const rolDe = c => c.titular_rol || (PD.analistas.some(a=>a.id===c.titular_id) ? 'analista' : (PD.asesores.some(a=>a.id===c.titular_id) ? 'asesor' : (PD.directos.some(a=>a.id===c.titular_id) ? 'admin' : '')));
  PD.ext = rC.data.map(c=>{   // TODOS los radicados del consolidado en el período, vengan de consulta o no
    const k = pdDig(c.cedula_cliente), deConsulta = !!(k && (enConsulta[k]||[]).length);
    const rol = rolDe(c); let an = c.analista_gestion_id || null, tipo;
    if(rol==='analista'){ an = c.titular_id; tipo = 'Mercado natural de la analista'; }
    else if(rol==='asesor'){ tipo = 'Asesor'; const as = PD.asesores.find(a=>a.id===c.titular_id); an = an || (as && as.analista_id) || null; }
    else if(rol==='admin' || rol==='coordinador') tipo = 'Directo';
    else if(rol==='oficina_aliada') tipo = 'Oficina aliada';
    else tipo = 'Oficina aliada / otro';
    return { id:c.id, cliente:c.cliente, cedula:c.cedula_cliente, monto:c.monto, fecha:c.fecha_radicado, estado:c.estado, titular:nombreDe(c), tipo, analista_id:an, entidad:ent[c.entidad_id]||'—', deConsulta };
  });
}
function pdHabil(iso){ return !pdFinde(iso) && !PD.festivos.has(iso); }
function pdNombreAnalista(id){ const a = PD.analistas.find(x=>x.id===id); return a ? a.nombre : '—'; }
function pdDiasHabiles(hoy){ const l=[]; for(let x=PD.ini; x<=PD.fin && x<=hoy; x=pdSumar(x,1)){ if(pdHabil(x)) l.push(x); } return l; }
function pdCuenta(filas){ return { n:filas.length, con:filas.filter(r=>r.resultado==='en_consulta').length, rad:filas.filter(r=>r.resultado==='radicado').length, per:filas.filter(r=>r.resultado==='perdido').length, ver:filas.filter(r=>r.verificado).length }; }

function pdRender(){
  const hoy = pdHoy(), auto = pdEsAuto(), gestor = pdEsGestor();
  const asIds = new Set(PD.asesores.map(a=>a.id));
  const filasAs = PD.filas.filter(r=>asIds.has(r.asesor_id));
  const filasDir = PD.filas.filter(r=>!asIds.has(r.asesor_id));
  const habilesPeriodo = pdDiasHabiles(hoy);
  const metaPeriodo = PD.meta * habilesPeriodo.length;

  // ---------- Formulario ----------
  const ro = !gestor; // sin editar resultado/analista/verificado
  const optsAnalista = sel => `<option value="">Sin analista</option>` + PD.analistas.map(a=>`<option value="${a.id}" ${a.id===sel?'selected':''}>${pdEsc(a.nombre)}</option>`).join('');
  const ases0 = PD.asesores[0];
  const form = PD.opts.soloLectura ? '' : `
    <div class="card">
      <h2>${auto?'Mis clientes listos para consulta':'Registrar cliente listo para consulta'}</h2>
      <p class="sub">Cuenta cuando el cliente ya envió toda la información para pasarlo al analista. El código del CRM no se puede repetir.${auto?' Registra cada cliente el mismo día. El coordinador lo verifica contra el CRM.':''}</p>
      ${auto && PD.fecha!==hoy ? '<div class="note">Solo puedes registrar clientes en el día de hoy. Cambia a la vista Día y pulsa "Hoy".</div>' : ''}
      <div class="grid3">
        <div><label>Asesor</label><select id="pdAsesor" ${auto?'disabled':''} onchange="pdCambiaAsesor()">${PD.asesores.map(a=>`<option value="${a.id}">${pdEsc(a.nombre)}</option>`).join('')}${PD.directos.length?`<optgroup label="Clientes directos (no cuentan a ningún asesor)">${PD.directos.map(a=>`<option value="${a.id}">${pdEsc(a.nombre)} (directo)</option>`).join('')}</optgroup>`:''}</select></div>
        <div><label>Analista que lo gestiona</label><select id="pdAnalista">${optsAnalista(PD.opts.analistaDefault || (ases0 && ases0.analista_id) || '')}</select></div>
        <div><label>Código del CRM${pdEsAuto() ? '' : ' (opcional si es externo)'}</label><input type="text" id="pdCodigo" placeholder="${pdEsAuto() ? 'Ej: OPP-08123' : 'Ej: OPP-08123 · vacío si aún no está en el CRM'}"></div>
        <div><label>Cédula (para detectar la radicación)</label><input type="text" id="pdCedula" inputmode="numeric" placeholder="Opcional, recomendada"></div>
        <div><label>Cliente (opcional)</label><input type="text" id="pdCliente" placeholder="Nombre"></div>
        <div><label>Canal de ingreso</label><select id="pdCanal">${Object.keys(PD_CANALES).map(k=>`<option value="${k}">${PD_CANALES[k]}</option>`).join('')}</select></div>
      </div>
      <div class="row-actions"><button class="btn btn-primary" onclick="pdAgregar()">+ Registrar</button></div>
      <div class="msg" id="pdMsg"></div>
    </div>`;

  // ---------- Controles de período ----------
  const rango = { ini:PD.ini, fin:PD.fin };
  const meta = pdEsGestor() && PD.opts.puedeConfigurar !== false ? `
      <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin:10px 0 4px;padding:12px 14px;background:#F7FBFC;border-radius:12px">
        <div style="max-width:190px"><label>Meta diaria por asesor</label><input type="number" min="0" id="pdMeta" value="${PD.meta}"></div>
        <button class="btn btn-ghost" onclick="pdGuardarMeta()">Guardar meta</button>
        <span class="sub" style="margin:0">Clientes listos para consulta por día hábil. 0 = sin meta. El cambio aplica a todos los días de la pantalla, también a los anteriores.</span>
      </div><div class="msg" id="pdMsg2"></div>` : (PD.meta ? `<div class="sub" style="margin:10px 0 4px">Meta diaria: <b>${PD.meta}</b> clientes listos para consulta por día hábil.</div>` : `<div class="note">La meta diaria todavía no está definida.</div>`);

  const controles = `
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
        <div class="pd-vista">
          <button class="${PD.vista==='dia'?'on':''}" onclick="pdVista('dia')">Día</button>
          <button class="${PD.vista==='semana'?'on':''}" onclick="pdVista('semana')">Semana</button>
          <button class="${PD.vista==='mes'?'on':''}" onclick="pdVista('mes')">Mes</button>
        </div>
        <button class="btn btn-ghost" onclick="pdMover(-1)">&larr; Anterior</button>
        <button class="btn btn-ghost" onclick="pdMover(1)">Siguiente &rarr;</button>
        <button class="btn btn-ghost" onclick="pdIr('${hoy}')">Hoy</button>
        <input type="date" id="pdFecha" value="${PD.fecha}" onchange="pdIr(this.value)" style="max-width:170px">
        <button class="btn btn-primary" onclick="pdDescargar()">Descargar informe PDF</button>
        ${pdEsGestor() ? '<button class="btn btn-ghost" onclick="pdResumenWA()">Resumen para WhatsApp</button>' : ''}
      </div>
      <div style="font-weight:700;text-transform:capitalize;margin:6px 0 2px">${pdEsc(pdEtiqueta(PD.vista, rango))}</div>
      <div class="sub" style="margin:0 0 4px">${habilesPeriodo.length} día(s) hábil(es) transcurrido(s). Fines de semana y festivos no cuentan.</div>`;

  // ---------- Tabla por asesor ----------
  const filasAsesor = PD.asesores.map(a=>{
    const mias = PD.filas.filter(r=>r.asesor_id===a.id);
    const c = pdCuenta(mias);
    const diasMeta = PD.meta ? habilesPeriodo.filter(x=> mias.filter(r=>r.fecha===x).length >= PD.meta).length : null;
    const cumpl = metaPeriodo ? Math.round(100*c.n/metaPeriodo) : null;
    const prom = habilesPeriodo.length ? (c.n/habilesPeriodo.length).toFixed(1).replace('.',',') : '0';
    const barra = cumpl===null ? '' : `<div class="pd-barra ${cumpl>=100?'':'bajo'}" style="margin-top:4px"><div style="width:${Math.min(100,cumpl)}%"></div></div>`;
    return `<tr><td><b>${pdEsc(a.nombre)}</b></td>
      <td class="pd-celda">${c.n}</td>
      <td>${metaPeriodo ? c.n+' de '+metaPeriodo+' ('+cumpl+'%)'+barra : '—'}</td>
      <td>${prom}</td><td>${diasMeta===null?'—':diasMeta+' de '+habilesPeriodo.length}</td>
      <td>${c.con}</td><td>${c.rad}</td><td>${c.per}</td><td>${pdPct(c.rad,c.n)}</td><td>${c.ver}</td></tr>`;
  }).join('') || '<tr><td colspan="10" style="text-align:center;color:var(--muted)">No hay asesores activos.</td></tr>';
  const tot = pdCuenta(filasAs);
  const filaTotal = PD.asesores.length>1 ? `<tr style="font-weight:700;background:#F7FBFC"><td>Total</td><td class="pd-celda">${tot.n}</td><td>${metaPeriodo ? tot.n+' de '+(metaPeriodo*PD.asesores.length) : '—'}</td><td></td><td></td><td>${tot.con}</td><td>${tot.rad}</td><td>${tot.per}</td><td>${pdPct(tot.rad,tot.n)}</td><td>${tot.ver}</td></tr>` : '';

  // ---------- Matriz por día (semana) ----------
  let matriz = '';
  if(PD.vista==='semana'){
    const dias = []; for(let x=PD.ini; x<=PD.fin; x=pdSumar(x,1)){ if(pdHabil(x)) dias.push(x); }
    matriz = `<h3 style="margin:18px 0 6px;font-size:14px">Clientes por día</h3><div style="overflow-x:auto"><table>
      <thead><tr><th>Asesor</th>${dias.map(x=>`<th class="pd-celda">${pdEsc(pdDia(x))}</th>`).join('')}</tr></thead><tbody>
      ${PD.asesores.map(a=>`<tr><td><b>${pdEsc(a.nombre)}</b></td>${dias.map(x=>{
        if(x>hoy) return '<td class="pd-celda" style="color:var(--muted)">·</td>';
        const n = PD.filas.filter(r=>r.asesor_id===a.id && r.fecha===x).length;
        const ok = PD.meta && n>=PD.meta;
        return `<td class="pd-celda"><span class="pd-tag ${ok?'pd-ok':(PD.meta?'pd-am':'')}">${n}</span></td>`;}).join('')}</tr>`).join('')}
      </tbody></table></div>`;
  }

  // ---------- Detalle del día ----------
  let detalle = '';
  if(PD.vista==='dia'){
    detalle = `<h3 style="margin:18px 0 6px;font-size:14px">Clientes del día</h3>` + (PD.filas.length ? PD.asesores.concat(filasDir.length ? [{ id:'__directos', nombre:'Directos (sin asesor)' }] : []).map(a=>{
      const lista = a.id==='__directos' ? filasDir : PD.filas.filter(r=>r.asesor_id===a.id); if(!lista.length) return '';
      return `<div style="padding:8px 0;border-bottom:1px solid var(--border)"><b>${pdEsc(a.nombre)}</b> <span class="sub">(${lista.length})</span>` + lista.map(r=>`
        <div class="pd-fila" style="padding-left:12px">
          <div><b>${pdCodigoHTML(r)}</b> · ${pdEsc(r.cliente||'Sin nombre')}${r.cedula?` <span class="sub">· ${pdEsc(r.cedula)}</span>`:''}
            ${(!r.codigo_crm && !ro) ? `<input class="pd-mot" style="width:150px;margin-left:6px" type="text" placeholder="Poner código CRM" onchange="pdPonerCodigo('${r.id}', this.value)">` : ''}
            <span class="pd-tag" style="margin-left:6px">${pdEsc(PD_CANALES[r.canal]||r.canal)}</span>
            <span class="sub" style="margin-left:6px">Analista: ${pdEsc(pdNombreAnalista(r.analista_id))}</span></div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          ${ro ? `<span class="pd-tag ${r.resultado==='radicado'?'pd-ok':(r.resultado==='perdido'?'pd-no':'')}">${PD_RESULTADOS[r.resultado]}</span>${r.verificado?' <span class="pd-tag pd-ok">Verificado</span>':' <span class="pd-tag">Por verificar</span>'}${r.motivo?` <span class="sub">${pdEsc(r.motivo)}</span>`:''}${(auto && !r.verificado)?` <a href="#" onclick="pdBorrar('${r.id}');return false" style="color:#991B1B;font-size:12px;text-decoration:none">Quitar</a>`:''}` : `
            <select class="pd-sel" title="Analista" onchange="pdAnalistaFila('${r.id}', this.value)">${optsAnalista(r.analista_id||'')}</select>
            <select class="pd-sel" onchange="pdResultado('${r.id}', this.value)">${Object.keys(PD_RESULTADOS).map(k=>`<option value="${k}" ${r.resultado===k?'selected':''}>${PD_RESULTADOS[k]}</option>`).join('')}</select>
            <input class="pd-mot" type="text" placeholder="Motivo si se perdió o dudó" value="${pdEsc(r.motivo||'')}" onchange="pdMotivo('${r.id}', this.value)">
            <label style="display:flex;align-items:center;gap:4px;margin:0;font-size:11px;text-transform:none;letter-spacing:0"><input type="checkbox" style="width:auto" ${r.verificado?'checked':''} onchange="pdVerificar('${r.id}', this.checked)"> Verificado</label>
            <a href="#" onclick="pdBorrar('${r.id}');return false" style="color:#991B1B;font-size:12px;text-decoration:none">Quitar</a>`}
          </div></div>`).join('') + '</div>';
    }).join('') : '<p class="sub">Sin registros este día.</p>');
  }

  const rendimiento = `
    <div class="card" style="margin-top:18px">
      <h2>Rendimiento por asesor</h2>
      <p class="sub">Clientes listos para consulta y lo que pasó con ellos. Elige día, semana o mes.</p>
      ${filasDir.length?`<div class="note" style="margin-top:0">Clientes directos (sin asesor) en este período: <b>${filasDir.length}</b>. No cuentan para ninguna meta de asesor, pero sí para la producción de la analista.</div>`:''}
      ${meta}${controles}
      <div style="overflow-x:auto;margin-top:8px"><table>
        <thead><tr><th>Asesor</th><th>Enviados</th><th>Cumplimiento de la meta</th><th>Promedio por día hábil</th><th>Días con meta</th><th>En consulta</th><th>Radicados</th><th>Perdidos</th><th>% radicados</th><th>Verificados</th></tr></thead>
        <tbody>${filasAsesor}${filaTotal}</tbody></table></div>
      ${matriz}${detalle}
    </div>`;

  // ---------- SLA de analistas ----------
  let sla = '';
  if(!auto && !PD.opts.soloLectura){
    const nomAs = id => { const a = PD.asesores.find(x=>x.id===id); if(a) return a.nombre; const d = PD.directos.find(x=>x.id===id); return d ? d.nombre+' (directo)' : 'Directo'; };
    sla = `<div class="card" style="margin-top:18px">
      <h2>Clientes con cada analista y tiempo en consulta</h2>
      <p class="sub">Todo lo que sigue en consulta, de cualquier día, más lo que se resolvió hoy. El tiempo cuenta solo horas hábiles (sin fines de semana ni festivos) y la alerta roja sale cuando un cliente lleva más de ${PD_SLA_HORAS} horas sin resolverse. Lo de días anteriores aparece como rezagado. Debajo de cada cliente verás la nota o comentario que dejó la analista.</p>
      ${pdSlaPanelHTML(PD.pend, PD.resHoy, pdNombreAnalista, nomAs, true)}
    </div>`;
  }

  // ---------- Producción de analistas ----------
  let analistas = '';
  if(!auto && !PD.opts.soloLectura){
    const ids = [...new Set(PD.analistas.map(a=>a.id).concat(PD.filas.map(r=>r.analista_id).filter(Boolean), (PD.resPer||[]).map(r=>r.analista_id).filter(Boolean), (PD.ext||[]).map(e=>e.analista_id).filter(Boolean)))];
    const ext = PD.ext || [];
    const lineas = ids.map(id=>({ id, nombre:pdNombreAnalista(id), c:pdCuenta(PD.filas.filter(r=>r.analista_id===id)) }));
    const sin = PD.filas.filter(r=>!r.analista_id); if(sin.length) lineas.push({ id:null, nombre:'Sin analista', c:pdCuenta(sin) });
    if(ext.some(e=>!e.analista_id) && !sin.length) lineas.push({ id:null, nombre:'Sin analista asignada', c:pdCuenta([]) });
    const filasAn = lineas.map(x=>`<tr><td><b>${pdEsc(x.nombre)}</b></td><td class="pd-celda">${x.c.n}</td><td>${x.c.con}</td><td>${x.c.per}</td><td>${pdPct(x.c.per,x.c.n)}</td><td style="font-weight:800;font-size:15px">${pdRadPeriodo(x.id)}</td><td>${pdTiempoCelda(pdTiempoResp(x.id))}</td></tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--muted)">Sin registros en este período.</td></tr>';
    const filasExt = ext.map(e=>`<tr><td>${pdEsc(pdDia(e.fecha))}</td><td><b>${pdEsc(e.cliente||'Sin nombre')}</b><div class="sub">${pdEsc(e.cedula||'')}</div></td><td>${pdEsc(e.titular)}<div class="sub">${pdEsc(e.tipo)}${e.deConsulta?' · vino de consulta':''}</div></td><td>${pdEsc(e.entidad)}</td><td>${e.analista_id ? pdEsc(pdNombreAnalista(e.analista_id)) : '<span class="sub">Sin analista</span>'}</td><td><span class="pd-tag ${e.estado==='desembolsado'?'pd-ok':''}">${e.estado==='desembolsado'?'Desembolsado':'Radicado'}</span></td></tr>`).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--muted)">No hay créditos radicados en este período.</td></tr>';
    analistas = `
    <div class="card" style="margin-top:18px">
      <h2>Producción de analistas</h2>
      <p class="sub">De los clientes que los asesores enviaron a consulta en este período, cuántos pasaron a radicación o a perdidos, por analista. ${PD.autoN?`<b>${PD.autoN} cliente(s) pasaron solos a radicado porque su cédula ya tiene un crédito radicado.</b>`:''}</p>
      <div style="overflow-x:auto"><table>
        <thead><tr><th>Analista</th><th>Recibidos de asesores</th><th>En consulta</th><th>Perdidos</th><th>% perdidos</th><th>Radicados en el período</th><th>Tiempo de respuesta (sin esperas)</th></tr></thead>
        <tbody>${filasAn}</tbody></table></div>
      ${(()=>{ const t = pdTiempoResp(); return t.n ? `<div class="note"><b>Tiempo promedio del equipo:</b> ${pdTiempoCelda(t, true)}. Se mide en horas hábiles (sin sábados, domingos ni festivos), desde que el asesor envía el cliente hasta que la analista lo marca como radicado o perdido, descontando el tiempo en espera del cliente, la entidad o el asesor. Solo clientes resueltos en este período.</div>` : ''; })()}
      <div class="note"><b>Radicados en el período</b> sale del consolidado: todo crédito con fecha de radicación dentro del período que esté asignado a la analista (como titular, como analista que lo gestionó o como analista asignada del asesor), sin importar la fuente ni cuándo se creó el cliente. Recibidos, en consulta y perdidos son de los clientes enviados a consulta en este período.</div>
    </div>
    ${pdEsperasHTML(false)}
    <div class="card" style="margin-top:18px">
      <h2>Créditos radicados en el período</h2>
      <p class="sub">Tomados del consolidado. Cada uno suma a la analista asignada, venga o no de la lista de consulta.</p>
      <div style="overflow-x:auto"><table>
        <thead><tr><th>Fecha</th><th>Cliente</th><th>Titular</th><th>Entidad</th><th>Analista</th><th>Estado</th></tr></thead>
        <tbody>${filasExt}</tbody></table></div>
    </div>`;
  }

  const canales = Object.keys(PD_CANALES).map(k=>{
    const n = PD.filas.filter(r=>r.canal===k).length;
    return n ? `<span class="pd-tag" style="margin:0 6px 6px 0">${PD_CANALES[k]}: ${n}</span>` : '';
  }).join('');
  const bloqueCanales = canales ? `<div class="card" style="margin-top:18px"><h2>Por canal de ingreso</h2><p class="sub">Clientes enviados a consulta en este período.</p>${canales}</div>` : '';

  PD.el.innerHTML = form + rendimiento + sla + analistas + bloqueCanales + pdMensajesHTML();
}

function pdMsg(id, texto, ok){
  const m = document.getElementById(id); if(!m) return;
  m.className = 'msg ' + (ok?'ok':'err'); m.textContent = texto; m.style.display = 'block';
}
async function pdVista(v){ PD.vista = v; await pdCargar(); pdRender(); }
async function pdIr(iso){ if(!iso) return; PD.fecha = iso; await pdCargar(); pdRender(); }
async function pdMover(n){
  const d = pdParse(PD.fecha);
  if(PD.vista==='dia') PD.fecha = pdSumar(PD.fecha, n);
  else if(PD.vista==='semana') PD.fecha = pdSumar(PD.fecha, 7*n);
  else PD.fecha = pdISO(new Date(d.getFullYear(), d.getMonth()+n, 1, 12));
  await pdCargar(); pdRender();
}
function pdCambiaAsesor(){
  const a = PD.asesores.find(x=>x.id===document.getElementById('pdAsesor').value);
  const sel = document.getElementById('pdAnalista');
  if(sel) sel.value = a ? (a.analista_id || '') : '';   // directo: sin analista por defecto, hay que elegirla
}
async function pdAgregar(){
  const asesor_id = document.getElementById('pdAsesor').value;
  const codigo = document.getElementById('pdCodigo').value.trim().toUpperCase();
  const cedula = pdDig(document.getElementById('pdCedula').value) || null;
  const cliente = document.getElementById('pdCliente').value.trim() || null;
  const canal = document.getElementById('pdCanal').value;
  const analista_id = document.getElementById('pdAnalista').value || null;
  if(!asesor_id){ pdMsg('pdMsg','Elige el asesor.', false); return; }
  // El asesor siempre escribe el código. El admin o coordinador puede enviar sin código un cliente externo
  // que aún no está en el CRM; en ese caso la cédula y el nombre son obligatorios para poder seguirlo.
  if(!codigo && pdEsAuto()){ pdMsg('pdMsg','Escribe el código del CRM.', false); return; }
  if(!codigo && (!cedula || !cliente)){ pdMsg('pdMsg','Sin código del CRM, escribe la cédula y el nombre del cliente para poder seguirlo.', false); return; }
  if(!PD.asesores.some(a=>a.id===asesor_id) && !analista_id){ pdMsg('pdMsg','Para un cliente directo, elige la analista que lo va a gestionar.', false); return; }
  const dia = pdEsAuto() ? pdHoy() : (PD.vista==='dia' ? PD.fecha : pdHoy());
  if(pdEsAuto() && PD.fecha !== pdHoy() && PD.vista==='dia'){ pdMsg('pdMsg','Solo puedes registrar clientes en el día de hoy.', false); return; }
  const { error } = await supabase.from('produccion_diaria').insert({
    fecha: dia, asesor_id, codigo_crm: codigo || null, cedula, cliente, canal, analista_id, registrado_por: PD.perfilId });
  if(error){
    pdMsg('pdMsg', error.code==='23505' ? 'Ese código ya está registrado.' : (error.code==='23502' ? 'Para enviar sin código del CRM falta ejecutar el SQL 39.' : 'No se pudo guardar: '+error.message), false);
    return;
  }
  if(pdEsAuto()) PD.fecha = pdHoy();
  await pdCargar(); pdRender();
  pdMsg('pdMsg', codigo ? 'Registrado.' : 'Registrado sin código del CRM. Pónselo cuando el cliente sea viable.', true);
}
function pdCodigoHTML(r){ return r.codigo_crm ? pdEsc(r.codigo_crm||'Sin código CRM') : '<span style="color:#8A6D23">Sin código CRM</span>'; }
async function pdPonerCodigo(id, v){
  const c = (v||'').trim().toUpperCase(); if(!c) return;
  const { error } = await supabase.from('produccion_diaria').update({ codigo_crm:c }).eq('id', id);
  if(error){ alert(error.code==='23505' ? 'Ese código ya está registrado en otro cliente.' : 'No se pudo guardar: '+error.message); return; }
  const r = PD.filas.find(x=>x.id===id); if(r) r.codigo_crm = c;
  pdRender();
}
async function pdActualiza(id, campos){
  const { error } = await supabase.from('produccion_diaria').update(campos).eq('id', id);
  if(error){ alert('No se pudo guardar: '+error.message); await pdCargar(); pdRender(); return false; }
  const r = PD.filas.find(x=>x.id===id); if(r) Object.assign(r, campos);
  return true;
}
async function pdResultado(id, v){
  if(v==='perdido' && typeof abrirModalPerdido==='function'){
    const r = PD.filas.find(x=>x.id===id) || {};
    abrirModalPerdido(id, { motivo:r.motivo, onCancel:()=>pdRender(), onDone: async()=>{ await pdCargar(); pdRender(); } });
    return;
  }
  let ok = await pdActualiza(id,{ resultado:v, causales:[], entidades_revisadas:[] });
  if(!ok){ await pdCargar(); ok = await pdActualiza(id,{ resultado:v }); }   // sin el SQL 34 todavía
  if(ok) pdRender();
}
async function pdVerificar(id, v){ if(await pdActualiza(id,{ verificado:!!v })) pdRender(); }
async function pdAnalistaFila(id, v){ if(await pdActualiza(id,{ analista_id: v||null })) pdRender(); }
async function pdMotivo(id, t){ await pdActualiza(id,{ motivo: t.trim()||null }); }
async function pdBorrar(id){
  if(!confirm('¿Quitar este registro? Si fue un error de digitación, el código quedará libre para registrarlo de nuevo.')) return;
  const { error } = await supabase.from('produccion_diaria').delete().eq('id', id);
  if(error){ alert('No se pudo quitar: '+error.message); return; }
  await pdCargar(); pdRender();
}
async function pdGuardarMeta(){
  const v = Math.max(0, parseInt(document.getElementById('pdMeta').value, 10) || 0);
  const { error } = await supabase.rpc('fijar_meta_diaria', { p_valor: v });
  if(error){ pdMsg('pdMsg2','No se pudo guardar: '+error.message, false); return; }
  PD.meta = v; pdRender(); pdMsg('pdMsg2','Meta guardada.', true);
}

/* =====================================================================
   Vista de la ANALISTA: clientes que los asesores le enviaron a consulta
   montarProduccionAnalista(elemento, { analistaId: PERFIL.id })
   Ella marca si cada cliente pasó a radicado o a perdido (con el motivo).
   ===================================================================== */
const PA = { el:null, opts:{}, vista:'dia', fecha:null, filas:[], nombres:{}, ini:null, fin:null };

async function montarProduccionAnalista(el, opts){
  PA.el = el; PA.opts = opts || {}; PA.vista = 'dia'; PA.fecha = pdHoy();
  el.innerHTML = '<div class="card"><p class="sub">Cargando…</p></div>';
  await paCargar(); paRender();
}
async function paCargar(){
  const r = pdRango(PA.vista, PA.fecha); PA.ini = r.ini; PA.fin = r.fin;
  const [rP, rN] = await Promise.all([
    supabase.from('produccion_diaria').select('*').eq('analista_id', PA.opts.analistaId).gte('fecha',PA.ini).lte('fecha',PA.fin).order('created_at'),
    supabase.rpc('asesores_nombres'),
  ]);
  PA.filas = rP.data || [];
  PA.nombres = {}; (rN.data||[]).forEach(a=>{ PA.nombres[a.id] = a.nombre; });
  const ini = new Date(); ini.setHours(0,0,0,0);
  const [rE, rH, rF] = await Promise.all([
    supabase.from('produccion_diaria').select('*').eq('analista_id', PA.opts.analistaId).eq('resultado','en_consulta').order('created_at').limit(500),
    supabase.from('produccion_diaria').select('*').eq('analista_id', PA.opts.analistaId).in('resultado',['radicado','perdido']).gte('resuelto_en', ini.toISOString()).limit(200),
    supabase.from('festivos').select('fecha'),
  ]);
  PA.pend = rE.data || []; PA.resHoy = rH.error ? [] : (rH.data || []);
  if(typeof bvCargarTextos==='function') await bvCargarTextos();
  PD.festivos = new Set((rF.data||[]).map(x=>x.fecha));
  PD.ev = {};
  await Promise.all([pdCargarEventos(PA.pend.concat(PA.resHoy)), pdCargarEntidadesNom(), pdCargarNotas(PA.pend.concat(PA.resHoy))]);
}
function paRender(){
  const hoy = pdHoy(), c = pdCuenta(PA.filas);
  const asesores = [...new Set(PA.filas.map(r=>r.asesor_id))];
  const filasAs = asesores.map(id=>{ const k = pdCuenta(PA.filas.filter(r=>r.asesor_id===id));
    return `<tr><td><b>${pdEsc(PA.nombres[id]||'—')}</b></td><td class="pd-celda">${k.n}</td><td>${k.con}</td><td>${k.rad}</td><td>${k.per}</td></tr>`; }).join('')
    || '<tr><td colspan="5" style="text-align:center;color:var(--muted)">Ningún asesor te ha enviado clientes en este período.</td></tr>';
  const lista = PA.filas.slice().sort((a,b)=> (a.resultado==='en_consulta'?0:1)-(b.resultado==='en_consulta'?0:1)).map(r=>`
    <div class="pd-fila">
      <div><b>${pdCodigoHTML(r)}</b> · ${pdEsc(r.cliente||'Sin nombre')}${r.cedula?` <span class="sub">· ${pdEsc(r.cedula)}</span>`:''}
        <span class="sub" style="margin-left:6px">Asesor: ${pdEsc(PA.nombres[r.asesor_id]||'—')} · ${pdEsc(PD_CANALES[r.canal]||r.canal)} · ${pdEsc(pdDia(r.fecha))}</span></div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        ${pdSelEstadoHTML(r, 'paMot_' + r.id)}
        <input class="pd-mot" id="paMot_${r.id}" type="text" placeholder="Nota o motivo (lo ve el coordinador)" value="${pdEsc(r.motivo||'')}"
          onchange="paNota('${r.id}', this.value)">
      </div></div>`).join('') || '<p class="sub">Sin clientes en este período.</p>';
  const slaMio = `<div class="card" style="margin-bottom:18px"><h2>Mis clientes pendientes y tiempo en consulta</h2>
      <p class="sub">Todo lo que tienes en consulta, de cualquier día. Cambia el estado a <b>En gestión</b> apenas lo tomes y a <b>En espera</b> cuando dependas del cliente, la entidad o el asesor: mientras está en espera tu reloj se detiene. Si pasa de ${PD_SLA_HORAS} horas hábiles de gestión, sale en rojo.</p>
      ${pdSlaPanelHTML(PA.pend||[], PA.resHoy||[], ()=>'', id=>PA.nombres[id]||'—', false, true)}</div>`;
  const saludo = (typeof bienvenidaAnalistaHTML==='function') ? bienvenidaAnalistaHTML(PA.opts.nombre, PA.pend||[], PA.resHoy||[], PA.nombres) : '';
  const nNuevas = (PA.pend||[]).concat(PA.resHoy||[]).reduce((a,r)=>a + pdNotasSinVer(r.id).length, 0);
  const alertaNotas = nNuevas ? `<div class="pd-alerta-nota">Tienes ${nNuevas} nota${nNuevas>1?'s':''} nueva${nNuevas>1?'s':''} del admin o del coordinador. Las ves resaltadas en amarillo en tus clientes pendientes: márcalas como vistas o respóndelas.</div>` : '';
  PA.el.innerHTML = alertaNotas + saludo + slaMio + `
    <div class="card">
      <h2>Clientes que me enviaron los asesores</h2>
      <p class="sub">Clientes que ya enviaron toda la información y te asignaron para consulta. Marca cuáles pasaron a radicado y cuáles se perdieron, con el motivo.</p>
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
        <div class="pd-vista">
          <button class="${PA.vista==='dia'?'on':''}" onclick="paVista('dia')">Día</button>
          <button class="${PA.vista==='semana'?'on':''}" onclick="paVista('semana')">Semana</button>
          <button class="${PA.vista==='mes'?'on':''}" onclick="paVista('mes')">Mes</button>
        </div>
        <button class="btn btn-ghost" onclick="paMover(-1)">&larr; Anterior</button>
        <button class="btn btn-ghost" onclick="paMover(1)">Siguiente &rarr;</button>
        <button class="btn btn-ghost" onclick="paIr('${hoy}')">Hoy</button>
      </div>
      <div style="font-weight:700;text-transform:capitalize;margin:6px 0 10px">${pdEsc(pdEtiqueta(PA.vista,{ini:PA.ini,fin:PA.fin}))}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">
        <span class="pd-tag" style="font-size:13px">Recibidos: ${c.n}</span>
        <span class="pd-tag" style="font-size:13px">En consulta: ${c.con}</span>
        <span class="pd-tag pd-ok" style="font-size:13px">Radicados: ${c.rad} (${pdPct(c.rad,c.n)})</span>
        <span class="pd-tag pd-no" style="font-size:13px">Perdidos: ${c.per} (${pdPct(c.per,c.n)})</span>
      </div>
      <div style="overflow-x:auto"><table>
        <thead><tr><th>Asesor</th><th>Enviados a ti</th><th>En consulta</th><th>Radicados</th><th>Perdidos</th></tr></thead>
        <tbody>${filasAs}</tbody></table></div>
      <h3 style="margin:18px 0 6px;font-size:14px">Clientes</h3>
      ${lista}
    </div>`;
}
async function paVista(v){ PA.vista = v; await paCargar(); paRender(); }
async function paIr(iso){ PA.fecha = iso; await paCargar(); paRender(); }
async function paMover(n){
  const d = pdParse(PA.fecha);
  if(PA.vista==='dia') PA.fecha = pdSumar(PA.fecha, n);
  else if(PA.vista==='semana') PA.fecha = pdSumar(PA.fecha, 7*n);
  else PA.fecha = pdISO(new Date(d.getFullYear(), d.getMonth()+n, 1, 12));
  await paCargar(); paRender();
}
async function paNota(id, texto){
  const r = (PA.pend||[]).concat(PA.resHoy||[], PA.filas).find(x=>x.id===id); if(!r) return;
  const { error } = await supabase.rpc('analista_marcar_resultado', { p_id:id, p_resultado:r.resultado, p_motivo:(texto||'').trim() || null });
  if(error){ alert('No se pudo guardar la nota: '+error.message); return; }
  // Escribir una nota en un cliente sin tomar lo pasa a "En gestión"
  if(r.resultado==='en_consulta' && (r.gestion||'sin_tomar')==='sin_tomar'){ await supabase.rpc('analista_gestion', { p_id:id, p_gestion:'en_gestion' }); delete PD.ev[id]; }
  await paCargar(); paRender();
}
async function paEstado(id, v, nota){
  if(v === 'radicado' || v === 'perdido') return paMarcar(id, v, nota);
  if(v === 'en_espera') return abrirModalEspera(id);
  const { error } = await supabase.rpc('analista_gestion', { p_id:id, p_gestion:v });
  if(error){ alert('No se pudo guardar: ' + error.message + ' (¿ya ejecutaste el SQL 38?)'); }
  delete PD.ev[id]; await paCargar(); paRender();
}
const PDE = { tipo:'cliente' };
async function abrirModalEspera(id){
  const r = (PA.pend||[]).concat(PA.resHoy||[], PA.filas||[]).find(x=>x.id===id) || {};
  PDE.id = id; PDE.tipo = r.espera_tipo || 'cliente';
  if(!PDE.entidades){ const { data } = await supabase.rpc('entidades_para_revision'); PDE.entidades = data || Object.keys(PD.entNom).map(k=>({ id:k, nombre:PD.entNom[k] })); }
  let ov = document.getElementById('pdEspOv');
  if(!ov){ ov = document.createElement('div'); ov.id = 'pdEspOv'; ov.className = 'pd-ov'; document.body.appendChild(ov); }
  ov.style.display = 'flex';
  ov.innerHTML = `<div class="pd-modal">
    <h2>Poner en espera</h2>
    <p class="sub" style="margin:0">${pdEsc(r.cliente||'')}. Mientras esté en espera tu reloj de gestión se detiene.</p>
    <label>¿De quién estás esperando?</label>
    <div class="pd-tipos">${Object.keys(PD_ESPERA).map(k=>`<button type="button" class="pd-tipo ${PDE.tipo===k?'on':''}" onclick="pdeTipo('${k}')">${PD_ESPERA[k].t}</button>`).join('')}</div>
    <label>Motivo</label><select id="pdeMot"></select>
    <div id="pdeEntBox"><label>Entidad</label><select id="pdeEnt"><option value="">Escoge la entidad</option>${(PDE.entidades||[]).map(e=>`<option value="${e.id}" ${r.espera_entidad_id===e.id?'selected':''}>${pdEsc(e.nombre)}</option>`).join('')}</select></div>
    <label>Nota (qué falta exactamente)</label><input type="text" id="pdeNota" value="${pdEsc(r.espera_nota||'')}" placeholder="Ej: cliente manda el desprendible en la tarde">
    <label>¿Para cuándo esperas la respuesta? (opcional)</label><input type="date" id="pdeFecha" value="${r.espera_fecha||''}">
    <div class="msg" id="pdeMsg" style="display:none"></div>
    <div class="row-actions" style="margin-top:16px"><button class="btn btn-primary" onclick="pdeGuardar()">Poner en espera</button>
      <button class="btn btn-ghost" onclick="pdeCerrar()">Cancelar</button></div></div>`;
  pdeTipo(PDE.tipo, r.espera_motivo);
}
function pdeTipo(t, motivo){
  PDE.tipo = t;
  document.querySelectorAll('#pdEspOv .pd-tipo').forEach((b,i)=>b.classList.toggle('on', Object.keys(PD_ESPERA)[i]===t));
  document.getElementById('pdeMot').innerHTML = PD_ESPERA[t].m.map(m=>`<option ${m===motivo?'selected':''}>${pdEsc(m)}</option>`).join('');
  document.getElementById('pdeEntBox').style.display = t==='entidad' ? 'block' : 'none';
}
function pdeCerrar(){ const ov = document.getElementById('pdEspOv'); if(ov) ov.style.display = 'none'; paRender(); }
async function pdeGuardar(){
  const m = document.getElementById('pdeMsg');
  const motivo = document.getElementById('pdeMot').value, nota = document.getElementById('pdeNota').value.trim();
  const ent = PDE.tipo==='entidad' ? (document.getElementById('pdeEnt').value || null) : null;
  if(motivo==='Otro' && !nota){ m.className='msg err'; m.textContent='Si el motivo es "Otro", escribe en la nota qué falta.'; m.style.display='block'; return; }
  const { error } = await supabase.rpc('analista_gestion', { p_id:PDE.id, p_gestion:'en_espera', p_tipo:PDE.tipo, p_motivo:motivo, p_entidad:ent, p_nota:nota||null, p_fecha:document.getElementById('pdeFecha').value||null });
  if(error){ m.className='msg err'; m.textContent='No se pudo guardar: ' + error.message + ' (¿ya ejecutaste el SQL 38?)'; m.style.display='block'; return; }
  document.getElementById('pdEspOv').style.display = 'none';
  delete PD.ev[PDE.id]; await paCargar(); paRender();
}
async function paMarcar(id, resultado, motivo){
  const prev = (PA.pend||[]).concat(PA.resHoy||[], PA.filas).find(x=>x.id===id);
  if(resultado==='perdido' && (!prev || prev.resultado!=='perdido') && typeof abrirModalPerdido==='function'){
    abrirModalPerdido(id, { motivo:(motivo||'').trim(), onCancel:()=>paRender(), onDone: async()=>{ await paCargar(); paRender(); } });
    return;
  }
  if(resultado!=='perdido'){
    const r2 = await supabase.rpc('analista_marcar_resultado2', { p_id:id, p_resultado:resultado, p_motivo:(motivo||'').trim()||null, p_causales:null, p_entidades:null });
    if(!r2.error){ await paCargar(); paRender(); return; }
  }
  const { error } = await supabase.rpc('analista_marcar_resultado', { p_id:id, p_resultado:resultado, p_motivo:(motivo||'').trim() || null });
  if(error){ alert('No se pudo guardar: '+error.message); await paCargar(); paRender(); return; }
  await paCargar(); paRender();
}


/* =====================================================================
   Informe en PDF del período elegido (día, semana o mes)
   Se abre el diálogo de impresión del navegador: elegir "Guardar como PDF".
   ===================================================================== */
function pdInformeHTML(){
  const hoy = pdHoy(), auto = pdEsAuto();
  const asIds = new Set(PD.asesores.map(a=>a.id));
  const filasAs = PD.filas.filter(r=>asIds.has(r.asesor_id));
  const filasDir = PD.filas.filter(r=>!asIds.has(r.asesor_id));
  const hab = pdDiasHabiles(hoy), metaPer = PD.meta * hab.length;
  const tot = pdCuenta(filasAs), todo = pdCuenta(PD.filas);
  const nomOrigen = id => { const a = PD.asesores.find(x=>x.id===id); if(a) return a.nombre; const d = PD.directos.find(x=>x.id===id); return d ? d.nombre+' (directo)' : 'Directo'; };
  const titulo = { dia:'Informe diario', semana:'Informe semanal', mes:'Informe mensual' }[PD.vista];
  const etiqueta = pdEtiqueta(PD.vista, { ini:PD.ini, fin:PD.fin });
  const pctMeta = metaPer && PD.asesores.length ? Math.round(100*tot.n/(metaPer*PD.asesores.length)) : null;

  const kp = `<div class="kp">
    <div><small>Enviados a consulta</small><b>${tot.n}</b></div>
    <div><small>Cumplimiento de la meta</small><b>${pctMeta===null?'—':pctMeta+'%'}</b></div>
    <div><small>Radicados</small><b class="ok">${(PD.ext||[]).length}</b></div>
    <div><small>En consulta</small><b>${tot.con}</b></div>
    <div><small>Perdidos</small><b class="no">${tot.per}</b></div></div>`;

  // Gráfico: enviados por asesor contra la meta del período
  const max = Math.max(1, metaPer, ...PD.asesores.map(a=>filasAs.filter(r=>r.asesor_id===a.id).length));
  const filaH = 24, Wg = 640, Lg = 170, Rg = 40;
  const graf = PD.asesores.map((a,i)=>{
    const n = filasAs.filter(r=>r.asesor_id===a.id).length, w = (Wg-Lg-Rg)*n/max, y = i*filaH;
    const ok = metaPer && n>=metaPer;
    return `<text x="0" y="${y+16}" font-size="11" fill="#16293A">${pdEsc(a.nombre)}</text>
      <rect x="${Lg}" y="${y+4}" width="${Math.max(2,w)}" height="14" rx="3" fill="${ok?'#1F9254':'#0E6472'}"/>
      <text x="${Lg+Math.max(2,w)+6}" y="${y+16}" font-size="11" font-weight="700" fill="#16293A">${n}</text>`;
  }).join('');
  const xm = Lg + (Wg-Lg-Rg)*metaPer/max;
  const lineaM = metaPer ? `<line x1="${xm}" x2="${xm}" y1="0" y2="${PD.asesores.length*filaH}" stroke="#C0392B" stroke-width="1.5" stroke-dasharray="5 3"/><text x="${xm}" y="${PD.asesores.length*filaH+13}" text-anchor="middle" font-size="10" fill="#C0392B" font-weight="700">Meta: ${metaPer}</text>` : '';
  const grafico = `<svg viewBox="0 0 ${Wg} ${PD.asesores.length*filaH+18}" style="width:100%;height:auto">${graf}${lineaM}</svg>`;

  const filasA = PD.asesores.map(a=>{
    const mias = filasAs.filter(r=>r.asesor_id===a.id), c = pdCuenta(mias);
    const dm = PD.meta ? hab.filter(x=>mias.filter(r=>r.fecha===x).length>=PD.meta).length : null;
    return `<tr><td><b>${pdEsc(a.nombre)}</b></td><td>${c.n}</td><td>${metaPer?pdPct(c.n,metaPer):'—'}</td><td>${hab.length?(c.n/hab.length).toFixed(1).replace('.',','):'0'}</td><td>${dm===null?'—':dm+' de '+hab.length}</td><td>${c.con}</td><td>${c.rad}</td><td>${c.per}</td><td>${pdPct(c.rad,c.n)}</td></tr>`;
  }).join('');
  const tablaA = `<table><thead><tr><th>Asesor</th><th>Enviados</th><th>% de la meta</th><th>Prom. por día hábil</th><th>Días con meta</th><th>En consulta</th><th>Radicados</th><th>Perdidos</th><th>% radicados</th></tr></thead><tbody>${filasA}
    <tr class="tt"><td>Total asesores</td><td>${tot.n}</td><td>${metaPer&&PD.asesores.length?pdPct(tot.n,metaPer*PD.asesores.length):'—'}</td><td></td><td></td><td>${tot.con}</td><td>${tot.rad}</td><td>${tot.per}</td><td>${pdPct(tot.rad,tot.n)}</td></tr></tbody></table>`;

  // Evolución por día (semana y mes)
  let porDia = '';
  if(PD.vista!=='dia'){
    const filasD = []; for(let x=PD.ini; x<=PD.fin && x<=hoy; x=pdSumar(x,1)){ if(!pdHabil(x)) continue;
      const n = filasAs.filter(r=>r.fecha===x).length, mt = PD.meta*PD.asesores.length;
      filasD.push(`<tr><td>${pdEsc(pdDia(x))}</td><td>${n}</td><td>${mt||'—'}</td><td>${mt?pdPct(n,mt):'—'}</td></tr>`); }
    porDia = `<h3>Evolución por día</h3><table><thead><tr><th>Día</th><th>Enviados (asesores)</th><th>Meta del equipo</th><th>Cumplimiento</th></tr></thead><tbody>${filasD.join('')||'<tr><td colspan="4">Sin días hábiles transcurridos.</td></tr>'}</tbody></table>`;
  }

  // Analistas
  let analistas = '';
  if(!auto){
    const ids = [...new Set(PD.analistas.map(a=>a.id).concat(PD.filas.map(r=>r.analista_id).filter(Boolean), (PD.resPer||[]).map(r=>r.analista_id).filter(Boolean), (PD.ext||[]).map(e=>e.analista_id).filter(Boolean)))];
    const ls = ids.map(id=>({ id, n:pdNombreAnalista(id), c:pdCuenta(PD.filas.filter(r=>r.analista_id===id)), t:pdRadPeriodo(id) }));
    const sin = PD.filas.filter(r=>!r.analista_id); if(sin.length) ls.push({ id:null, n:'Sin analista', c:pdCuenta(sin), t:pdRadPeriodo(null) });
    analistas = `<h3>Producción de analistas</h3><table><thead><tr><th>Analista</th><th>Recibidos de asesores</th><th>En consulta</th><th>Perdidos</th><th>% perdidos</th><th>Radicados en el período</th><th>Tiempo de respuesta (sin esperas)</th></tr></thead><tbody>${ls.map(x=>`<tr><td><b>${pdEsc(x.n)}</b></td><td>${x.c.n}</td><td>${x.c.con}</td><td>${x.c.per}</td><td>${pdPct(x.c.per,x.c.n)}</td><td><b>${x.t||0}</b></td><td>${pdTiempoCelda(pdTiempoResp(x.id))}</td></tr>`).join('')||'<tr><td colspan="7">Sin registros.</td></tr>'}</tbody></table>
    <p class="nota">${(()=>{ const t = pdTiempoResp(); return t.n ? '<b>Tiempo promedio del equipo:</b> ' + pdTiempoCelda(t, true) + '. En horas hábiles, desde el envío del asesor hasta que la analista lo marca radicado o perdido, descontando las esperas. ' : ''; })()}Radicados en el período: del consolidado, todo crédito radicado dentro del período asignado a la analista, sin importar la fuente ni la fecha en que se creó el cliente.</p>`;
  }

  const cn = Object.keys(PD_CANALES).map(k=>({ n:PD_CANALES[k], c:pdCuenta(PD.filas.filter(r=>r.canal===k)) })).filter(x=>x.c.n);
  const canales = `<h3>Por canal de ingreso</h3><table><thead><tr><th>Canal</th><th>Enviados</th><th>Radicados</th><th>Perdidos</th><th>% radicados</th></tr></thead><tbody>${cn.map(x=>`<tr><td>${pdEsc(x.n)}</td><td>${x.c.n}</td><td>${x.c.rad}</td><td>${x.c.per}</td><td>${pdPct(x.c.rad,x.c.n)}</td></tr>`).join('')||'<tr><td colspan="5">Sin registros.</td></tr>'}</tbody></table>`;

  const det = PD.filas.slice().sort((a,b)=> a.fecha.localeCompare(b.fecha) || (a.created_at||'').localeCompare(b.created_at||''));
  const detalle = `<h3>Detalle de clientes (${det.length})</h3><table><thead><tr><th>Fecha</th><th>Código</th><th>Cliente</th><th>Asesor</th>${auto?'':'<th>Analista</th>'}<th>Canal</th><th>Resultado</th><th>Motivo</th></tr></thead><tbody>${det.map(r=>`<tr><td>${pdEsc(pdDia(r.fecha))}</td><td>${pdEsc(r.codigo_crm||'Sin código CRM')}</td><td>${pdEsc(r.cliente||'—')}</td><td>${pdEsc(nomOrigen(r.asesor_id))}</td>${auto?'':`<td>${pdEsc(pdNombreAnalista(r.analista_id))}</td>`}<td>${pdEsc(PD_CANALES[r.canal]||r.canal)}</td><td>${pdEsc(PD_RESULTADOS[r.resultado])}</td><td>${pdEsc(r.motivo||'')}</td></tr>`).join('')||'<tr><td colspan="8">Sin clientes en este período.</td></tr>'}</tbody></table>`;

  const ext = PD.ext || [];
  const extBloque = auto ? '' : `<h3>Créditos radicados en el período (${ext.length})</h3>
    <table><thead><tr><th>Fecha</th><th>Cliente</th><th>Cédula</th><th>Titular</th><th>Tipo</th><th>Entidad</th><th>Analista</th><th>Estado</th></tr></thead><tbody>${ext.map(e=>`<tr><td>${pdEsc(pdDia(e.fecha))}</td><td>${pdEsc(e.cliente||'—')}</td><td>${pdEsc(e.cedula||'—')}</td><td>${pdEsc(e.titular)}</td><td>${pdEsc(e.tipo)}${e.deConsulta?' (consulta)':''}</td><td>${pdEsc(e.entidad)}</td><td>${e.analista_id?pdEsc(pdNombreAnalista(e.analista_id)):'Sin analista'}</td><td>${e.estado==='desembolsado'?'Desembolsado':'Radicado'}</td></tr>`).join('')||'<tr><td colspan="8">Ninguno en este período.</td></tr>'}</tbody></table>`;

  const dirNota = filasDir.length ? `<p class="nota"><b>Clientes directos:</b> ${filasDir.length} cliente(s) sin asesor (mercado natural). No cuentan para ninguna meta de asesor, pero sí para la analista, y aparecen en las tablas de analistas, canales y detalle.</p>` : '';

  return `<div class="band"><img src="logo-credixpertos.png" alt="Credixpertos"><div class="t"><b>${titulo} de gestión</b><span>${pdEsc(etiqueta)}</span></div></div>
    ${kp}
    <h3>Enviados a consulta por asesor</h3>${grafico}
    <h3>Rendimiento por asesor</h3>${tablaA}
    ${porDia}${analistas}${auto ? '' : pdEsperasHTML(true)}${extBloque}${canales}${dirNota}
    ${detalle}
    <p class="nota">Listo para consulta: el cliente ya envió toda la información para pasarlo al analista. ${PD.meta?`Meta diaria: ${PD.meta} por asesor por día hábil (${hab.length} día(s) hábil(es) transcurrido(s) en el período).`:'Meta diaria sin definir.'} Informe generado el ${new Date().toLocaleString('es-CO')}.</p>`;
}
function pdDescargar(){
  let doc = document.getElementById('pdPrintDoc');
  if(!doc){ doc = document.createElement('div'); doc.id = 'pdPrintDoc'; document.body.appendChild(doc); }
  doc.innerHTML = pdInformeHTML();
  const tituloAntes = document.title;
  const nombre = { dia:'diario', semana:'semanal', mes:'mensual' }[PD.vista];
  document.title = 'Informe_gestion_'+nombre+'_'+PD.ini + (PD.vista==='dia' ? '' : '_a_'+PD.fin);
  document.body.classList.add('pd-imprimiendo');
  const limpiar = ()=>{ document.body.classList.remove('pd-imprimiendo'); document.title = tituloAntes; window.removeEventListener('afterprint', limpiar); };
  window.addEventListener('afterprint', limpiar);
  setTimeout(()=>window.print(), 150);   // da tiempo a que el logo cargue
}


/* =====================================================================
   Mensajes del saludo diario (solo administrador): se editan aquí y los
   ven los asesores y las analistas en su panel.
   ===================================================================== */
PD.msgTextos = null;
function pdMensajesHTML(){
  if(!PD.opts.editarMensajes || typeof BV_DEFAULT === 'undefined') return '';
  const t = PD.msgTextos || {};
  const lista = (k) => ((Array.isArray(t[k]) && t[k].length) ? t[k] : BV_DEFAULT[k]).join('\n');
  const ta = (id, valor, filas) => `<textarea id="${id}" rows="${filas}" style="width:100%;font-family:inherit;font-size:13px;padding:10px 12px;border:1px solid var(--border);border-radius:10px;resize:vertical">${pdEsc(valor)}</textarea>`;
  return `<div class="card" style="margin-top:18px">
    <h2>Mensajes del saludo diario</h2>
    <p class="sub">Lo que ven los asesores y las analistas al entrar a su panel. Escribe una frase por línea: cada día se muestra una distinta. Los recordatorios salen todos los días, completos.</p>
    <div class="grid2">
      <div><label>Frases de apertura · asesores (una por línea)</label>${ta('msgAperturaAsesor', lista('aperturaAsesor'), 4)}</div>
      <div><label>Frases de apertura · analistas (una por línea)</label>${ta('msgAperturaAnalista', lista('aperturaAnalista'), 4)}</div>
    </div>
    <div style="margin-top:14px"><label>Recordatorios para los asesores (uno por línea)</label>${ta('msgRecordatorios', lista('recordatoriosAsesor'), 5)}</div>
    <div class="grid2" style="margin-top:14px">
      <div><label>Aviso especial para asesores (opcional)</label>${ta('msgAvisoAsesor', t.avisoAsesor||'', 3)}</div>
      <div><label>Aviso especial para analistas (opcional)</label>${ta('msgAvisoAnalista', t.avisoAnalista||'', 3)}</div>
    </div>
    <div class="note">Los avisos salen resaltados arriba en el saludo y se quedan hasta que los borres. Úsalos para algo puntual, por ejemplo "Hoy cierre de mes: todos a radicar".</div>
    <div class="row-actions"><button class="btn btn-primary" onclick="pdGuardarMensajes()">Guardar mensajes</button>
      <button class="btn btn-ghost" onclick="pdRestaurarMensajes()">Volver a los mensajes originales</button></div>
    <div class="msg" id="pdMsgBienv" style="display:none"></div>
  </div>`;
}
async function pdCargarMensajes(){
  if(!PD.opts.editarMensajes) return;
  const { data } = await supabase.from('mensajes_bienvenida').select('textos').maybeSingle();
  PD.msgTextos = (data && data.textos) || {};
}
async function pdGuardarMensajes(){
  const lineas = id => document.getElementById(id).value.split('\n').map(x=>x.trim()).filter(Boolean);
  const textos = {
    aperturaAsesor: lineas('msgAperturaAsesor'), aperturaAnalista: lineas('msgAperturaAnalista'),
    recordatoriosAsesor: lineas('msgRecordatorios'),
    avisoAsesor: document.getElementById('msgAvisoAsesor').value.trim(),
    avisoAnalista: document.getElementById('msgAvisoAnalista').value.trim(),
  };
  const { error } = await supabase.rpc('fijar_mensajes_bienvenida', { p_textos: textos });
  if(error){ pdMsg('pdMsgBienv', 'No se pudo guardar (¿ya ejecutaste el SQL 33?): '+error.message, false); return; }
  PD.msgTextos = textos;
  pdMsg('pdMsgBienv', 'Guardado. Los asesores y las analistas lo verán al abrir o actualizar su panel (se refresca cada minuto).', true);
}
async function pdRestaurarMensajes(){
  if(!confirm('¿Volver a los mensajes originales? Se borran tus frases, recordatorios y avisos.')) return;
  const { error } = await supabase.rpc('fijar_mensajes_bienvenida', { p_textos: {} });
  if(error){ pdMsg('pdMsgBienv', 'No se pudo restaurar: '+error.message, false); return; }
  PD.msgTextos = {}; pdRender();
}


/* =====================================================================
   Resumen para el grupo de WhatsApp (texto corto, fácil de leer en el chat)
   Se copia y se pega en el grupo. Usa el formato de WhatsApp: *negrita*.
   ===================================================================== */
function pdWhatsappTexto(){
  const hoy = pdHoy(), ahora = new Date();
  const asIds = new Set(PD.asesores.map(a=>a.id));
  const filasAs = PD.filas.filter(r=>asIds.has(r.asesor_id));
  const hab = pdDiasHabiles(hoy), metaPer = PD.meta * Math.max(1, hab.length);
  const tot = pdCuenta(filasAs), todo = pdCuenta(PD.filas);
  const metaEq = metaPer * PD.asesores.length;
  const titulo = { dia:'Gestión del día', semana:'Gestión de la semana', mes:'Gestión del mes' }[PD.vista];
  const cuando = PD.vista==='dia' ? pdParse(PD.ini).toLocaleDateString('es-CO',{ weekday:'long', day:'numeric', month:'long' }) : pdEtiqueta(PD.vista,{ini:PD.ini,fin:PD.fin});
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const L = [];
  L.push('*CREDIXPERTOS · ' + titulo.toUpperCase() + '*');
  L.push(cap(cuando));
  L.push('');
  L.push('*Equipo comercial*');
  L.push('Clientes enviados a consulta: *' + tot.n + '*' + (metaEq ? ' de ' + metaEq + ' (' + pdPct(tot.n, metaEq) + ')' : ''));
  const ext = PD.ext || [];
  L.push('Radicados en el período: *' + ext.length + '*');
  L.push('En consulta ahora: ' + todo.con + ' | Perdidos: ' + pdPerPeriodo());
  const aIds = [...new Set(PD.analistas.map(a=>a.id).concat(ext.map(e=>e.analista_id).filter(Boolean)))];
  const porAn = aIds.map(id=>({ n:pdNombreAnalista(id), v:pdRadPeriodo(id) })).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
  const sinAn = pdRadPeriodo(null);
  if(porAn.length || sinAn){
    L.push('');
    L.push('*Radicados por analista*');
    porAn.forEach(x=>L.push('- ' + x.n + ': *' + x.v + '*'));
    if(sinAn) L.push('- Sin analista asignada: ' + sinAn);
  }
  const tIds = [...new Set((PD.resPer||[]).map(r=>r.analista_id).filter(Boolean))];
  const tLs = tIds.map(id=>({ n:pdNombreAnalista(id), t:pdTiempoResp(id) })).filter(x=>x.t.n).sort((a,b)=>a.t.prom-b.t.prom);
  if(tLs.length){
    L.push('');
    L.push('*Tiempo promedio de gestión* (sin contar esperas)');
    tLs.forEach(x=>L.push('- ' + x.n + ': *' + pdDuracion(x.t.prom) + '* (' + x.t.n + (x.t.n===1?' caso':' casos') + (x.t.conEspera ? ', ' + x.t.conEspera + ' con espera' : '') + (x.t.venc ? ', ' + x.t.venc + ' con más de 24 h' : '') + ')'));
  }
  const ahoraWA = new Date(), espWA = (PD.pend||[]).filter(r=>r.gestion==='en_espera');
  if(espWA.length){
    const tipos = {}; espWA.forEach(r=>{ const k = (PD_ESPERA[r.espera_tipo]||{}).t || 'Otro'; tipos[k] = (tipos[k]||0)+1; });
    const largos = espWA.filter(r=>{ const t = pdTiempos(r, ahoraWA).esperaActual; return t && t.h > PD_ESPERA_ROJO; }).length;
    L.push('');
    L.push('*En espera ahora:* ' + espWA.length + ' (' + Object.entries(tipos).map(([k,v])=>k.toLowerCase() + ': ' + v).join(', ') + ')' + (largos ? ' | *' + largos + ' con más de 5 días*' : ''));
  }
  const entWA = pdEsperasResumen().entidades.slice(0,3);
  if(entWA.length){ L.push('Entidades que más demoran: ' + entWA.map(x=>x.nombre + ' (' + pdDuracion(x.prom) + ')').join(', ')); }
  L.push('');
  L.push('*Asesores* (enviados a consulta' + (metaPer ? ', meta ' + metaPer : '') + ')');
  const filas = PD.asesores.map(a=>({ a, n: filasAs.filter(r=>r.asesor_id===a.id).length })).sort((x,y)=>y.n-x.n || x.a.nombre.localeCompare(y.a.nombre));
  filas.forEach((x,i)=>{
    let est = '';
    if(metaPer){ est = x.n >= metaPer ? ' - meta cumplida' : (x.n === 0 ? ' - sin registros' : ' - faltan ' + (metaPer - x.n)); }
    L.push((i+1) + '. ' + x.a.nombre + ': *' + x.n + '*' + est);
  });
  if(PD.vista==='dia' && PD.ini===hoy && (PD.pend||[]).concat(PD.resHoy||[]).length){
    L.push('');
    L.push('*Analistas* (casos en este momento)');
    const ids = [...new Set((PD.pend||[]).concat(PD.resHoy||[]).map(r=>r.analista_id||''))];
    ids.forEach(id=>{
      const p = (PD.pend||[]).filter(r=>(r.analista_id||'')===id), h = (PD.resHoy||[]).filter(r=>(r.analista_id||'')===id);
      const venc = p.filter(r=>pdSlaInfo(r, ahora).venc).length;
      const rad = h.filter(r=>r.resultado==='radicado').length, per = h.filter(r=>r.resultado==='perdido').length;
      L.push('- ' + (id ? pdNombreAnalista(id) : 'Sin analista') + ': ' + p.length + (p.length===1 ? ' pendiente' : ' pendientes') + (venc ? ' (' + venc + ' con más de 1 día)' : '') + ' | hoy: ' + rad + (rad===1 ? ' radicado' : ' radicados') + ', ' + per + (per===1 ? ' perdido' : ' perdidos'));
    });
  }
  L.push('');
  L.push(tot.n >= metaEq && metaEq ? 'Meta del equipo cumplida. Buen trabajo.' : 'Cada cliente cuenta. A seguir con toda.');
  return L.join('\n');
}
function pdResumenWA(){
  const texto = pdWhatsappTexto();
  let ov = document.getElementById('pdWAOverlay');
  if(!ov){ ov = document.createElement('div'); ov.id = 'pdWAOverlay'; document.body.appendChild(ov); }
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(10,37,64,.55);z-index:90;display:flex;align-items:center;justify-content:center;padding:20px';
  ov.onclick = e => { if(e.target===ov) ov.style.display='none'; };
  ov.innerHTML = `<div style="background:#fff;border-radius:16px;max-width:560px;width:100%;max-height:90vh;overflow:auto;padding:22px 24px">
    <h2 style="margin:0 0 4px">Resumen para WhatsApp</h2>
    <p class="sub" style="margin:0 0 10px">Revísalo, ajusta lo que quieras, copia y pégalo en el grupo.</p>
    <textarea id="pdWAtexto" rows="18" style="width:100%;font-family:Consolas,monospace;font-size:13px;padding:10px 12px;border:1px solid var(--border);border-radius:10px">${pdEsc(texto)}</textarea>
    <div class="row-actions" style="margin-top:12px"><button class="btn btn-primary" onclick="pdCopiarWA()">Copiar</button>
      <button class="btn btn-ghost" onclick="pdAbrirWA()">Abrir WhatsApp</button>
      <button class="btn btn-ghost" onclick="document.getElementById('pdWAOverlay').style.display='none'">Cerrar</button></div>
    <div class="msg" id="pdWAmsg" style="display:none"></div></div>`;
}
function pdCopiarWA(){
  const t = document.getElementById('pdWAtexto'); t.select();
  (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(()=>pdMsg('pdWAmsg','Copiado. Pégalo en el grupo de WhatsApp.', true))
    .catch(()=>{ try{ document.execCommand('copy'); pdMsg('pdWAmsg','Copiado. Pégalo en el grupo de WhatsApp.', true); }catch(e){ pdMsg('pdWAmsg','Selecciona el texto y copia con Ctrl+C.', false); } });
}
function pdAbrirWA(){ window.open('https://wa.me/?text=' + encodeURIComponent(document.getElementById('pdWAtexto').value), '_blank'); }

/* =====================================================================
   Ficha del cliente (clic en una fila del SLA, vista de admin y coordinador)
   ===================================================================== */
const PDF_EST = { sin_tomar:['Enviado a consulta','#6B7A89'], en_gestion:['La analista lo tomó (en gestión)','#1F9254'], en_espera:['Puesto en espera','#7C5CC4'], radicado:['Radicado','#0E6472'], perdido:['Perdido','#991B1B'] };
function pdfFila(id){ return (PD.pend||[]).concat(PD.resHoy||[], PD.resPer||[], PD.filas||[]).find(x=>x.id===id); }
function pdfNombre(id){
  if(!id) return '';
  const a = (PD.analistas||[]).find(x=>x.id===id) || (PD.asesores||[]).find(x=>x.id===id) || (PD.directos||[]).find(x=>x.id===id);
  return a ? a.nombre : '';
}
function pdfHora(t){ return new Date(t).toLocaleString('es-CO', { weekday:'short', day:'2-digit', month:'short', hour:'numeric', minute:'2-digit' }); }
function pdfPesos(v){ const n = Number(v)||0; return '$' + n.toLocaleString('es-CO', { maximumFractionDigits:0 }); }
async function pdFicha(id){
  const r = pdfFila(id); if(!r) return;
  let ov = document.getElementById('pdFichaOv');
  if(!ov){
    ov = document.createElement('div'); ov.id = 'pdFichaOv'; ov.className = 'pd-ov'; document.body.appendChild(ov);
    ov.addEventListener('click', e=>{ if(e.target === ov) pdfCerrar(); });
    document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && ov.style.display !== 'none') pdfCerrar(); });
  }
  ov.style.display = 'flex';
  ov.innerHTML = '<div class="pd-modal pdf-modal"><p class="sub">Cargando ficha…</p></div>';
  delete PD.ev[id];
  const ced = r.cedula ? [...new Set([String(r.cedula), pdDig(r.cedula)])] : [];
  const [, , rc] = await Promise.all([
    pdCargarEventos([r]).then(pdCargarEntidadesNom),
    supabase.from('produccion_notas').select('*').eq('produccion_id', r.id).order('creado_en').then(x=>{ if(x.error) PD.notasOff = true; else { PD.notasOff = false; PD.notas[r.id] = x.data || []; } }),
    ced.length ? supabase.from('creditos_coord').select('*').in('cedula_cliente', ced).order('fecha_radicado', { ascending:false }).limit(20) : Promise.resolve({ data:[] }),
  ]);
  pdfPintar(r, (rc && rc.data) || []);
}
function pdfPintar(r, creditos){
  const ov = document.getElementById('pdFichaOv'); if(!ov) return;
  const ahora = new Date(), i = pdSlaInfo(r, ahora), T = i.T, act = pdEstadoActual(r);
  const est = { sin_tomar:['con','Sin tomar'], en_gestion:['ges','En gestión'], en_espera:['esp','En espera'], radicado:['rad','Radicado'], perdido:['per','Perdido'] }[act] || ['con', act];
  const nomAs = (()=>{ const n = pdfNombre(r.asesor_id); if(n) return n + ((PD.directos||[]).some(d=>d.id===r.asesor_id) ? ' (directo)' : ''); return 'Directo'; })();
  const k = (t, v)=>`<div class="pdf-k"><small>${t}</small><b>${v}</b></div>`;
  const datos = [
    k('Asesor', pdEsc(nomAs)),
    k('Analista', pdEsc(pdNombreAnalista(r.analista_id) || 'Sin asignar')),
    k('Enviado a consulta', pdEsc(r.created_at ? pdfHora(r.created_at) : pdDia(r.fecha))),
    k('Tiempo de gestión', pdDuracion(T.gestion)),
    k('Tiempo en espera', T.espera > 0 ? pdDuracion(T.espera) : '—'),
    k('Primera respuesta', T.primera == null ? 'Aún sin tomar' : pdDuracion(T.primera)),
    k('Tiempo total', pdDuracion(T.total)),
    r.resuelto_en ? k('Resuelto', pdEsc(pdfHora(r.resuelto_en))) : '',
  ].join('');
  const espera = (r.resultado === 'en_consulta' && r.gestion === 'en_espera') ? `<div class="pdf-sec"><h3>En espera ahora</h3>
    <div class="sla-nota" style="border-left-color:#7C5CC4;background:#F5F1FC"><b style="color:#5B3FA0">${pdEsc((PD_ESPERA[r.espera_tipo]||{}).t||'')}</b>${pdEsc(r.espera_motivo||'')}${r.espera_entidad_id && PD.entNom[r.espera_entidad_id] ? ' · ' + pdEsc(PD.entNom[r.espera_entidad_id]) : ''}${r.espera_nota ? ' · ' + pdEsc(r.espera_nota) : ''}${T.esperaActual ? ' · lleva ' + pdDuracion(T.esperaActual.h) : ''}${r.espera_fecha ? ' · respuesta esperada ' + pdEsc(pdDia(r.espera_fecha)) : ''}</div></div>` : '';
  // Historial
  let ev = (PD.ev[r.id] || []).slice().sort((a,b)=>new Date(a.creado_en) - new Date(b.creado_en));
  if(!ev.length || ev[0].estado !== 'sin_tomar') ev.unshift({ estado:'sin_tomar', creado_en: r.created_at || (r.fecha + 'T12:00:00'), creado_por: r.creado_por || null });
  const hist = ev.map(e=>{
    const d = PDF_EST[e.estado] || [e.estado, '#16293A'];
    let det = '';
    if(e.estado === 'en_espera') det = [ (PD_ESPERA[e.espera_tipo]||{}).t, e.espera_motivo, e.espera_entidad_id && PD.entNom[e.espera_entidad_id], e.nota ].filter(Boolean).map(pdEsc).join(' · ');
    else if(e.nota) det = pdEsc(e.nota);
    const quien = pdfNombre(e.creado_por);
    return `<li style="--c:${d[1]}"><b>${d[0]}</b>${det ? ' · ' + det : ''}<div class="t">${pdEsc(pdfHora(e.creado_en))}${quien ? ' · ' + pdEsc(quien) : ''}</div></li>`;
  }).join('');
  const causales = (r.causales||[]).length ? `<div class="pdf-sec"><h3>Causales de pérdida</h3><div class="sla-nota">${r.causales.map(pdEsc).join(' · ')}${(r.entidades_revisadas||[]).length ? '<br><b>Entidades revisadas</b>' + r.entidades_revisadas.map(x=>pdEsc(PD.entNom[x]||x)).join(' · ') : ''}</div></div>` : '';
  const cred = `<div class="pdf-sec"><h3>En el consolidado</h3>${creditos.length
    ? `<table class="pdf-tab"><tr><th>Entidad</th><th>Monto</th><th>Estado</th><th>Radicado</th><th>Desembolso</th></tr>${creditos.map(c=>`<tr><td>${pdEsc(PD.entNom[c.entidad_id]||'—')}</td><td>${pdfPesos(c.monto)}</td><td>${pdEsc(c.estado==='desembolsado'?'Desembolsado':(c.estado==='radicado'?'Radicado':c.estado||'—'))}</td><td>${c.fecha_radicado?pdEsc(pdDia(c.fecha_radicado)):'—'}</td><td>${c.fecha_desembolso?pdEsc(pdDia(c.fecha_desembolso)):'—'}</td></tr>`).join('')}</table>`
    : '<p class="sub" style="margin:0">Esta cédula todavía no tiene créditos radicados en el consolidado.</p>'}</div>`;
  const gestor = pdEsGestor();
  const ns = PD.notas[r.id] || [];
  const hilo = ns.map(n=>`<li style="--c:#C99A2E"><b>${pdEsc(n.autor_nombre||'Admin')}:</b> ${pdEsc(n.texto)}
      <div class="t">${pdEsc(pdfHora(n.creado_en))} · ${n.leida_en ? 'Vista ' + pdEsc(pdfHora(n.leida_en)) : '<b style="color:#991B1B">Sin ver todavía</b>'}</div>
      ${n.respuesta ? `<div style="margin-top:4px;padding:6px 10px;background:#F2F8FA;border-radius:8px"><b>Respuesta de la analista:</b> ${pdEsc(n.respuesta)} <span class="t">· ${pdEsc(pdfHora(n.respondida_en))}</span></div>` : ''}</li>`).join('');
  const notas = gestor ? `<div class="pdf-sec"><h3>Notas para la analista</h3>
      ${PD.notasOff ? '<p class="sub" style="margin:0">Para enviar notas a la analista falta ejecutar el SQL 47 en Supabase.</p>' : `
      ${hilo ? `<ul class="pdf-tl">${hilo}</ul>` : '<p class="sub" style="margin:0 0 6px">Todavía no le has dejado notas en este cliente.</p>'}
      ${r.analista_id ? `<textarea id="pdfNota" rows="2" placeholder="Escribe la nota para ${pdEsc(pdNombreAnalista(r.analista_id))}. Le saldrá como alerta en su panel."></textarea>
      <div class="row-actions" style="margin-top:8px"><button class="btn btn-primary" onclick="pdfEnviarNota('${r.id}')">Enviar nota a la analista</button></div>` : '<p class="sub" style="margin:0">Asígnale una analista para poder dejarle notas.</p>'}`}</div>` : '';
  const acciones = gestor ? `<div class="pdf-sec"><h3>Cambios</h3><div class="pdf-acc">
      <div><label>Analista</label><select onchange="pdfGuardar('${r.id}', { analista_id: this.value || null })"><option value="">Sin asignar</option>${(PD.analistas||[]).map(a=>`<option value="${a.id}" ${a.id===r.analista_id?'selected':''}>${pdEsc(a.nombre)}</option>`).join('')}</select></div>
      <div><label>Resultado</label><select onchange="pdfResultado('${r.id}', this.value)">${[['en_consulta','En consulta'],['radicado','Radicado'],['perdido','Perdido']].map(([v,t])=>`<option value="${v}" ${r.resultado===v?'selected':''}>${t}</option>`).join('')}</select></div>
      ${r.codigo_crm ? '' : `<div><label>Código CRM</label><div style="display:flex;gap:6px"><input type="text" id="pdfCod" placeholder="Ej: OPP-09100"><button class="btn btn-ghost" onclick="pdfCodigo('${r.id}')">Poner</button></div></div>`}
    </div>
    <div class="msg" id="pdfMsg" style="display:none"></div>
    <div class="row-actions" style="margin-top:12px"><button class="btn btn-ghost" style="color:#991B1B" onclick="pdfBorrar('${r.id}')">Eliminar registro</button></div></div>` : '';
  ov.innerHTML = `<div class="pd-modal pdf-modal">
    <div class="pdf-cab"><div><h2>${pdEsc(r.cliente||'Sin nombre')}</h2><p class="sub" style="margin:0">${pdCodigoHTML(r)}${r.cedula ? ' · CC ' + pdEsc(r.cedula) : ''}</p>
      <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><span class="sla-pill ${est[0]}">${est[1]}</span>${i.venc && r.resultado==='en_consulta' && !i.espera ? '<span class="sla-pill venc">Pasó de 1 día</span>' : ''}${i.rez && !i.espera ? '<span class="sla-pill rez">Rezagado</span>' : ''}</div></div>
      <button class="pdf-x" onclick="pdfCerrar()" title="Cerrar">×</button></div>
    <div class="pdf-grid">${datos}</div>
    ${espera}
    ${r.motivo ? `<div class="pdf-sec"><h3>Nota de la analista</h3><div class="sla-nota">${pdEsc(r.motivo)}</div></div>` : ''}
    ${notas}
    <div class="pdf-sec"><h3>Historial</h3><ul class="pdf-tl">${hist}</ul></div>
    ${causales}${cred}${acciones}</div>`;
}
function pdfCerrar(){ const ov = document.getElementById('pdFichaOv'); if(ov){ ov.style.display = 'none'; ov.innerHTML = ''; } }
function pdfMsg(t, ok){ const m = document.getElementById('pdfMsg'); if(!m) return; m.className = 'msg ' + (ok ? 'ok' : 'err'); m.textContent = t; m.style.display = 'block'; }
async function pdfRecargar(id){ await pdCargar(); pdRender(); if(pdfFila(id)) await pdFicha(id); else pdfCerrar(); }
async function pdfGuardar(id, campos){
  const { error } = await supabase.from('produccion_diaria').update(campos).eq('id', id);
  if(error){ pdfMsg('No se pudo guardar: ' + error.message); return; }
  await pdfRecargar(id);
}
async function pdfResultado(id, v){
  if(v === 'perdido' && typeof abrirModalPerdido === 'function'){
    const r = pdfFila(id) || {};
    pdfCerrar();
    abrirModalPerdido(id, { motivo:r.motivo, onCancel:()=>pdFicha(id), onDone: async()=>{ await pdfRecargar(id); } });
    return;
  }
  let { error } = await supabase.from('produccion_diaria').update({ resultado:v, causales:[], entidades_revisadas:[] }).eq('id', id);
  if(error) ({ error } = await supabase.from('produccion_diaria').update({ resultado:v }).eq('id', id));
  if(error){ pdfMsg('No se pudo guardar: ' + error.message); return; }
  await pdfRecargar(id);
}
async function pdfEnviarNota(id){
  const t = (document.getElementById('pdfNota').value||'').trim();
  if(!t){ pdfMsg('Escribe la nota.'); return; }
  const { error } = await supabase.from('produccion_notas').insert({ produccion_id:id, texto:t });
  if(error){ pdfMsg('No se pudo enviar: ' + error.message + ' (¿ya ejecutaste el SQL 47?)'); return; }
  await pdfRecargar(id);
}
async function pdfCodigo(id){
  const c = (document.getElementById('pdfCod').value||'').trim().toUpperCase(); if(!c) return;
  const { error } = await supabase.from('produccion_diaria').update({ codigo_crm:c }).eq('id', id);
  if(error){ pdfMsg(error.code==='23505' ? 'Ese código ya está registrado en otro cliente.' : 'No se pudo guardar: ' + error.message); return; }
  await pdfRecargar(id);
}
async function pdfBorrar(id){
  if(!confirm('¿Eliminar este registro? Si fue un error de digitación, el código quedará libre para registrarlo de nuevo.')) return;
  const { error } = await supabase.from('produccion_diaria').delete().eq('id', id);
  if(error){ pdfMsg('No se pudo eliminar: ' + error.message); return; }
  pdfCerrar(); await pdCargar(); pdRender();
}
