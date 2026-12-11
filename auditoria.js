/* =====================================================================
   auditoria.js — Clientes perdidos: causales + auditoría del administrador
   1) abrirModalPerdido(id, opts): ventana que se abre al marcar un cliente como "Perdido"
      (analista, coordinador o admin): causales (varias), entidades revisadas y nota.
   2) montarAuditoria(el): pestaña "Auditoría" del administrador.
   Requiere produccion.js (pdEsc, pdDia, pdHoy...) y el SQL 34.
   ===================================================================== */
const AUD = { causales:null, entidades:null };
async function audCatalogos(){
  if(AUD.causales && AUD.entidades) return;
  const [rC, rE] = await Promise.all([
    supabase.from('causales_perdida').select('*').eq('activo', true).order('orden'),
    supabase.rpc('entidades_para_revision'),
  ]);
  AUD.causales = rC.data || []; AUD.entidades = rE.data || [];
}

(function(){
  const q = document.createElement('style');
  q.textContent = `
  .aud-ov{position:fixed;inset:0;background:rgba(10,37,64,.55);z-index:95;display:flex;align-items:center;justify-content:center;padding:20px;}
  .aud-modal{background:#fff;border-radius:16px;max-width:640px;width:100%;max-height:92vh;overflow:auto;padding:22px 26px;}
  .aud-modal h2{margin:0 0 2px;font-size:19px;} .aud-modal h4{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#0E6472;margin:16px 0 6px;}
  .aud-chk{display:flex;gap:8px;align-items:flex-start;font-size:13.5px;padding:4px 0;cursor:pointer;} .aud-chk input{width:auto;margin:3px 0 0;}
  .aud-cols{display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;} @media(max-width:640px){.aud-cols{grid-template-columns:1fr;}}
  .aud-chip{display:inline-block;font-size:11.5px;font-weight:700;padding:3px 10px;border-radius:999px;background:#EEF2F5;color:#3C4A57;margin:0 5px 5px 0;}
  .aud-chip.nv{background:#FEE2E2;color:#991B1B;} .aud-chip.cl{background:#FDF3D8;color:#8A6D23;} .aud-chip.ok{background:#E4F7EC;color:#1F9254;} .aud-chip.no{background:#F1F3F5;color:#8A96A3;font-weight:600;}
  .aud-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:12px 0;} @media(max-width:760px){.aud-kpis{grid-template-columns:1fr 1fr;}}
  .aud-kpi{border:1px solid var(--border,#E6EAEE);border-radius:14px;padding:10px 14px;} .aud-kpi small{display:block;font-size:10.5px;font-weight:700;text-transform:uppercase;color:#6B7A89;letter-spacing:.04em;} .aud-kpi b{font-size:24px;}
  .aud-kpi.rojo{background:#FEF2F2;border-color:#E8A0A0;} .aud-kpi.rojo b{color:#991B1B;}
  .aud-card{border:1px solid var(--border,#E6EAEE);border-radius:14px;padding:14px 18px;margin-bottom:12px;background:#fff;} .aud-card.hecha{background:#F7FAF8;}
  .aud-card .top{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:6px;} .aud-card .n{font-weight:800;font-size:15px;} .aud-card .s{font-size:12px;color:#6B7A89;}
  .aud-lbl{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#6B7A89;margin:10px 0 4px;}
  .aud-nota{background:#F4F8FA;border-left:3px solid #1AD4E0;border-radius:6px;padding:6px 10px;font-size:12.5px;margin-top:8px;}
  .aud-veredicto{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;} .aud-op{border:1px solid #D5DDE3;border-radius:999px;padding:6px 14px;font-size:12.5px;font-weight:700;cursor:pointer;background:#fff;font-family:inherit;} .aud-op.on.c{background:#E4F7EC;border-color:#1F9254;color:#1F9254;} .aud-op.on.p{background:#FEE2E2;border-color:#991B1B;color:#991B1B;} .aud-op.on.o{background:#FDF3D8;border-color:#C99A2E;color:#8A6D23;}
  .aud-barra{display:grid;grid-template-columns:230px 1fr 40px;gap:10px;align-items:center;font-size:12.5px;margin-bottom:5px;} .aud-barra i{display:block;height:9px;border-radius:99px;background:#0E6472;}
  `;
  document.head.appendChild(q);
})();

