/* =====================================================================
   bienvenida.js — Saludo del día y "Mi proceso, paso a paso" (asesor y analista)
   - Saluda por nombre según la hora, recuerda la meta y lo pendiente.
   - Cada paso del proceso muestra su estado en vivo (al día / por hacer / atrasado).
   Los textos que se pueden ajustar están en BV_TEXTOS.
   Usa funciones de produccion.js (pdHoy, pdEsc, pdDia, pdHorasHabiles...).
   ===================================================================== */
const BV_TEXTOS = {
  metaPorDefecto: 5,   // si el administrador no ha fijado la meta diaria, se recuerda esta cantidad
  aperturaAsesor: [
    'Espero que hoy tengas muchos clientes listos para consulta. Vamos con toda.',
    'Hoy es un buen día para cerrar ese cliente que tienes pendiente. Vamos con toda.',
    'Cada cliente que llevas a consulta cuenta. Hoy vamos por más.',
  ],
  aperturaAnalista: [
    'Espero que hoy tengas muchas radicaciones. Vamos con toda.',
    'Hoy vamos por muchas radicaciones. Tú puedes.',
    'Cada caso que avanza hoy es una radicación más. Vamos con toda.',
  ],
  recordatoriosAsesor: [
    'Lo primero de hoy: haz seguimiento a tus clientes potenciales.',
    'Repasa lo que hablamos en la clínica de ventas.',
    'Revisa las estrategias que Sebas te ha compartido y aplícalas hoy.',
  ],
};

const BV_DEFAULT = JSON.parse(JSON.stringify(BV_TEXTOS));
BV_TEXTOS.avisoAsesor = ''; BV_TEXTOS.avisoAnalista = '';
// Trae los mensajes que el administrador dejó guardados (si hay) y los aplica
async function bvCargarTextos(){
  try{
    const { data } = await supabase.from('mensajes_bienvenida').select('textos').maybeSingle();
    const t = (data && data.textos) || {};
    ['aperturaAsesor','aperturaAnalista','recordatoriosAsesor'].forEach(k=>{
      const l = Array.isArray(t[k]) ? t[k].map(x=>String(x).trim()).filter(Boolean) : [];
      BV_TEXTOS[k] = l.length ? l : BV_DEFAULT[k];
    });
    BV_TEXTOS.avisoAsesor = String(t.avisoAsesor||'').trim();
    BV_TEXTOS.avisoAnalista = String(t.avisoAnalista||'').trim();
  }catch(e){ console.error('No se pudieron cargar los mensajes de bienvenida', e); }
}

(function(){
  const q = document.createElement('style');
  q.textContent = `
  .bv-card{border-radius:20px;padding:22px 26px;margin-bottom:18px;background:linear-gradient(120deg,#0A2540 0%,#0A2540 55%,#1a3d5c 100%);color:#fff;}
  .bv-card h2{font-family:'Manrope',sans-serif;font-size:21px;margin:0 0 4px;color:#fff;font-weight:800;}
  .bv-card p{margin:0;font-size:14px;color:rgba(255,255,255,.85);}
  .bv-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px;}
  .bv-box{background:rgba(255,255,255,.08);border-radius:14px;padding:12px 16px;}
  .bv-box h3{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#7FEAF2;margin:0 0 6px;}
  .bv-box ul{margin:0;padding-left:18px;font-size:13px;line-height:1.55;color:rgba(255,255,255,.92);} .bv-box li{margin-bottom:3px;}
  .bv-barra{height:9px;border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden;margin:8px 0 4px;} .bv-barra i{display:block;height:100%;border-radius:99px;background:#1AD4E0;}
  .bv-aviso{margin-top:14px;border-radius:12px;padding:10px 14px;font-size:13.5px;background:#E6FBFC;color:#0A3F4A;border-left:4px solid #1AD4E0;} .bv-aviso b{font-weight:800;}
  .bv-alerta{margin-top:14px;border-radius:12px;padding:10px 14px;font-size:13px;background:#FDF3D8;color:#7A4A0A;}
  .bv-alerta.rojo{background:#FEE2E2;color:#991B1B;} .bv-alerta b{font-weight:800;}
  .bv-lista{margin:8px 0 0;padding:0;list-style:none;font-size:12.5px;} .bv-lista li{padding:5px 0;border-top:1px solid rgba(255,255,255,.15);color:#fff;display:flex;justify-content:space-between;gap:10px;}
  .bv-pasos{background:#fff;border:1px solid var(--border);border-radius:20px;padding:20px 24px;margin-bottom:18px;}
  .bv-pasos h2{margin:0 0 2px;} .bv-pasos .sub{margin:0 0 12px;}
  .bv-paso{display:grid;grid-template-columns:34px 1fr auto;gap:12px;align-items:start;padding:11px 0;border-top:1px solid var(--border);}
  .bv-num{width:30px;height:30px;border-radius:50%;background:#0A2540;color:#fff;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;}
  .bv-paso.ok .bv-num{background:#1F9254;} .bv-paso.hacer .bv-num{background:#C99A2E;} .bv-paso.rojo .bv-num{background:#991B1B;}
  .bv-t{font-weight:700;font-size:14px;} .bv-d{font-size:12.5px;color:var(--muted);margin-top:2px;}
  .bv-donde{display:inline-block;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;padding:2px 7px;border-radius:6px;margin-right:6px;vertical-align:1px;background:#E8EEF7;color:#26466D;} .bv-donde.crm{background:#EDE7F6;color:#5B3E91;}
  .bv-est{font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;padding:4px 10px;border-radius:999px;white-space:nowrap;background:#E4F7EC;color:#1F9254;}
  .bv-paso.hacer .bv-est{background:#FDF3D8;color:#8A6D23;} .bv-paso.rojo .bv-est{background:#991B1B;color:#fff;} .bv-paso.info .bv-est{background:#E6EAEE;color:#52606E;}
  .bv-paso details{margin-top:6px;font-size:12.5px;} .bv-paso summary{cursor:pointer;color:#0E6472;font-weight:700;} .bv-paso details div{margin-top:4px;color:var(--text);line-height:1.5;}
  @media(max-width:760px){.bv-grid{grid-template-columns:1fr;} .bv-paso{grid-template-columns:30px 1fr;} .bv-est{grid-column:2;justify-self:start;}}
  `;
  document.head.appendChild(q);
})();

