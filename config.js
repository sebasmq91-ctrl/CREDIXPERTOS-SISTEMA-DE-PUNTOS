// config.js — Conexión a Supabase compartida por todas las pantallas
//
// ════════════════════════════════════════════════════════════════
// ÚNICO LUGAR QUE HAY QUE EDITAR A MANO. Pega aquí los dos datos
// que te da Supabase cuando creas el proyecto (Project Settings →
// API): la "Project URL" y la "anon public key". Ninguno de los dos
// es secreto — están hechos para vivir en el navegador.
// ════════════════════════════════════════════════════════════════
const SUPABASE_URL = 'https://fwiiuewsoxmqxvujinft.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_JCezfuKQpyWEj9RO8iBBKg_WAnZl2Ty';

const supabase = (function(){
  if(!window.supabase || !window.supabase.createClient){
    alert('No se pudo cargar la conexión a Supabase. Revisa tu conexión a internet y recarga la página (Ctrl+Shift+R). Si el problema sigue, avísale a Sebas.');
    throw new Error('window.supabase no está disponible — la librería de Supabase no cargó correctamente.');
  }
  return window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
})();

// ---- Ayudas de formato, iguales a las que ya usan las otras herramientas ----
function fmtMoney(n){ return '$' + Math.round(n||0).toLocaleString('es-CO'); }
function fmtNum(n){ return Math.round(n||0).toLocaleString('es-CO'); }
function parseMonto(v){
  if(v===null||v===undefined) return 0;
  const limpio = String(v).trim().replace(/[$.,\s]/g, '');
  const n = parseInt(limpio, 10);
  return isNaN(n) ? 0 : n;
}
// Un input de texto que MUESTRA "$1.234.567" pero guarda/lee el
// número limpio — se usa en todos los campos que son plata (monto,
// entidad paga, valor del punto, garantizados). Reformatea el campo
// apenas el usuario sale de él, y devuelve el número limpio para
// guardar en la base de datos.
function reformatearInputDinero(el){
  const limpio = parseMonto(el.value);
  el.value = fmtMoney(limpio);
  return limpio;
}
// Antes se tomaba solo el millón completo (piso) y el resto de miles
// quedaba como margen interno de Credixpertos. Ahora se cuenta TODO
// exacto — un crédito de 21.985.641 vale 21,985641 "millones" para
// cualquier cálculo de puntos, comisión o tarifa por millón.
function millonesExactos(monto){ return parseMonto(monto) / 1000000; }
function hoyISO(){ return new Date().toISOString().slice(0,10); }
function mesActualISO(){ return new Date().toISOString().slice(0,7); } // "2026-09"
const NOMBRES_ORIGEN = { mercado_natural:'Mercado natural', campana_manual:'Campaña manual', campana_ia:'Campaña IA' };

// ---- Guardia de sesión: cada pantalla la llama al cargar ----
// Verifica que haya sesión y que el rol coincida con la pantalla;
// si no, redirige a donde corresponda. Devuelve {user, perfil}.
async function exigirSesion(rolesPermitidos){
  const { data: { session } } = await supabase.auth.getSession();
  if(!session){ window.location.href = 'login.html'; return null; }
  const { data: perfil, error } = await supabase
    .from('perfiles').select('*').eq('id', session.user.id).single();
  if(error || !perfil || !perfil.activo){
    await supabase.auth.signOut();
    window.location.href = 'login.html';
    return null;
  }
  if(!rolesPermitidos.includes(perfil.rol)){
    // Cada quien tiene su propia pantalla — si entra a la que no le
    // corresponde, lo mandamos a la suya en vez de mostrar un error feo.
    window.location.href = perfil.rol + '.html';
    return null;
  }
  return { user: session.user, perfil };
}
async function cerrarSesion(){
  await supabase.auth.signOut();
  window.location.href = 'login.html';
}

// ---- Trae la configuración de niveles/tarifas vigente HOY ----
// (la más reciente cuya fecha de vigencia ya llegó). Así todas las
// pantallas usan siempre la misma "foto" del presente.
// Ordena también por created_at como desempate: si guardaste dos
// versiones el mismo día (por ejemplo corrigiendo algo), sin este
// desempate el orden entre ellas queda indefinido y a veces "gana"
// la vieja por error — con created_at siempre gana la más reciente.
// fecha (opcional): para saber qué configuración estaba vigente en una
// fecha pasada — lo usa el cierre mensual histórico. Por defecto, hoy.
async function configVigente(fecha){
  const { data, error } = await supabase
    .from('config_niveles_historial').select('*')
    .lte('vigente_desde', fecha || hoyISO())
    .order('vigente_desde', { ascending:false })
    .order('created_at', { ascending:false })
    .limit(1).single();
  if(error) return null;
  return data;
}
async function tarifasOrigenVigentes(){
  // Trae, para cada uno de los 3 orígenes, la fila más reciente ya vigente.
  const { data, error } = await supabase
    .from('tarifas_origen_historial').select('*')
    .lte('vigente_desde', hoyISO())
    .order('vigente_desde', { ascending:false })
    .order('created_at', { ascending:false });
  if(error) return {};
  const resultado = {};
  data.forEach(fila=>{ if(!(fila.origen in resultado)) resultado[fila.origen] = fila; });
  return resultado;
}

