// produccion.js — Clientes listos para consulta, por asesor y por día
//
// "Listo para consulta" = el cliente ya envió toda la información
// para pasarlo al analista.
//
//   montarProduccion(elemento, { perfilId, puedeConfigurar, soloLectura, asesorId })
//
//   - Coordinador:  montarProduccion(el, { perfilId: PERFIL.id })
//   - Admin:        montarProduccion(el, { perfilId: PERFIL.id, puedeConfigurar: true })
//   - Asesor:       montarProduccion(el, { autoRegistro: true, asesorId: PERFIL.id, perfilId: PERFIL.id })
//                   (registra sus propios clientes del día; el coordinador los verifica contra el CRM)
//
// Usa las mismas clases y variables de estilo que asistencia.js.
// No depende de asistencia.js.

const PD_CANALES = { asesor:'Cliente propio del asesor', call_center:'Call center', agente_ia:'Agente IA Diego', otro:'Otro' };
const PD_RESULTADOS = { en_consulta:'En consulta', radicado:'Radicado', perdido:'Perdido' };

function pdISO(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function pdParse(iso){ const [y,m,d] = iso.split('-').map(Number); return new Date(y, m-1, d, 12, 0, 0); }
function pdHoy(){ return pdISO(new Date()); }
function pdSumar(iso, n){ const d = pdParse(iso); d.setDate(d.getDate()+n); return pdISO(d); }
function pdFinde(iso){ const g = pdParse(iso).getDay(); return g===0 || g===6; }
function pdEsc(t){ return String(t==null?'':t).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function pdFmt(iso){ return pdParse(iso).toLocaleDateString('es-CO', { weekday:'short', day:'2-digit', month:'short' }); }
function pdPct(a,b){ return b ? Math.round(100*a/b)+'%' : '0%'; }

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
  .pd-ok{background:#E3F5EA;color:#1F9254;} .pd-no{background:#FDE8E8;color:#991B1B;}
  .pd-sel,.pd-mot{font-family:inherit;font-size:12px;padding:5px 8px;border:1px solid var(--border);border-radius:8px;background:#fff;}
  `;
  document.head.appendChild(s);
})();

const PD = { el:null, opts:{}, fecha:null, asesores:[], filas:[], meta:0, festivos:new Set(), perfilId:null };

async function montarProduccion(el, opts){
  PD.el = el; PD.opts = opts || {}; PD.perfilId = PD.opts.perfilId || null;
  if(!PD.fecha) PD.fecha = pdHoy();
  el.innerHTML = '<div class="card"><p class="sub">Cargando…</p></div>';
  await pdCargar();
  pdRender();
}

async function pdCargar(){
  const d = pdParse(PD.fecha);
  const ini = pdISO(new Date(d.getFullYear(), d.getMonth(), 1, 12));
  const fin = pdISO(new Date(d.getFullYear(), d.getMonth()+1, 0, 12));
  let qa = supabase.from('perfiles').select('id,nombre').eq('rol','asesor').eq('activo',true).order('nombre');
  let qp = supabase.from('produccion_diaria').select('*').gte('fecha',ini).lte('fecha',fin).order('created_at');
  if((PD.opts.soloLectura || PD.opts.autoRegistro) && PD.opts.asesorId){ qa = qa.eq('id', PD.opts.asesorId); qp = qp.eq('asesor_id', PD.opts.asesorId); }
  const [rA, rP, rM, rF] = await Promise.all([
    qa, qp,
    supabase.from('parametros').select('valor').eq('clave','meta_diaria_consulta').maybeSingle(),
    supabase.from('festivos').select('fecha'),
  ]);
  PD.asesores = rA.data || [];
  PD.filas = rP.data || [];
  PD.meta = rM.data ? +rM.data.valor : 0;
  PD.festivos = new Set((rF.data||[]).map(x=>x.fecha));
  PD.ini = ini; PD.fin = fin;
}

function pdHabil(iso){ return !pdFinde(iso) && !PD.festivos.has(iso); }
function pdNombre(id){ const a = PD.asesores.find(x=>x.id===id); return a ? a.nombre : '—'; }

function pdRender(){
  const f = PD.fecha, hoy = pdHoy(), auto = !!PD.opts.autoRegistro, ro = !!PD.opts.soloLectura || auto;
  const habil = pdHabil(f);
  const delDia = PD.filas.filter(r=>r.fecha===f);
  const conteo = id => delDia.filter(r=>r.asesor_id===id).length;

  // Tarjeta del día: avance contra la meta
  const filasDia = PD.asesores.map(a=>{
    const n = conteo(a.id);
    const pct = PD.meta ? Math.min(100, Math.round(100*n/PD.meta)) : 0;
    const cumple = PD.meta && n >= PD.meta;
    const detalle = delDia.filter(r=>r.asesor_id===a.id).map(r=>`
      <div class="pd-fila" style="padding-left:12px">
        <div><b>${pdEsc(r.codigo_crm)}</b> · ${pdEsc(r.cliente||'Sin nombre')}
          <span class="pd-tag" style="margin-left:6px">${pdEsc(PD_CANALES[r.canal]||r.canal)}</span></div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          ${ro ? `<span class="pd-tag ${r.resultado==='radicado'?'pd-ok':(r.resultado==='perdido'?'pd-no':'')}">${PD_RESULTADOS[r.resultado]}</span>${r.verificado?' <span class="pd-tag pd-ok">Verificado</span>':' <span class="pd-tag">Por verificar</span>'}${r.motivo?` <span class="sub">${pdEsc(r.motivo)}</span>`:''}${(auto && !r.verificado)?` <a href="#" onclick="pdBorrar('${r.id}');return false" style="color:#991B1B;font-size:12px;text-decoration:none">Quitar</a>`:''}` : `
          <label style="display:flex;align-items:center;gap:4px;margin:0;font-size:11px;text-transform:none;letter-spacing:0"><input type="checkbox" style="width:auto" ${r.verificado?'checked':''} onchange="pdVerificar('${r.id}', this.checked)"> Verificado en CRM</label>
          <select class="pd-sel" onchange="pdResultado('${r.id}', this.value)">
            ${Object.keys(PD_RESULTADOS).map(k=>`<option value="${k}" ${r.resultado===k?'selected':''}>${PD_RESULTADOS[k]}</option>`).join('')}
          </select>
          <input class="pd-mot" type="text" placeholder="Motivo si se perdió o dudó" value="${pdEsc(r.motivo||'')}" onchange="pdMotivo('${r.id}', this.value)">
          <a href="#" onclick="pdBorrar('${r.id}');return false" style="color:#991B1B;font-size:12px;text-decoration:none">Quitar</a>`}
        </div></div>`).join('');
    return `<div style="padding:10px 0;border-bottom:1px solid var(--border)">
      <div class="pd-fila" style="border:none;padding:0 0 6px">
        <div><b>${pdEsc(a.nombre)}</b></div>
        <div style="display:flex;gap:10px;align-items:center">
          <div class="pd-barra ${cumple?'':'bajo'}"><div style="width:${PD.meta?pct:0}%"></div></div>
          <b>${n}${PD.meta?' de '+PD.meta:''}</b>
          ${PD.meta ? `<span class="pd-tag ${cumple?'pd-ok':''}">${cumple?'Meta cumplida':'Falta '+(PD.meta-n)}</span>` : ''}
        </div></div>${detalle}</div>`;
  }).join('') || '<p class="sub">No hay asesores activos.</p>';

  const aviso = !habil ? `<div class="note" style="margin-top:8px">${pdFinde(f)?'Fin de semana':'Festivo'}: no cuenta como día hábil para la meta.</div>` : '';
  const aviso0 = !PD.meta ? `<div class="note" style="margin-top:8px">La meta diaria todavía no está definida. La fija el administrador abajo.</div>` : '';

  // Formulario (solo coordinador y admin)
  const form = PD.opts.soloLectura ? '' : `
    <div class="card">
      <h2>${auto?'Mis clientes listos para consulta':'Registrar cliente listo para consulta'}</h2>
      <p class="sub">Cuenta cuando el cliente ya envió toda la información para pasarlo al analista. El código del CRM no se puede repetir.${auto?' Registra cada cliente el mismo día. El coordinador lo verifica contra el CRM.':''}</p>
      ${auto && f!==hoy ? '<div class="note">Solo puedes registrar clientes en el día de hoy. Pulsa "Hoy" abajo.</div>' : ''}
      <div class="grid3">
        <div><label>Asesor</label><select id="pdAsesor" ${auto?'disabled':''}>${PD.asesores.map(a=>`<option value="${a.id}">${pdEsc(a.nombre)}</option>`).join('')}</select></div>
        <div><label>Código del CRM</label><input type="text" id="pdCodigo" placeholder="Ej: OPP-08123"></div>
        <div><label>Cliente (opcional)</label><input type="text" id="pdCliente" placeholder="Nombre"></div>
        <div><label>Canal de ingreso</label><select id="pdCanal">${Object.keys(PD_CANALES).map(k=>`<option value="${k}">${PD_CANALES[k]}</option>`).join('')}</select></div>
      </div>
      <div class="row-actions"><button class="btn btn-primary" onclick="pdAgregar()">+ Registrar</button></div>
      <div class="msg" id="pdMsg"></div>
    </div>`;

  // Resumen del mes
  const diasHab = []; for(let x=PD.ini; x<=PD.fin && x<=hoy; x=pdSumar(x,1)){ if(pdHabil(x)) diasHab.push(x); }
  const filasMes = PD.asesores.map(a=>{
    const mias = PD.filas.filter(r=>r.asesor_id===a.id);
    const dias = diasHab.filter(x=> mias.filter(r=>r.fecha===x).length >= (PD.meta||Infinity)).length;
    const rad = mias.filter(r=>r.resultado==='radicado').length;
    const per = mias.filter(r=>r.resultado==='perdido').length;
    const prom = diasHab.length ? (mias.length/diasHab.length).toFixed(1).replace('.',',') : '0';
    return `<tr><td><b>${pdEsc(a.nombre)}</b></td><td>${mias.length}</td><td>${prom}</td>
      <td>${PD.meta ? dias+' de '+diasHab.length : '—'}</td><td>${rad}</td><td>${per}</td><td>${pdPct(rad,mias.length)}</td><td>${mias.filter(r=>r.verificado).length}</td></tr>`;
  }).join('');
  const canales = Object.keys(PD_CANALES).map(k=>{
    const n = PD.filas.filter(r=>r.canal===k).length;
    return n ? `<span class="pd-tag" style="margin:0 6px 6px 0">${PD_CANALES[k]}: ${n}</span>` : '';
  }).join('');

  const config = PD.opts.puedeConfigurar ? `
    <div class="card" style="margin-top:18px">
      <h2>Meta diaria</h2>
      <p class="sub">Clientes listos para consulta que debe lograr cada asesor por día hábil. 0 = sin meta.</p>
      <div style="max-width:200px"><label>Meta por asesor, por día</label><input type="number" min="0" id="pdMeta" value="${PD.meta}"></div>
      <div class="row-actions"><button class="btn btn-ghost" onclick="pdGuardarMeta()">Guardar meta</button></div>
      <div class="msg" id="pdMsg2"></div>
    </div>` : '';

  PD.el.innerHTML = `
    ${form}
    <div class="card" style="margin-top:18px">
      <h2>Producción del día</h2>
      <p class="sub">Clientes listos para consulta por asesor.</p>
      <div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:6px">
        <button class="btn btn-ghost" onclick="pdIr(pdSumar(PD.fecha,-1))">&larr; Día anterior</button>
        <div style="max-width:200px"><label>Fecha</label><input type="date" id="pdFecha" value="${f}" onchange="pdIr(this.value)"></div>
        <button class="btn btn-ghost" onclick="pdIr(pdSumar(PD.fecha,1))">Día siguiente &rarr;</button>
        <button class="btn btn-ghost" onclick="pdIr('${hoy}')">Hoy</button>
      </div>
      ${aviso}${aviso0}
      <div style="margin-top:10px">${filasDia}</div>
    </div>
    <div class="card" style="margin-top:18px">
      <h2>Resumen del mes</h2>
      <p class="sub">Del 1 de ${pdParse(PD.ini).toLocaleDateString('es-CO',{month:'long',year:'numeric'})} hasta hoy. Los días hábiles no incluyen fines de semana ni festivos.</p>
      <div style="overflow-x:auto"><table>
        <thead><tr><th>Asesor</th><th>Clientes enviados</th><th>Promedio por día hábil</th><th>Días con meta cumplida</th><th>Radicados</th><th>Perdidos</th><th>% radicados</th><th>Verificados</th></tr></thead>
        <tbody>${filasMes}</tbody></table></div>
      <div style="margin-top:12px">${canales || '<span class="sub">Sin registros este mes.</span>'}</div>
    </div>
    ${config}`;
}

function pdMsg(id, texto, ok){
  const m = document.getElementById(id); if(!m) return;
  m.className = 'msg ' + (ok?'ok':'err'); m.textContent = texto; m.style.display = 'block';
}
async function pdIr(iso){
  if(!iso) return;
  const mesAntes = PD.fecha.slice(0,7);
  PD.fecha = iso;
  if(iso.slice(0,7) !== mesAntes) await pdCargar();
  pdRender();
}
async function pdAgregar(){
  const asesor_id = document.getElementById('pdAsesor').value;
  const codigo = document.getElementById('pdCodigo').value.trim().toUpperCase();
  const cliente = document.getElementById('pdCliente').value.trim() || null;
  const canal = document.getElementById('pdCanal').value;
  if(!asesor_id || !codigo){ pdMsg('pdMsg','Elige el asesor y escribe el código del CRM.', false); return; }
  if(PD.opts.autoRegistro && PD.fecha !== pdHoy()){ pdMsg('pdMsg','Solo puedes registrar clientes en el día de hoy.', false); return; }
  const { error } = await supabase.from('produccion_diaria').insert({
    fecha: PD.fecha, asesor_id, codigo_crm: codigo, cliente, canal, registrado_por: PD.perfilId });
  if(error){
    pdMsg('pdMsg', error.code==='23505' ? 'Ese código ya está registrado.' : 'No se pudo guardar: '+error.message, false);
    return;
  }
  await pdCargar(); pdRender();
}
async function pdResultado(id, valor){
  const { error } = await supabase.from('produccion_diaria').update({ resultado: valor }).eq('id', id);
  if(error){ alert('No se pudo guardar: '+error.message); return; }
  const r = PD.filas.find(x=>x.id===id); if(r) r.resultado = valor;
  pdRender();
}
async function pdVerificar(id, valor){
  const { error } = await supabase.from('produccion_diaria').update({ verificado: !!valor }).eq('id', id);
  if(error){ alert('No se pudo guardar: '+error.message); await pdCargar(); pdRender(); return; }
  const r = PD.filas.find(x=>x.id===id); if(r) r.verificado = !!valor;
  pdRender();
}
async function pdMotivo(id, texto){
  const { error } = await supabase.from('produccion_diaria').update({ motivo: texto.trim() || null }).eq('id', id);
  if(error){ alert('No se pudo guardar: '+error.message); return; }
  const r = PD.filas.find(x=>x.id===id); if(r) r.motivo = texto.trim() || null;
}
async function pdBorrar(id){
  if(!confirm('¿Quitar este registro? Si fue un error de digitación, el código quedará libre para registrarlo de nuevo.')) return;
  const { error } = await supabase.from('produccion_diaria').delete().eq('id', id);
  if(error){ alert('No se pudo quitar: '+error.message); return; }
  await pdCargar(); pdRender();
}
async function pdGuardarMeta(){
  const v = Math.max(0, parseInt(document.getElementById('pdMeta').value, 10) || 0);
  const { error } = await supabase.from('parametros').upsert(
    { clave:'meta_diaria_consulta', valor:v, actualizado_en:new Date().toISOString() }, { onConflict:'clave' });
  if(error){ pdMsg('pdMsg2','No se pudo guardar: '+error.message, false); return; }
  PD.meta = v; pdRender(); pdMsg('pdMsg2','Meta guardada.', true);
}