/* ------------------------- 1) Ventana al marcar "Perdido" ------------------------- */
async function abrirModalPerdido(id, opts){
  opts = opts || {};
  await audCatalogos();
  const nv = AUD.causales.filter(c=>c.tipo==='no_viable'), cl = AUD.causales.filter(c=>c.tipo==='cliente');
  const chk = (grupo, name) => grupo.map(c=>`<label class="aud-chk"><input type="checkbox" name="${name}" value="${pdEsc(c.nombre)}"> <span>${pdEsc(c.nombre)}</span></label>`).join('');
  let ov = document.getElementById('audOv');
  if(!ov){ ov = document.createElement('div'); ov.id = 'audOv'; ov.className = 'aud-ov'; document.body.appendChild(ov); }
  ov.style.display = 'flex';
  ov.innerHTML = `<div class="aud-modal">
    <h2>¿Por qué se pierde este cliente?</h2>
    <p class="sub" style="margin:0">Marca todas las causales que apliquen. Un cliente puede tener varias.</p>
    <h4>El cliente no es viable porque</h4><div class="aud-cols">${chk(nv,'audC')}</div>
    <h4>Del lado del cliente</h4><div class="aud-cols">${chk(cl,'audC')}</div>
    <h4>Entidades por las que lo revisaste</h4>
    <div style="font-size:12px;color:#6B7A89;margin-bottom:4px">Marca solo las que realmente probaste o consultaste. <a href="#" onclick="document.querySelectorAll('input[name=audE]').forEach(i=>i.checked=true);return false">Marcar todas</a></div>
    <div class="aud-cols">${AUD.entidades.map(e=>`<label class="aud-chk"><input type="checkbox" name="audE" value="${e.id}"> <span>${pdEsc(e.nombre)}</span></label>`).join('') || '<span class="sub">No hay entidades cargadas.</span>'}</div>
    <h4>Nota (opcional)</h4>
    <textarea id="audNota" rows="2" style="width:100%;font-family:inherit;font-size:13px;padding:8px 10px;border:1px solid var(--border);border-radius:10px" placeholder="Ej: tiene embargo de alimentos y su descuento ya está al límite">${pdEsc(opts.motivo||'')}</textarea>
    <div class="msg" id="audMsg" style="display:none"></div>
    <div class="row-actions" style="margin-top:14px"><button class="btn btn-primary" onclick="audGuardarPerdido('${id}')">Marcar como perdido</button>
      <button class="btn btn-ghost" onclick="audCerrarModal(true)">Cancelar</button></div></div>`;
  AUD.opts = opts;
}
function audCerrarModal(cancelado){
  const ov = document.getElementById('audOv'); if(ov) ov.style.display = 'none';
  if(cancelado && AUD.opts && AUD.opts.onCancel) AUD.opts.onCancel();
}
async function audGuardarPerdido(id){
  const causales = [...document.querySelectorAll('input[name=audC]:checked')].map(i=>i.value);
  const entidades = [...document.querySelectorAll('input[name=audE]:checked')].map(i=>i.value);
  const nota = document.getElementById('audNota').value.trim();
  const m = document.getElementById('audMsg');
  if(!causales.length){ m.className = 'msg err'; m.textContent = 'Marca al menos una causal.'; m.style.display = 'block'; return; }
  const { error } = await supabase.rpc('analista_marcar_resultado2', { p_id:id, p_resultado:'perdido', p_motivo: nota || null, p_causales: causales, p_entidades: entidades });
  if(error){ m.className = 'msg err'; m.textContent = 'No se pudo guardar (¿ya ejecutaste el SQL 34?): ' + error.message; m.style.display = 'block'; return; }
  const ok = AUD.opts && AUD.opts.onDone;
  audCerrarModal(false);
  if(ok) await ok();
}