// ---- Cálculo del bono del asesor a partir de sus puntos del mes ----
// Misma regla que ya usaban las herramientas anteriores: la comisión
// variable se paga completa desde el primer punto; el garantizado se
// suma al llegar a cada nivel (no es acumulativo entre niveles).
function calcBonoAsesor(totalPuntos, cfg, ajuste){
  let comisionVariable = totalPuntos * cfg.valor_punto;
  let garantizado = 0, nivelAlcanzado = 0;
  if(totalPuntos >= cfg.nivel3_pts){ garantizado = cfg.nivel3_bono; nivelAlcanzado = 3; }
  else if(totalPuntos >= cfg.nivel2_pts){ garantizado = cfg.nivel2_bono; nivelAlcanzado = 2; }
  else if(totalPuntos >= cfg.nivel1_pts){ garantizado = cfg.nivel1_bono; nivelAlcanzado = 1; }
  // Desde la fecha de la regla, el garantizado es solo del call center.
  if(ajuste && ajuste.sinGarantizado){ garantizado = 0; nivelAlcanzado = 0; }
  // Asesor contratado (planta): se paga con puntos x valor del punto, pero
  // solo los créditos "pagables" (mercado natural siempre; los de empresa
  // cuando cumple el piso de su categoría). Sin garantizado ni bonos.
  if(ajuste && ajuste.aplica){
    comisionVariable = (ajuste.puntosPagables || 0) * cfg.valor_punto + (ajuste.pagoAnterior || 0);
    garantizado = 0; nivelAlcanzado = 0;
  }
  return { comisionVariable, garantizado, bono: comisionVariable+garantizado, nivelAlcanzado, ajuste: ajuste || null };
}

/* ============================================================
   TIPOS DE ASESOR (desde noviembre 2026)
   - free: sin contrato. Puntos x valor del punto desde el primer millón,
     sin garantizado, sin metas.
   - call_center: puntos x valor del punto + garantizado por nivel
     (el garantizado es solo de call center).
   - planta = ASESOR CONTRATADO (nómina). Se paga con puntos x valor del
     punto, igual que el free, pero con pisos:
       * su mercado natural se paga desde el primer millón;
       * los créditos de la empresa (campaña manual / campaña IA) se pagan
         cuando cumple el piso de su categoría en el mes, medido en créditos
         desembolsados: $100 millones en financieras y en bancos $250 millones
         en noviembre de 2026 y $100 millones desde diciembre de 2026 (PLANTA_PISOS)
       * desde diciembre de 2026 sus puntos valen la mitad de los del free
         (cada piso destraba solo su categoría);
       * no tiene garantizado ni bonos.
   Los meses anteriores a desdeMes no cambian (liquidaciones ya hechas).
   ============================================================ */
const TIPOS_ASESOR = { free:'Asesor free', planta:'Asesor contratado', call_center:'Call center' };
// Fecha desde la cual rige el esquema nuevo de asesores contratados y analistas.
// Todo crédito desembolsado ANTES de esta fecha se liquida con la regla anterior
// (lo que llevaban se queda así); desde esta fecha, con la regla nueva, y los
// pisos y rangos del mes se cuentan de nuevo desde ese día.
const NUEVO_ESQUEMA_DESDE = '2026-11-17';
const PLANTA_REGLA = { desdeMes:'2026-11', colchonBancoMillones:250, colchonFinancieraMillones:100, pctSoloFinanciera:0, pctSoloBanco:0 };
// Pisos (metas) del asesor contratado por mes. Cada fila rige desde su mes en adelante.
// Diciembre 2026: el piso de bancos baja de 250 a 100 millones; financieras sigue en 100.
const PLANTA_PISOS = [
  { desde:'2026-11', banco:250, financiera:100 },
  { desde:'2026-12', banco:100, financiera:100 },
];
function pisosPlanta(mesISO){
  let r = PLANTA_PISOS[0];
  PLANTA_PISOS.forEach(p=>{ if((mesISO||'') >= p.desde) r = p; });
  return { colchonBancoMillones: r.banco, colchonFinancieraMillones: r.financiera };
}
// Desde el 1 de diciembre de 2026 el asesor contratado y el coordinador ganan la MITAD de los
// puntos del asesor free (misma tabla por entidad y origen x 0,5). Ya viene aplicado en
// puntos_calculados (SQL 42); esto se usa para proyectar los radicados y en pantalla.
const PUNTOS_MITAD_DESDE = '2026-12-01';
function factorPuntosTitular(rol, tipoAsesor, fechaISO){
  const f = fechaISO || new Date().toISOString().slice(0,10);
  if(f < PUNTOS_MITAD_DESDE) return rol==='coordinador' ? 0 : 1;
  if(rol==='coordinador') return 0.5;
  if(rol==='asesor' && tipoAsesor==='planta') return 0.5;
  return 1;
}
// Compra de cartera de Sudameris en dos tramos (SQL 43): para metas y operaciones, el crédito
// completo cuenta con el tramo de la cartera; el excedente no vuelve a contar.
function montoParaMetas(c){
  if(c.tramo==='excedente') return 0;
  if(c.tramo==='cartera' && c.monto_grupo) return parseMonto(c.monto_grupo);
  return parseMonto(c.monto);
}
function reglaPlanta(mesISO){ return Object.assign({}, PLANTA_REGLA, pisosPlanta(mesISO)); }
const esAnteriorAlEsquemaNuevo = c => (c.fecha_desembolso || '9999-12-31') < NUEVO_ESQUEMA_DESDE;

