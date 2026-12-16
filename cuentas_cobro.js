/* =====================================================================
   cuentas_cobro.js — Aprobación de cuentas de cobro (SQL 45)
   La persona (asesor o analista) pide aprobación; el admin aprueba o
   rechaza; solo con aprobación y por el mismo valor se puede descargar.
   Lo usan asesor.html y analista.html. Requiere PERFIL, supabase y fmtMoney.
   ===================================================================== */
const CCA = { aprobada:null };
async function ccUltimaSolicitud(tipo, periodo){
  const { data, error } = await supabase.from('cuentas_cobro_solicitudes').select('*')
    .eq('perfil_id', PERFIL.id).eq('tipo', tipo).eq('periodo', periodo)
    .order('solicitado_en', { ascending:false }).limit(1);
  if(error) return { error };
  return { s: (data||[])[0] || null };
}
// Devuelve true si ya está aprobada por este mismo valor (se puede imprimir).
// Si no, ofrece enviarla a revisión y devuelve false.
async function ccPuedeImprimir(tipo, periodo, valor, etiqueta, detalle){
  const v = Math.round(+valor || 0);
  const r = await ccUltimaSolicitud(tipo, periodo);
  if(r.error){ alert('La aprobación de cuentas de cobro aún no está activa (falta el SQL 45). Avísale al administrador.'); return false; }
  const s = r.s;
  if(s && s.estado === 'aprobada' && Math.round(+s.valor) === v){ CCA.aprobada = s; return true; }
  if(s && s.estado === 'pendiente' && Math.round(+s.valor) === v){
    alert(`Tu cuenta de cobro de ${etiqueta} por ${fmtMoney(v)} está en revisión. Cuando sea aprobada podrás descargarla aquí mismo.`);
    return false;
  }
  if(v <= 0){ alert(`No tienes valor a cobrar en ${etiqueta}.`); return false; }
  let aviso = '';
  if(s && s.estado === 'rechazada') aviso = `Tu solicitud anterior fue rechazada${s.comentario ? ': ' + s.comentario : ''}.\n\n`;
  else if(s) aviso = `El valor cambió desde tu última solicitud (${fmtMoney(s.valor)}).\n\n`;
  if(!confirm(`${aviso}Tu cuenta de cobro de ${etiqueta} por ${fmtMoney(v)} se enviará a revisión de Sebastián Molina. Cuando la apruebe podrás descargarla. ¿La envías?`)) return false;
  const { error } = await supabase.from('cuentas_cobro_solicitudes').insert({ perfil_id:PERFIL.id, tipo, periodo, etiqueta, valor:v, detalle: detalle || null });
  if(error){ alert('No se pudo enviar: ' + error.message); return false; }
  alert('Listo, tu cuenta de cobro quedó enviada a revisión.');
  return false;
}
// Sello de aprobación dentro del documento impreso
function ccSello(elId){
  const el = document.getElementById(elId); if(!el) return;
  const s = CCA.aprobada;
  // Con aprobación, el documento sale con la firma del gerente; sin ella, la línea queda vacía
  document.querySelectorAll('.cc-firma-gerente').forEach(img=>{ img.style.display = s ? 'block' : 'none'; });
  el.textContent = s ? `Aprobada por Sebastián Molina Quintero el ${new Date(s.revisado_en || s.solicitado_en).toLocaleDateString('es-CO',{day:'numeric',month:'long',year:'numeric'})} · código ${String(s.id).slice(0,8).toUpperCase()}` : '';
}
// Texto de estado junto al botón
async function ccMostrarEstado(elId, tipo, periodo){
  const el = document.getElementById(elId); if(!el) return;
  const r = await ccUltimaSolicitud(tipo, periodo);
  if(r.error || !r.s){ el.innerHTML = '<span class="sub">Al tocar el botón, tu cuenta de cobro se envía a revisión; cuando sea aprobada podrás descargarla.</span>'; return; }
  const s = r.s;
  const txt = { pendiente:['#8A6D23','En revisión'], aprobada:['#1F9254','Aprobada'], rechazada:['#991B1B','Rechazada'] }[s.estado];
  el.innerHTML = `<span style="color:${txt[0]};font-weight:700">${txt[1]}</span> <span class="sub">· ${fmtMoney(s.valor)}${s.estado==='rechazada' && s.comentario ? ' · ' + s.comentario : ''}${s.estado==='aprobada' ? ' · ya puedes descargarla' : ''}</span>`;
}