/* ------------------------- 2) Pestaña Auditoría (admin) ------------------------- */
const AU = { el:null, filas:[], aud:{}, asesores:{}, analistas:{}, filtro:{ estado:'pend', analista:'', desde:'', hasta:'' } };
async function montarAuditoria(el){
  AU.el = el;
  if(!AU.filtro.desde){ const d = new Date(); d.setDate(d.getDate()-30); AU.filtro.desde = pdISO(d); AU.filtro.hasta = pdHoy(); }
  el.innerHTML = '<div class="card"><p class="sub">Cargando…</p></div>';
  await audCatalogos(); await audCargar(); audRender();
}
async function audCargar(){
  const f = AU.filtro;
  const [rP, rA, rN, rM] = await Promise.all([
    supabase.from('produccion_diaria').select('*').eq('resultado','perdido').gte('fecha', f.desde).lte('fecha', f.hasta).order('fecha',{ascending:false}).limit(2000),
    supabase.from('auditoria_perdidos').select('*'),
    supabase.rpc('analistas_activas'),
    supabase.rpc('asesores_nombres'),
  ]);
  AU.filas = rP.data || [];
  AU.aud = {}; (rA.data||[]).forEach(a=>{ AU.aud[a.produccion_id] = a; });
  AU.analistas = {}; (rN.data||[]).forEach(a=>{ AU.analistas[a.id] = a.nombre; });
  AU.asesores = {}; (rM.data||[]).forEach(a=>{ AU.asesores[a.id] = a.nombre; });
  AU.errorSql = rA.error ? rA.error.message : null;
}
function audTipo(nombre){ const c = (AUD.causales||[]).find(x=>x.nombre===nombre); return c ? c.tipo : 'no_viable'; }
// Solo se audita lo "no viable" (o lo que no trae causales, de antes de este cambio)
function audRequiere(r){ const cs = r.causales || []; return !cs.length || cs.some(c=>audTipo(c)==='no_viable'); }
function audRender(){
  const f = AU.filtro;
  const base = AU.filas.filter(r=>!f.analista || r.analista_id===f.analista);
  const req = base.filter(audRequiere), hechas = req.filter(r=>AU.aud[r.id]);
  const pend = req.filter(r=>!AU.aud[r.id]);
  const sePudo = hechas.filter(r=>AU.aud[r.id].veredicto==='se_pudo');
  const lista = (f.estado==='pend' ? pend : (f.estado==='aud' ? hechas : base));

  // --- por analista
  const ids = [...new Set(req.map(r=>r.analista_id||''))];
  const porAn = ids.map(id=>{ const t = req.filter(r=>(r.analista_id||'')===id), h = t.filter(r=>AU.aud[r.id]), s = h.filter(r=>AU.aud[r.id].veredicto==='se_pudo');
    return { nombre:id?(AU.analistas[id]||'—'):'Sin analista', t:t.length, h:h.length, s:s.length }; }).sort((a,b)=>b.t-a.t);
  const tablaAn = porAn.map(x=>`<tr><td><b>${pdEsc(x.nombre)}</b></td><td>${x.t}</td><td>${x.h}</td><td>${x.s}</td><td style="font-weight:800;color:${x.h && x.s/x.h>0.2?'#991B1B':'inherit'}">${x.h ? Math.round(100*x.s/x.h)+'%' : '—'}</td></tr>`).join('') || '<tr><td colspan="5" style="text-align:center;color:var(--muted)">Sin perdidos en el período.</td></tr>';

  // --- causales y entidades
  const cuenta = {}; base.forEach(r=>(r.causales||[]).forEach(c=>{ cuenta[c] = (cuenta[c]||0)+1; }));
  const cs = Object.entries(cuenta).sort((a,b)=>b[1]-a[1]).slice(0,8), maxC = cs.length ? cs[0][1] : 1;
  const barrasC = cs.map(([n,v])=>`<div class="aud-barra"><span>${pdEsc(n)}</span><div><i style="width:${Math.round(100*v/maxC)}%"></i></div><b>${v}</b></div>`).join('') || '<p class="sub">Todavía no hay causales registradas.</p>';
  const revis = {}; req.forEach(r=>(r.entidades_revisadas||[]).forEach(e=>{ revis[e] = (revis[e]||0)+1; }));
  const barrasE = (AUD.entidades||[]).map(e=>({ n:e.nombre, v:revis[e.id]||0 })).sort((a,b)=>a.v-b.v).slice(0,8)
    .map(x=>`<div class="aud-barra"><span>${pdEsc(x.n)}</span><div><i style="width:${req.length?Math.round(100*x.v/req.length):0}%;background:#C99A2E"></i></div><b>${x.v}</b></div>`).join('');

  const opcion = (id, tipo, texto, actual) => `<button class="aud-op ${actual===tipo?'on '+({correcto:'c',se_pudo:'p',otra:'o'}[tipo]):''}" onclick="audVeredicto('${id}','${tipo}')">${texto}</button>`;
  const tarjetas = lista.map(r=>{
    const a = AU.aud[r.id], rev = new Set(r.entidades_revisadas||[]);
    const cch = (r.causales||[]).map(c=>`<span class="aud-chip ${audTipo(c)==='cliente'?'cl':'nv'}">${pdEsc(c)}</span>`).join('') || '<span class="sub">Sin causales (se marcó antes de este cambio)</span>';
    const ech = (AUD.entidades||[]).map(e=>`<span class="aud-chip ${rev.has(e.id)?'ok':'no'}">${pdEsc(e.nombre)}</span>`).join('');
    const sel = a && a.veredicto==='se_pudo' ? `<select id="audEnt_${r.id}" class="pd-sel" style="width:auto;margin-top:8px"><option value="">¿En qué entidad sí pasaba?</option>${(AUD.entidades||[]).map(e=>`<option value="${e.id}" ${a.entidad_viable===e.id?'selected':''}>${pdEsc(e.nombre)}</option>`).join('')}</select>` : '';
    return `<div class="aud-card ${a?'hecha':''}" id="audC_${r.id}">
      <div class="top"><div><div class="n">${pdEsc(r.cliente||'Sin nombre')} <span class="s">· ${pdEsc(r.cedula||'sin cédula')} · código ${pdEsc(r.codigo_crm||'Sin código CRM')}</span></div>
        <div class="s">Asesor ${pdEsc(AU.asesores[r.asesor_id]||'—')} &rarr; analista ${pdEsc(r.analista_id?(AU.analistas[r.analista_id]||'—'):'sin analista')} · ${pdEsc(pdDia(r.fecha))}</div></div>
        <div>${a ? `<span class="aud-chip ${a.veredicto==='correcto'?'ok':(a.veredicto==='se_pudo'?'nv':'cl')}">${{correcto:'Correcto',se_pudo:'Se pudo radicar',otra:'Con observación'}[a.veredicto]}</span>` : '<span class="aud-chip cl">Por auditar</span>'}</div></div>
      <div class="aud-lbl">Causales que marcó la analista</div>${cch}
      <div class="aud-lbl">Entidades que revisó (verde) y las que no (gris)</div>${ech}
      ${r.motivo ? `<div class="aud-nota"><b style="font-size:10.5px;text-transform:uppercase;color:#0E6472">Nota de la analista</b> ${pdEsc(r.motivo)}</div>` : ''}
      <div class="aud-lbl">Tu veredicto</div>
      <div class="aud-veredicto">${opcion(r.id,'correcto','Correcto: no era viable',a&&a.veredicto)}${opcion(r.id,'se_pudo','Se pudo radicar',a&&a.veredicto)}${opcion(r.id,'otra','Otra observación',a&&a.veredicto)}</div>
      ${sel}
      <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><input type="text" id="audCom_${r.id}" placeholder="Comentario (opcional)" value="${pdEsc(a?a.comentario||'':'')}" style="flex:1;min-width:200px;font-size:13px;padding:8px 10px;border:1px solid var(--border);border-radius:10px"></div>
    </div>`; }).join('') || '<p class="sub" style="margin-top:10px">No hay clientes con este filtro.</p>';

  AU.el.innerHTML = `
    <div class="card"><h2>Auditoría de clientes perdidos</h2>
      <p class="sub">Revisa cada cliente que las analistas dieron por perdido. Solo entran los no viables: los que desistieron o no contestaron no se auditan. Tu veredicto alimenta el porcentaje de error de cada analista.</p>
      ${AU.errorSql ? `<div class="msg err" style="display:block">No se pudo leer la auditoría (¿ya ejecutaste el SQL 34?): ${pdEsc(AU.errorSql)}</div>` : ''}
      <div class="grid4" style="margin-bottom:6px">
        <div><label>Mostrar</label><select onchange="AU.filtro.estado=this.value;audRender()"><option value="pend" ${f.estado==='pend'?'selected':''}>Por auditar</option><option value="aud" ${f.estado==='aud'?'selected':''}>Ya auditados</option><option value="todos" ${f.estado==='todos'?'selected':''}>Todos los perdidos</option></select></div>
        <div><label>Analista</label><select onchange="AU.filtro.analista=this.value;audRender()"><option value="">Todas</option>${Object.entries(AU.analistas).map(([id,n])=>`<option value="${id}" ${f.analista===id?'selected':''}>${pdEsc(n)}</option>`).join('')}</select></div>
        <div><label>Desde</label><input type="date" value="${f.desde}" onchange="AU.filtro.desde=this.value;audRecargar()"></div>
        <div><label>Hasta</label><input type="date" value="${f.hasta}" onchange="AU.filtro.hasta=this.value;audRecargar()"></div>
      </div>
      <div class="aud-kpis">
        <div class="aud-kpi"><small>Perdidos a auditar</small><b>${req.length}</b></div>
        <div class="aud-kpi ${pend.length?'rojo':''}"><small>Por auditar</small><b>${pend.length}</b></div>
        <div class="aud-kpi"><small>Auditados</small><b>${hechas.length}</b></div>
        <div class="aud-kpi ${sePudo.length?'rojo':''}"><small>Se pudieron radicar</small><b>${sePudo.length}${hechas.length?' ('+Math.round(100*sePudo.length/hechas.length)+'%)':''}</b></div>
      </div></div>
    <div class="card" style="margin-top:18px"><h2>Resultado por analista</h2>
      <div style="overflow-x:auto"><table><thead><tr><th>Analista</th><th>Perdidos a auditar</th><th>Auditados</th><th>Se pudieron radicar</th><th>% de error</th></tr></thead><tbody>${tablaAn}</tbody></table></div>
      <div class="grid2" style="margin-top:16px"><div><h3 style="font-size:14px;margin:0 0 8px">Causales más frecuentes</h3>${barrasC}</div>
        <div><h3 style="font-size:14px;margin:0 0 8px">Entidades menos revisadas</h3><p class="sub" style="margin:0 0 6px">Cuántas veces la analista dijo haber revisado cada una.</p>${barrasE}</div></div></div>
    <div class="card" style="margin-top:18px"><h2>Clientes (${lista.length})</h2>${tarjetas}</div>`;
}
async function audRecargar(){ await audCargar(); audRender(); }
async function audVeredicto(id, tipo){
  const com = (document.getElementById('audCom_'+id)||{}).value || '';
  const ent = (document.getElementById('audEnt_'+id)||{}).value || null;
  if(tipo==='se_pudo' && !ent && !(AU.aud[id] && AU.aud[id].veredicto==='se_pudo')){
    // primero se marca; el selector de entidad aparece para completar
    AU.aud[id] = { produccion_id:id, veredicto:'se_pudo', entidad_viable:null, comentario:com };
    const { error } = await supabase.from('auditoria_perdidos').upsert({ produccion_id:id, veredicto:'se_pudo', entidad_viable:null, comentario:com||null, auditor_id:(typeof PERFIL!=='undefined'?PERFIL.id:null), auditado_en:new Date().toISOString() });
    if(error){ alert('No se pudo guardar: '+error.message); return; }
    audRender(); return;
  }
  const fila = { produccion_id:id, veredicto:tipo, entidad_viable: tipo==='se_pudo' ? (ent || (AU.aud[id]||{}).entidad_viable || null) : null, comentario:com||null,
    auditor_id:(typeof PERFIL!=='undefined'?PERFIL.id:null), auditado_en:new Date().toISOString() };
  const { error } = await supabase.from('auditoria_perdidos').upsert(fila);
  if(error){ alert('No se pudo guardar: '+error.message); return; }
  AU.aud[id] = fila; audRender();
}
// La entidad y el comentario se guardan al cambiarlos
document.addEventListener('change', async (e)=>{
  const t = e.target; if(!t || !t.id) return;
  const m = /^aud(Ent|Com)_(.+)$/.exec(t.id); if(!m) return;
  const id = m[2], a = AU.aud[id]; if(!a) return;
  const cambios = m[1]==='Ent' ? { entidad_viable: t.value || null } : { comentario: t.value.trim() || null };
  const { error } = await supabase.from('auditoria_perdidos').update(cambios).eq('produccion_id', id);
  if(!error) Object.assign(a, cambios);
});