// ---- Regla ANTERIOR del asesor de planta (créditos anteriores al 17 de noviembre) ----
//   cumple los dos colchones -> millones x tarifa de planta de cada entidad
//   si no cumple los dos colchones -> 0 (el 10% y el 5% por cumplir solo uno ya NO aplican)
function tarifaPlanta(c){
  const e = c.entidades || {};
  return c.origen==='mercado_natural' ? e.pago_planta_natural : e.pago_planta_empresa;
}
function evaluarAjusteAsesorLegacy(tipo, mesISO, desembolsosDelMes){
  const R = reglaPlanta(mesISO);
  tipo = tipo || 'free';
  const vigente = (mesISO||'') >= R.desdeMes;
  const base = { tipo, aplica:false, caso:'completo', factor:1, texto:'', sinGarantizado: vigente && tipo!=='call_center' };
  if(tipo!=='planta' || !vigente) return base;
  let bancoM = 0, finM = 0, baseCausada = 0, pagoPlanta = 0, sinTarifa = 0;
  (desembolsosDelMes||[]).forEach(c=>{
    const e = c.entidades || {};
    const m = millonesExactos(montoParaMetas(c));
    if(e.tipo==='BANCO') bancoM += m; else if(e.tipo==='FINANCIERA') finM += m;
    baseCausada += m * (+e.entidad_paga || 0);
    const tarifa = tarifaPlanta(c);
    if(tarifa==null) sinTarifa++;
    pagoPlanta += m * (+tarifa || 0);
  });
  const cumpleBanco = bancoM >= R.colchonBancoMillones;
  const cumpleFin = finM >= R.colchonFinancieraMillones;
  const r = Object.assign(base, { aplica:true, bancoM, finM, baseCausada, pagoPlanta, sinTarifa, cumpleBanco, cumpleFin });
  if(cumpleBanco && cumpleFin){ r.caso='completo'; r.factor=1; }
  else if(cumpleFin){ r.caso='solo_financiera'; r.factor=R.pctSoloFinanciera; }
  else if(cumpleBanco){ r.caso='solo_banco'; r.factor=R.pctSoloBanco; }
  else { r.caso='ninguno'; r.factor=0; }
  r.pagoAnterior = (r.caso==='completo') ? pagoPlanta : baseCausada * r.factor;
  return r;
}

// ¿Se le paga este crédito a un asesor contratado este mes?
function plantaPagable(c, cumpleBanco, cumpleFin){
  if(c.origen==='mercado_natural') return true;
  const t = (c.entidades || {}).tipo;
  return (t==='BANCO' && cumpleBanco) || (t==='FINANCIERA' && cumpleFin);
}