function bvSaludo(){ const h = new Date().getHours(); return h < 12 ? 'buenos días' : (h < 19 ? 'buenas tardes' : 'buenas noches'); }
function bvNombre(n){ const p = String(n||'').trim().split(/\s+/)[0] || ''; return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase(); }
function bvDelDia(lista){ const d = new Date(); return lista[(d.getFullYear()*372 + d.getMonth()*31 + d.getDate()) % lista.length]; }
function bvDias(h){ const d = Math.floor(h/24); return d <= 0 ? 'menos de 1 día' : (d === 1 ? '1 día' : d + ' días'); }

// Un paso del proceso. estado: ok | hacer | rojo | info
function bvPaso(n, donde, titulo, desc, estado, textoEstado, como){
  return `<div class="bv-paso ${estado}"><div class="bv-num">${estado==='ok'?'&#10003;':n}</div>
    <div><div class="bv-t"><span class="bv-donde ${donde==='CRM'?'crm':''}">${donde}</span>${titulo}</div><div class="bv-d">${desc}</div>
      ${como ? `<details><summary>¿Cómo se hace?</summary><div>${como}</div></details>` : ''}</div>
    <div class="bv-est">${textoEstado}</div></div>`;
}

/* ------------------------------ ASESOR ------------------------------ */
const BVA = { el:null, perfil:null, hoy:[], enConsulta:[], meta:0 };
async function montarBienvenidaAsesor(el, perfil){
  BVA.el = el; BVA.perfil = perfil;
  await bienvenidaAsesorRefrescar();
  setInterval(bienvenidaAsesorRefrescar, 60000);
}
async function bienvenidaAsesorRefrescar(){
  if(!BVA.el) return;
  const hoy = pdHoy();
  await bvCargarTextos();
  const [rH, rE, rM, rF] = await Promise.all([
    supabase.from('produccion_diaria').select('id').eq('asesor_id', BVA.perfil.id).eq('fecha', hoy),
    supabase.from('produccion_diaria').select('id,cliente,fecha,created_at').eq('asesor_id', BVA.perfil.id).eq('resultado','en_consulta'),
    supabase.from('parametros').select('valor').eq('clave','meta_diaria_consulta').maybeSingle(),
    supabase.from('festivos').select('fecha'),
  ]);
  BVA.hoy = rH.data || []; BVA.enConsulta = rE.data || [];
  BVA.meta = parseInt(rM.data && rM.data.valor, 10) || 0;
  if(!PD.festivos || !PD.festivos.size) PD.festivos = new Set((rF.data||[]).map(x=>x.fecha));
  bienvenidaAsesorRender();
}
function bienvenidaAsesorRender(){
  const ahora = new Date(), hoy = pdHoy();
  const nombre = bvNombre(BVA.perfil.nombre);
  const meta = BVA.meta || BV_TEXTOS.metaPorDefecto, n = BVA.hoy.length;
  const pct = Math.min(100, Math.round(100*n/meta));
  const atras = BVA.enConsulta.map(r=>({ r, h: pdHorasHabiles(new Date(r.created_at || (r.fecha+'T12:00:00')), ahora) })).filter(x=>x.h > 24).sort((a,b)=>b.h-a.h);
  const pendRad = (typeof PEND_RAD !== 'undefined') ? PEND_RAD : [];
  const creditos = (typeof RADICADOS_ACTUALES !== 'undefined') ? RADICADOS_ACTUALES : [];
  const incompletos = creditos.filter(c=>!(parseFloat(c.monto)>0) || !c.cliente);

  const metaTxt = n >= meta ? `Meta cumplida: ya llevas <b>${n}</b> cliente(s) en consulta hoy. Sigue sumando.`
                            : `Hoy debes llevar <b>más de ${meta - 1}</b> clientes a consulta (meta: ${meta}). Llevas <b>${n}</b>.`;
  let alertas = '';
  if(pendRad.length) alertas += `<div class="bv-alerta"><b>Tienes ${pendRad.length} cliente(s) radicado(s) por la analista.</b> Entra al CRM, valida la entidad, el valor y el origen, y termínalos de registrar en tus créditos. Están en el recuadro amarillo de abajo.</div>`;
  if(atras.length) alertas += `<div class="bv-alerta rojo"><b>${atras.length} de tus clientes llevan más de 1 día en consulta sin avanzar</b> (el más antiguo, ${bvDias(atras[0].h)}). Escríbele a tu analista o llama al cliente para que no se enfríe.</div>`;

  const dow = new Date().getDay();
  const finde = dow === 0 || dow === 6;
  const metaBloque = finde ? '<p style="font-size:13px">Hoy es fin de semana. Si trabajas, cada cliente que lleves a consulta cuenta igual.</p>'
    : `<p style="font-size:13px">${metaTxt}</p><div class="bv-barra"><i style="width:${pct}%"></i></div>`;

  const pasos = [
    bvPaso(1,'CRM','El cliente envía toda la información','Cuando el cliente ya mandó todo lo necesario para pasarlo a la analista, queda "listo para consulta". Regístralo aquí en "Mis clientes listos para consulta" con su código del CRM, cédula, canal y analista.',
      n >= meta ? 'ok' : 'hacer', `Hoy: ${n} de ${meta}`,
      'Solo registra clientes que ya enviaron TODA la información. Si falta un documento, todavía no está listo para consulta.'),
    bvPaso(2,'Sistema','La analista estudia el cliente','Ella lo marca como en consulta, radicado o perdido, y puede dejar una nota. Tú ves el estado en tu lista.',
      atras.length ? 'rojo' : 'info', atras.length ? `${atras.length} pasó de 1 día` : `${BVA.enConsulta.length} en consulta`,
      'Si un cliente lleva más de 1 día sin avanzar, escríbele a tu analista. Mientras más rápido lo muevas, menos se enfría.'),
    bvPaso(3,'CRM','Si se radicó, valida en el CRM','Cuando la analista lo marca como radicado, te sale la alerta amarilla. Entra al CRM y mira la entidad, el valor y el origen del cliente.',
      pendRad.length ? 'hacer' : 'ok', pendRad.length ? `${pendRad.length} por validar` : 'Al día',
      'Abre al cliente en el CRM y anota: la entidad donde quedó, el valor del crédito y el origen (mercado natural, campaña manual o campaña IA).'),
    bvPaso(4,'Sistema','Termina de registrarlo en tus créditos','Con lo que validaste en el CRM, completa la entidad, el monto y el origen en "Créditos radicados". Ahí queda en tu sistema de puntos.',
      incompletos.length ? 'hacer' : 'ok', incompletos.length ? `${incompletos.length} por completar` : 'Al día',
      'Usa el botón "Registrar en mis créditos" de la alerta amarilla y llena entidad, monto y origen. Si el monto queda en $0, no te suman los puntos.'),
    bvPaso(5,'Sistema','Cuando la entidad desembolsa, márcalo','Pulsa "Desembolsó" en ese crédito para que los puntos queden confirmados.',
      creditos.length ? 'info' : 'ok', creditos.length ? `${creditos.length} esperando desembolso` : 'Nada pendiente',
      'Marca "Desembolsó" solo cuando la entidad ya hizo el desembolso. Los puntos estimados se vuelven definitivos.'),
  ].join('');

  BVA.el.innerHTML = `
    <div class="bv-card">
      <h2>Hola ${pdEsc(nombre)}, ${bvSaludo()}</h2>
      <p>${bvDelDia(BV_TEXTOS.aperturaAsesor)}</p>
      <div class="bv-grid">
        <div class="bv-box"><h3>Tu meta de hoy</h3>${metaBloque}</div>
        <div class="bv-box"><h3>Recuerda</h3><ul>${BV_TEXTOS.recordatoriosAsesor.map(t=>`<li>${pdEsc(t)}</li>`).join('')}</ul></div>
      </div>
      ${BV_TEXTOS.avisoAsesor ? `<div class="bv-aviso"><b>Aviso:</b> ${pdEsc(BV_TEXTOS.avisoAsesor)}</div>` : ''}
      ${alertas}
    </div>
    <div class="bv-pasos"><h2>Mi proceso, paso a paso</h2>
      <p class="sub">Así se trabaja un cliente de principio a fin, entre el CRM y este sistema. Cada paso te dice cómo vas.</p>${pasos}</div>`;
}