// desembolsosDelMes: créditos desembolsados del asesor en ese mes, cada
// uno con monto, origen, puntos_calculados y entidades {tipo, ...}.
function evaluarAjusteAsesorNuevo(tipo, mesISO, desembolsosDelMes){
  const R = reglaPlanta(mesISO);
  tipo = tipo || 'free';
  const vigente = (mesISO||'') >= R.desdeMes;
  const base = { tipo, aplica:false, caso:'completo', factor:1, texto:'', sinGarantizado: vigente && tipo!=='call_center' };
  if(tipo!=='planta' || !vigente) return base;
  let bancoM = 0, finM = 0;
  (desembolsosDelMes||[]).forEach(c=>{
    const t = (c.entidades || {}).tipo;
    const m = millonesExactos(montoParaMetas(c));
    if(t==='BANCO') bancoM += m; else if(t==='FINANCIERA') finM += m;
  });
  const cumpleBanco = bancoM >= R.colchonBancoMillones;
  const cumpleFin = finM >= R.colchonFinancieraMillones;
  let puntosPagables = 0, puntosBloqueados = 0;
  (desembolsosDelMes||[]).forEach(c=>{
    const pts = +c.puntos_calculados || 0;
    if(plantaPagable(c, cumpleBanco, cumpleFin)) puntosPagables += pts; else puntosBloqueados += pts;
  });
  const r = Object.assign(base, { aplica:true, bancoM, finM, cumpleBanco, cumpleFin, puntosPagables, puntosBloqueados,
    pisoBancoM: R.colchonBancoMillones, pisoFinM: R.colchonFinancieraMillones,
    faltaBancoM: Math.max(0, R.colchonBancoMillones-bancoM), faltaFinM: Math.max(0, R.colchonFinancieraMillones-finM) });
  if(cumpleBanco && cumpleFin){ r.caso='completo'; r.texto='Cumples los dos pisos: se te pagan todos tus créditos del mes'; }
  else if(cumpleFin){ r.caso='solo_financiera'; r.texto='Cumples el piso de financieras: se te pagan las financieras y tu mercado natural. Los bancos de la empresa se pagan al llegar al piso de bancos'; }
  else if(cumpleBanco){ r.caso='solo_banco'; r.texto='Cumples el piso de bancos: se te pagan los bancos y tu mercado natural. Las financieras de la empresa se pagan al llegar al piso de financieras'; }
  else { r.caso='ninguno'; r.texto='Aún no llegas a los pisos: por ahora solo se te paga tu mercado natural'; }
  return r;
}

// Entrada única: separa lo anterior al 17 de noviembre (regla anterior) de lo
// posterior (regla nueva) y arma el ajuste del mes.
function evaluarAjusteAsesor(tipo, mesISO, desembolsosDelMes){
  tipo = tipo || 'free';
  if(tipo!=='planta' || (mesISO||'') < PLANTA_REGLA.desdeMes) return evaluarAjusteAsesorLegacy(tipo, mesISO, desembolsosDelMes);
  const lista = desembolsosDelMes || [];
  const antes = lista.filter(esAnteriorAlEsquemaNuevo);
  const despues = lista.filter(c=>!esAnteriorAlEsquemaNuevo(c));
  const aj = evaluarAjusteAsesorNuevo(tipo, mesISO, despues);
  if(antes.length){
    aj.viejo = evaluarAjusteAsesorLegacy(tipo, mesISO, antes);
    aj.pagoAnterior = aj.viejo.pagoAnterior || 0;
  }
  return aj;
}

// Comisión de un crédito puntual del asesor, según su tipo/ajuste
// (para el detalle por crédito del cierre).
function comisionCreditoAsesor(c, aj, valorPunto){
  const pts = (+c.puntos_calculados||0) * valorPunto;
  if(aj && aj.aplica){
    if(esAnteriorAlEsquemaNuevo(c)){
      const v = aj.viejo;
      if(!v || !v.aplica) return 0;
      const m = millonesExactos(c.monto);
      if(v.caso==='completo') return m * (+tarifaPlanta(c) || 0);
      return m * (+(c.entidades||{}).entidad_paga || 0) * v.factor;
    }
    return plantaPagable(c, aj.cumpleBanco, aj.cumpleFin) ? pts : 0;
  }
  return pts;
}

/* ============================================================
   ANALISTA CONTRATADA: PAGO POR OPERACIÓN (desde noviembre 2026)
   Una operación = un crédito aprobado (en el sistema: desembolsado
   dentro del mes), sin importar el valor del crédito. Ya no se paga
   por puntos ni por umbral de colocación.
     menos de 5 operaciones : no se paga
     5 a 9                  : $10.000
     10 a 14                : $25.000
     15 a 29                : $30.000
     30 en adelante         : $40.000
   modo 'todas'     : todas las operaciones del mes se pagan al valor
                      del rango en que quedó (12 ops = 12 x $25.000).
   modo 'escalonado': cada operación se paga al valor de su propio
                      número (las primeras a un valor, las siguientes a otro).
   Cambia la escala o el modo aquí si la gerencia lo define distinto.
   La ruleta (cada 3 créditos aprobados) sigue aparte.
   ============================================================ */
const ANALISTA_OPERACION = {
  desdeFecha: NUEVO_ESQUEMA_DESDE,
  modo: 'todas',
  escala: [ {desde:5, valor:10000}, {desde:10, valor:25000}, {desde:15, valor:30000}, {desde:30, valor:40000} ],
};
// ¿Ese mes tiene créditos bajo el esquema nuevo? (noviembre es mixto: antes y después del 17)
function analistaPorOperacion(mesISO){ return (mesISO||'') >= NUEVO_ESQUEMA_DESDE.slice(0,7); }
// ¿Se le sigue pagando a la analista por este crédito propio con la regla anterior?
// Desde el 17 de noviembre el mercado natural de la analista se paga por PUNTOS de la entidad
// (columna "Pts. analista" x millones x valor del punto) y NO cuenta como operación para su escala.
// Antes de esa fecha seguía la regla anterior. En ambos casos su pago propio está en puntos_calculados.
function analistaPropioCuenta(c){ return true; }
function analistaMNPorPuntos(c){ return !esAnteriorAlEsquemaNuevo(c); }
function valorPorOperacion(n){
  let v = 0;
  ANALISTA_OPERACION.escala.forEach(t=>{ if(n >= t.desde) v = t.valor; });
  return v;
}
function pagoAnalistaOperaciones(n){
  if(ANALISTA_OPERACION.modo==='escalonado'){
    let total = 0; for(let k=1;k<=n;k++) total += valorPorOperacion(k); return total;
  }
  return n * valorPorOperacion(n);
}
// Siguiente rango por alcanzar (o null si ya está en el último).
function proximoRangoAnalista(n){
  const t = ANALISTA_OPERACION.escala.find(x=>x.desde > n);
  return t ? { desde:t.desde, valor:t.valor, faltan:t.desde-n } : null;
}
// ¿Quién gestionó el crédito? La analista marcada en el crédito; si no
// hay, la propia titular si es analista; si no, la analista asignada al asesor.
function analistaDeCredito(c){
  return c.analista_gestion_id || (c.perfiles?.rol==='analista' ? c.titular_id : (c.perfiles?.analista_id || null));
}
async function calcularPagoAnalistasOperacion(analistaId, mesISO, desdeFecha){
  const inicio = desdeFecha && desdeFecha > mesISO + '-01' ? desdeFecha : mesISO + '-01';
  const fin = primerDiaMesSiguiente(mesISO);
  const { data } = await supabase.from('creditos')
    .select('id, monto, monto_grupo, tramo, estado, entidad_id, titular_id, analista_gestion_id, fecha_desembolso, entidades:entidad_id(tipo), perfiles:titular_id(rol, analista_id)')
    .eq('estado', 'desembolsado')
    .gte('fecha_desembolso', inicio).lt('fecha_desembolso', fin)
    .order('fecha_desembolso', { ascending:true });
  const porAnalista = {};
  (data||[]).forEach(c=>{
    const a = analistaDeCredito(c);
    if(!a) return;
    if(c.perfiles?.rol==='analista' && c.titular_id===a) return;   // su mercado natural se paga por puntos, no por operación
    if(c.tramo==='excedente') return;   // compra de cartera: la operación ya contó con el tramo de la cartera
    (porAnalista[a] = porAnalista[a] || []).push(c);
  });
  const ids = analistaId ? [analistaId] : Object.keys(porAnalista);
  const detalle = { BANCO:{comisionTotal:0, excedenteTotal:0, acumuladoMillones:0, porCredito:[]}, FINANCIERA:{comisionTotal:0, excedenteTotal:0, acumuladoMillones:0, porCredito:[]} };
  let comisionTotal = 0;
  const resumen = {};
  ids.forEach(id=>{
    const lista = porAnalista[id] || [];
    const n = lista.length;
    const pago = pagoAnalistaOperaciones(n);
    resumen[id] = { operaciones:n, valorOperacion:valorPorOperacion(n), pago, proximo:proximoRangoAnalista(n) };
    comisionTotal += pago;
    lista.forEach(c=>{
      const t = c.entidades?.tipo;
      if(!detalle[t]) return;
      detalle[t].acumuladoMillones += millonesExactos(montoParaMetas(c));
      detalle[t].porCredito.push({ credito:c, excedente:0, comisionCredito: n ? pago/n : 0 });
      detalle[t].comisionTotal += n ? pago/n : 0;
    });
  });
  const mia = analistaId ? resumen[analistaId] : null;
  return { comisionTotal, detalle, modo:'operacion', porAnalista:resumen,
    operaciones: mia ? mia.operaciones : null, valorOperacion: mia ? mia.valorOperacion : null, proximo: mia ? mia.proximo : null };
}

/* ============================================================
   COMISIÓN DE EQUIPO DE LA ANALISTA — con umbral por categoría.
   Los primeros X millones RADICADOS este mes en bancos (o en
   financieras) son el "colchón" que cubre su salario — no generan
   nada. Lo que pase de ese umbral, SOLO SI YA SE DESEMBOLSÓ, genera
   comisión con la tarifa propia de cada entidad específica. Se
   reinicia cada mes. Editable aquí si el umbral llega a cambiar.
   ============================================================ */