/* ------------------------------ ANALISTA ------------------------------ */
// Se dibuja desde produccion.js (paRender) con los datos que ya trae la analista.
function bienvenidaAnalistaHTML(nombreCompleto, pend, resHoy, nombresAsesor){
  const ahora = new Date(), nombre = bvNombre(nombreCompleto);
  const info = pend.map(r=>({ r, h: pdHorasHabiles(new Date(r.created_at || (r.fecha+'T12:00:00')), ahora) })).sort((a,b)=>b.h-a.h);
  const atras = info.filter(x=>x.h > 24);
  const sinNota = pend.filter(r=>!r.motivo).length;
  const lista = info.slice(0,5).map(x=>`<li><span><b>${pdEsc(x.r.cliente||'Sin nombre')}</b> <span style="color:#B9C8D6">· asesor ${pdEsc((nombresAsesor||{})[x.r.asesor_id]||'—')}</span></span><span style="font-weight:800;color:${x.h>24?'#FF9B9B':'#B9C8D6'}">lleva ${bvDias(x.h)}</span></li>`).join('');

  let cuerpo;
  if(!pend.length) cuerpo = '<p style="font-size:13px">No tienes clientes pendientes en este momento. Cuando un asesor te envíe uno, te aparece aquí.</p>';
  else cuerpo = `<p style="font-size:13px">${atras.length
      ? `Hoy tienes <b>${pend.length}</b> cliente(s) por revisar, y <b>${atras.length}</b> llevan más de 1 día sin avanzar. Revísalos lo más pronto posible.`
      : `Hoy tienes <b>${pend.length}</b> cliente(s) por revisar. Todos van dentro del tiempo.`}</p><ul class="bv-lista" style="color:#fff">${lista}</ul>`;

  const pasos = [
    bvPaso(1,'Sistema','Revisa tus pendientes, empezando por los rojos','Los que llevan más de 1 día sin avanzar salen en rojo. Esos primero.',
      atras.length ? 'rojo' : (pend.length ? 'hacer' : 'ok'), atras.length ? `${atras.length} pasó de 1 día` : (pend.length ? `${pend.length} por revisar` : 'Al día')),
    bvPaso(2,'CRM','Estudia el caso y deja una nota','Revisa al cliente en el CRM. Si algo falta o hay una duda, anótalo en el campo "Mi nota" para que el coordinador y el asesor lo vean.',
      sinNota ? 'info' : 'ok', sinNota ? `${sinNota} sin nota` : 'Con notas',
      'Una nota corta basta: qué falta, qué entidad miras, por qué se demora.'),
    bvPaso(3,'Sistema','Márcalo como radicado o perdido','Cuando ya tengas la respuesta, cambia el estado. Si es perdido, escribe el motivo.',
      'info', `Resueltos hoy: ${resHoy.length}`,
      'Radicado: el cliente ya quedó radicado en la entidad. Perdido: no avanzó, y siempre con el motivo.'),
    bvPaso(4,'CRM','El asesor valida y termina el registro','Al marcarlo radicado, a su asesor le sale una alerta para validar en el CRM la entidad, el valor y el origen, y registrarlo en su sistema de puntos.',
      'info', 'Automático',
      'Tú no tienes que avisarle: el sistema lo hace solo. Si ves que tarda, recuérdaselo.'),
  ].join('');

  return `
    <div class="bv-card">
      <h2>Hola ${pdEsc(nombre)}, ${bvSaludo()}</h2>
      <p>${bvDelDia(BV_TEXTOS.aperturaAnalista)}</p>
      <div class="bv-box" style="margin-top:16px"><h3>Para hoy</h3>${cuerpo}</div>
      ${BV_TEXTOS.avisoAnalista ? `<div class="bv-aviso"><b>Aviso:</b> ${pdEsc(BV_TEXTOS.avisoAnalista)}</div>` : ''}
      ${atras.length ? `<div class="bv-alerta rojo"><b>Ojo:</b> cada día que un cliente se queda sin respuesta es un día que se puede enfriar.</div>` : ''}
    </div>
    <div class="bv-pasos"><h2>Mi proceso, paso a paso</h2>
      <p class="sub">Así se trabaja un caso desde que el asesor te lo envía hasta que queda radicado. Cada paso te dice cómo vas.</p>${pasos}</div>`;
}