const UMBRAL_ANALISTA_MILLONES = { BANCO: 800, FINANCIERA: 300 };

// creditosOrdenados debe venir ordenado por fecha de radicación
// (created_at asc) — el orden importa porque decide cuáles créditos
// "llenan" el colchón primero y cuáles quedan en la zona que sí paga.
function calcularExcedenteYComision(creditosOrdenados, umbralMillones, valorPunto, tarifaPorEntidad){
  let acumulado = 0, comisionTotal = 0, excedenteTotal = 0;
  const porCredito = [];
  creditosOrdenados.forEach(c=>{
    const millones = millonesExactos(c.monto);
    const antes = acumulado;
    acumulado += millones;
    const excedente = Math.max(0, acumulado-umbralMillones) - Math.max(0, antes-umbralMillones);
    excedenteTotal += excedente;
    let comisionCredito = 0;
    if(c.estado==='desembolsado' && excedente>0){
      const tarifa = tarifaPorEntidad[c.entidad_id] || 0;
      comisionCredito = excedente * tarifa * valorPunto;
      comisionTotal += comisionCredito;
    }
    porCredito.push({ credito:c, excedente, comisionCredito });
  });
  return { comisionTotal, excedenteTotal, acumuladoMillones:acumulado, porCredito };
}

// Trae la tarifa de analista vigente para cada entidad en una fecha
// dada (hoy por defecto) — lo usa el cierre mensual histórico para
// saber qué tarifa regía en un mes pasado.
async function mapaTarifaAnalistaPorEntidad(fecha){
  const { data } = await supabase.from('tarifa_analista_equipo_historial').select('*')
    .lte('vigente_desde', fecha || hoyISO())
    .order('vigente_desde', { ascending:false })
    .order('created_at', { ascending:false });
  const mapa = {};
  (data||[]).forEach(fila=>{ if(!(fila.entidad_id in mapa)) mapa[fila.entidad_id] = fila.tarifa_por_millon; });
  return mapa;
}

// Primer día del mes siguiente a mesISO ('YYYY-MM') — límite superior
// (exclusivo) para acotar una consulta a un mes exacto.
function primerDiaMesSiguiente(mesISO){
  const [y,m] = mesISO.split('-').map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0,10); // m ya es el índice 0-based del mes siguiente
}
// Último día calendario de mesISO — se usa como "fecha" de referencia
// para saber qué configuración/tarifa regía durante ese mes.
function ultimoDiaDelMes(mesISO){
  const [y,m] = mesISO.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0,10); // día 0 del mes siguiente = último día de este mes
}

// Calcula la comisión de equipo completa (bancos + financieras) para
// un conjunto de asesores, en el mes indicado (el actual por defecto).
// asesorIds=null cuenta TODOS los asesores (útil para el costo total
// de la empresa); pasar una lista de ids cuenta solo esos asesores
// (los asignados a una analista).
//
// IMPORTANTE: el colchón y la comisión de equipo se calculan SOLO con
// lo que ya se desembolsó dentro de ese mes exacto (fecha_desembolso),
// nunca con lo radicado — así un crédito nunca "llena colchón" en el
// mes que se radica y luego vuelve a aparecer en el mes que se
// desembolsa. Cuenta una sola vez, en el mes real del desembolso.
//
// analistaId (opcional): además de los créditos de esos asesores,
// suma los créditos de oficina aliada o de producción propia del
// admin que esa analista específica gestionó operativamente
// (creditos.analista_gestion_id) — normalmente esos créditos NO le
// suman a nadie, solo cuando el admin marca explícitamente quién
// intervino. Si no se pasa analistaId (asesorIds=null, cálculo para
// TODA la empresa), se incluyen todos los créditos gestionados sin
// importar cuál analista quedó asignada.
async function calcularComisionEquipoAnalista(asesorIds, analistaId, mesISO){
  mesISO = mesISO || mesActualISO();
  const D = NUEVO_ESQUEMA_DESDE, mesD = D.slice(0,7);
  if(mesISO < mesD) return calcularComisionEquipoAnalistaLegacy(asesorIds, analistaId, mesISO);
  if(mesISO > mesD) return calcularPagoAnalistasOperacion(analistaId, mesISO, null);
  // Mes de transición: antes del 17 con la regla anterior, desde el 17 por operación.
  const [a, b] = await Promise.all([
    calcularComisionEquipoAnalistaLegacy(asesorIds, analistaId, mesISO, D),
    calcularPagoAnalistasOperacion(analistaId, mesISO, D),
  ]);
  const detalle = {};
  ['BANCO','FINANCIERA'].forEach(t=>{
    detalle[t] = {
      comisionTotal: a.detalle[t].comisionTotal + b.detalle[t].comisionTotal,
      excedenteTotal: a.detalle[t].excedenteTotal + b.detalle[t].excedenteTotal,
      acumuladoMillones: a.detalle[t].acumuladoMillones + b.detalle[t].acumuladoMillones,
      porCredito: a.detalle[t].porCredito.concat(b.detalle[t].porCredito),
    };
  });
  return Object.assign({}, b, { comisionTotal: a.comisionTotal + b.comisionTotal, detalle, mixto:true, comisionAnterior: a.comisionTotal });
}
// Regla anterior (umbral de equipo). hastaFecha (exclusiva) limita a lo anterior al esquema nuevo.
async function calcularComisionEquipoAnalistaLegacy(asesorIds, analistaId, mesISO, hastaFecha){
  mesISO = mesISO || mesActualISO();
  const inicio = mesISO + '-01';
  const fin = hastaFecha || primerDiaMesSiguiente(mesISO);
  const fechaRef = ultimoDiaDelMes(mesISO);

  const { data } = await supabase.from('creditos')
    .select('id, monto, estado, entidad_id, titular_id, analista_gestion_id, fecha_desembolso, entidades:entidad_id(tipo), perfiles:titular_id(rol)')
    .eq('estado', 'desembolsado')
    .gte('fecha_desembolso', inicio)
    .lt('fecha_desembolso', fin)
    .order('fecha_desembolso', { ascending:true });
  const todos = data || [];
  let creditosAsesor = todos.filter(c=>c.perfiles?.rol==='asesor');
  if(asesorIds) creditosAsesor = creditosAsesor.filter(c=>asesorIds.includes(c.titular_id));

  let creditosGestionados = todos.filter(c=>
    (c.perfiles?.rol==='oficina_aliada' || c.perfiles?.rol==='admin') && c.analista_gestion_id
  );
  if(analistaId) creditosGestionados = creditosGestionados.filter(c=>c.analista_gestion_id===analistaId);

  let creditos = creditosAsesor.concat(creditosGestionados);

  const cfg = await configVigente(fechaRef);
  const tarifaPorEntidad = await mapaTarifaAnalistaPorEntidad(fechaRef);
  const valorPunto = cfg ? cfg.valor_punto : 0;

  const resultado = {};
  ['BANCO','FINANCIERA'].forEach(tipo=>{
    const deEstaCategoria = creditos.filter(c=>c.entidades?.tipo===tipo);
    resultado[tipo] = calcularExcedenteYComision(deEstaCategoria, UMBRAL_ANALISTA_MILLONES[tipo], valorPunto, tarifaPorEntidad);
  });
  const comisionTotal = resultado.BANCO.comisionTotal + resultado.FINANCIERA.comisionTotal;
  return { comisionTotal, detalle: resultado };
}

// =====================================================================
// LEAD DE OFICINA ALIADA TERMINADO POR UN ASESOR (SQL 48, columna creditos.aliado_id)
// El crédito es del asesor (le cuenta para pisos y metas) y se le paga como siempre.
// De la comisión de la entidad, lo que queda después del pago del asesor se reparte
// mitad para la oficina aliada y mitad para Credixpertos. Si el asesor no cumple sus
// pisos (su pago del crédito es $0), toda la comisión va mitad y mitad.
// =====================================================================
function esLeadAliado(c){ return !!(c && c.aliado_id && c.aliado_id !== c.titular_id && (c.perfiles||{}).rol !== 'oficina_aliada'); }
function repartoLeadAliado(c, comisionTitular){
  const ingreso = millonesExactos(c.monto) * (+((c.entidades||{}).entidad_paga) || 0);
  const titular = Math.max(0, +comisionTitular || 0);
  const resto = Math.max(0, ingreso - titular);
  return { ingreso, titular, aliado: resto / 2, empresa: ingreso - titular - resto / 2 };
}
// Créditos desembolsados en el mes que son leads de esta oficina aliada, con su reparto
async function creditosLeadAliado(aliadoId, mes){
  const ini = mes + '-01', fin = primerDiaMesSiguiente(mes);
  const sel = '*, entidades:entidad_id(nombre, tipo, entidad_paga, pago_planta_natural, pago_planta_empresa), perfiles:titular_id(nombre, rol, tipo_asesor)';
  const { data, error } = await supabase.from('creditos').select(sel).eq('aliado_id', aliadoId).eq('estado','desembolsado')
    .gte('fecha_desembolso', ini).lt('fecha_desembolso', fin).order('fecha_desembolso');
  if(error || !data) return [];
  const lista = data.filter(esLeadAliado);
  const cfg = await configVigente(ultimoDiaDelMes(mes)); const vp = cfg ? cfg.valor_punto : 0;
  const aj = {};
  for(const t of [...new Set(lista.filter(c=>c.perfiles?.rol==='asesor').map(c=>c.titular_id))]){
    const { data: suyos } = await supabase.from('creditos').select('*, entidades:entidad_id(nombre, tipo, entidad_paga, pago_planta_natural, pago_planta_empresa)')
      .eq('titular_id', t).eq('estado','desembolsado').gte('fecha_desembolso', ini).lt('fecha_desembolso', fin);
    const c0 = lista.find(c=>c.titular_id===t);
    aj[t] = evaluarAjusteAsesor(c0.perfiles?.tipo_asesor, mes, suyos || []);
  }
  return lista.map(c=>{
    const rol = c.perfiles?.rol; let ct = 0;
    if(rol==='asesor') ct = comisionCreditoAsesor(c, aj[c.titular_id], vp);
    else if(rol==='coordinador') ct = (+c.puntos_calculados||0) * vp;
    else if(rol==='analista' && analistaPropioCuenta(c)) ct = +c.puntos_calculados || 0;
    return Object.assign({}, c, { reparto: repartoLeadAliado(c, ct) });
  });
}

// =====================================================================
// PAGO DE UNA PERSONA EN UN MES — un solo cálculo con las mismas reglas
// que usan el portal del asesor y el de la analista. Lo usa el admin para
// verificar que la liquidación, el cierre y lo que la persona ve coincidan.
// Devuelve las partes y el total:
//   porCreditos      comisión por sus créditos desembolsados (asesor: comisión variable;
//                    oficina aliada: su %; analista: su mercado natural)
//   garantizadoNivel garantizado por nivel de puntos (call center)
//   equipo           analista: pago por operaciones / equipo
//   asistencia       garantizado del primer mes confirmado (aceleradores tipo garantizado)
//   bonos            aceleradores y demás bonos manuales del mes
// =====================================================================
async function calcularPagoPersona(perfil, mes){
  const ini = mes + '-01', fin = primerDiaMesSiguiente(mes);
  const sel = '*, entidades:entidad_id(nombre, tipo, entidad_paga, pago_planta_natural, pago_planta_empresa)';
  const [rC, rA] = await Promise.all([
    supabase.from('creditos').select(sel).eq('titular_id', perfil.id).eq('estado','desembolsado').gte('fecha_desembolso', ini).lt('fecha_desembolso', fin),
    supabase.from('aceleradores').select('*').eq('perfil_id', perfil.id).eq('mes', mes),
  ]);
  const cred = rC.data || [], acel = rA.data || [];
  const r = { porCreditos:0, garantizadoNivel:0, equipo:0, asistencia:0, bonos:0, creditos:cred.length };
  acel.forEach(a=>{ if(a.tipo==='garantizado') r.asistencia += (+a.monto||0); else r.bonos += (+a.monto||0); });
  if(perfil.rol==='asesor'){
    const cfg = await configVigente(ultimoDiaDelMes(mes));
    const aj = evaluarAjusteAsesor(perfil.tipo_asesor, mes, cred);
    const pts = cred.reduce((s,c)=>s+(+c.puntos_calculados||0),0);
    const b = cfg ? calcBonoAsesor(pts, cfg, aj) : { comisionVariable:0, garantizado:0 };
    r.porCreditos = b.comisionVariable || 0; r.garantizadoNivel = b.garantizado || 0;
  } else if(perfil.rol==='oficina_aliada'){
    r.porCreditos = cred.reduce((s,c)=>s+(+c.puntos_calculados||0),0);
    const leads = await creditosLeadAliado(perfil.id, mes);
    r.leadsAsesor = leads.reduce((s,c)=>s+c.reparto.aliado,0);
    r.porCreditos += r.leadsAsesor;
  } else if(perfil.rol==='coordinador'){
    const cfg = await configVigente(ultimoDiaDelMes(mes));
    r.porCreditos = cred.reduce((s,c)=>s+(+c.puntos_calculados||0),0) * (cfg ? cfg.valor_punto : 0);
  } else if(perfil.rol==='analista'){
    r.porCreditos = cred.filter(analistaPropioCuenta).reduce((s,c)=>s+(+c.puntos_calculados||0),0);
    const { data: suyos } = await supabase.from('perfiles').select('id').eq('rol','asesor').eq('analista_id', perfil.id);
    const eq = await calcularComisionEquipoAnalista((suyos||[]).map(a=>a.id), perfil.id, mes);
    r.equipo = eq.comisionTotal || 0;
  }
  r.total = r.porCreditos + r.garantizadoNivel + r.equipo + r.asistencia + r.bonos;
  return r;
}
