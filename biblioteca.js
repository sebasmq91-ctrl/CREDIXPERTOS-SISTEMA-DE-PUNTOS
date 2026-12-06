/* =====================================================================
   biblioteca.js — Biblioteca de objeciones (clínica de ventas)
   Se monta con: montarBiblioteca(elemento)
   El contenido está en BIB_ITEMS: se puede editar el texto aquí.
   ===================================================================== */
const BIB_ITEMS = [
  { id:'metodo', titulo:'Método para cualquier duda: cuatro pasos', etiqueta:'Método', buscar:'metodo pasos preguntar confirmar cerrar',
    detras:'Antes de responder una duda, hay que saber cuál es la duda real. Siempre parte de una pregunta: "¿Qué es lo que más lo hace dudar para tomar este crédito: el plazo, la cuota, la tasa, los costos u otra cosa?"',
    pasos:[
      ['Preguntar y escuchar','No rebatir de inmediato. Primero que el cliente diga qué lo hace dudar.'],
      ['Confirmar','"Entonces lo que lo preocupa es el plazo, ¿es lo único que lo frena?" Así se aísla la duda real y no aparece otra después.'],
      ['Responder con un hecho y un ejemplo','Lo que hacen otros clientes pesa más que un argumento.'],
      ['Volver a la necesidad y cerrar','Recordarle para qué es el crédito (sanar deudas, ponerse al día) y cerrar con una pregunta: "¿Le parece si lo dejamos radicado hoy?"'],
    ],
    nota:'Regla del equipo: no prometer nada que no esté en la política de la entidad. Si hay una condición (prepago, costos, tasa), se confirma con la entidad antes de decírsela al cliente.' },

  { id:'plazo', titulo:'"El plazo es muy largo"', etiqueta:'Plazo', buscar:'plazo años intereses abono capital prima',
    detras:'El cliente siente que va a pagar muchos años y que los intereses se le van a acumular.',
    respuesta:'"No se preocupe por el plazo. El crédito lo puede pagar anticipadamente. Muchos clientes, cuando lo toman, con la prima, con algún negocio o con algún dinero extra, abonan a capital con reducción de tiempo. Así el plazo va bajando y los intereses disminuyen. Eso lo hace la mayoría de los clientes y la idea es que usted también lo haga. Lo importante es que lo que se le desembolsa sea lo que realmente necesita hoy para sanar o pagar sus deudas y quedar al día con todo."',
    preguntas:['"¿Qué ingresos extra tiene durante el año, como la prima u otros?"','"¿Cuánto necesita hoy para quedar al día con todo?"'],
    nodecir:['"El plazo no importa." Sí importa, por eso se le muestra cómo reducirlo.','Que abonar a capital no tiene ningún costo, sin confirmarlo antes con la entidad.'] },

  { id:'cuota', titulo:'"La cuota no me alcanza"', etiqueta:'Cuota', buscar:'cuota pension salario alcanza descuento deudas',
    detras:'Teme que la cuota no le alcance con lo que le queda de su pensión o salario.',
    respuesta:'"Vamos a mirar la cuota juntos. Primero sume lo que paga hoy entre todas sus deudas. Si con este crédito las cancelamos, lo que sale cada mes puede ser igual o menor, y además queda en una sola cuota. Si quiere que la cuota sea más baja, se puede ajustar el plazo, y después, cuando tenga un dinero extra, abona a capital y lo reduce."',
    preguntas:['"¿Cuánto paga hoy en total por mes entre cuotas, tarjetas y otros pagos?"','"¿Qué cuota cómoda tendría en mente?"'],
    nodecir:['"La cuota es pequeña." Se le muestra el número real frente a lo que paga hoy.','Ofrecer una cuota que pase la capacidad de descuento del cliente.'] },

  { id:'tasa', titulo:'"La tasa es muy alta" / "en otro lado me ofrecen más"', etiqueta:'Tasa', buscar:'tasa interes alta otro lado ofrecen mas comparar',
    detras:'Cree que la tasa es alta o que en otro lugar le dieron una mejor.',
    respuesta:'"Entiendo que la tasa le importe. Comparémosla con lo que paga hoy: por lo general una tarjeta de crédito o un préstamo sin descuento por nómina o pensión cuesta más que una libranza. Nosotros trabajamos con varias entidades y buscamos la que mejor le quede a su perfil. Lo que cuenta es lo que paga en total y que lo desembolsado le resuelva lo que necesita."',
    preguntas:['"¿Con qué tasa la está comparando?"','"Esa oferta, ¿ya está aprobada y le desembolsan el mismo valor?"'],
    nodecir:['Una tasa inventada o "es la más baja del mercado" sin poder demostrarlo.','Criticar a otra entidad. Se compara con datos.'],
    nota:'Si dice que en otro lado le ofrecen más: pedirle que compare el valor total a pagar, no solo el monto prestado.' },

  { id:'costos', titulo:'"Me da miedo que me cobren cosas"', etiqueta:'Costos', buscar:'costos cobros ocultos desglose neto',
    detras:'Miedo a cobros que no le explicaron o que aparezcan después de firmar.',
    respuesta:'"Tiene razón en preguntar. Antes de firmar le muestro cada costo con su nombre y para qué es, y cuánto es lo que realmente le llega a la mano. Si algo no le queda claro, lo revisamos juntos antes de radicar. Aquí no hay nada oculto."',
    preguntas:['"¿Qué le han cobrado antes que le haya parecido injusto?"','"¿Quiere que le muestre el desglose completo?"'],
    nodecir:['"Son costos mínimos." Se dice el valor exacto.','Costos que no se hayan confirmado con la entidad para ese crédito.'],
    nota:'Herramienta: tener a la mano un desglose simple con valor aprobado, costos, valor neto que recibe y cuota.' },

  { id:'financiera', titulo:'"Esto es muy caro" (cliente con reporte o embargo, financiera)', etiqueta:'Financiera', buscar:'caro financiera reporte centrales riesgo embargo fondo garantias banco 30 millones 40',
    detras:'Estos créditos cuestan más porque el riesgo es mayor, y se lo decimos de frente desde el primer día. Sirve cuando el cliente duda por los costos o la tasa y tiene reporte en centrales de riesgo o embargos.',
    pasos:[
      ['Reconocer lo que el cliente quisiera','"A usted yo quisiera ofrecerle un banco, con costos bajos y una tasa baja."'],
      ['Decir con claridad por qué hoy no es posible','Tiene un reporte en centrales de riesgo o un embargo. Hoy un banco lo negaría. Se dice como un hecho, no como reproche.'],
      ['Explicar para qué existen estas entidades','Se crearon para prestarle a quienes no pueden acceder a un banco aunque tengan nómina o pensión: docentes y pensionados. Sirven para ponerse al día con lo atrasado o reportado.'],
      ['Explicar por qué cuestan más','Le prestan a una persona con historial débil, una inversión de más riesgo: puede haber embargo o insolvencia. Por eso deben pagar un fondo de garantías más costoso para cubrir ese riesgo, y ese costo se refleja en el crédito.'],
      ['Mostrar la diferencia con quien no es claro','Hay asesores que dicen "le presto 30 millones" y a los dos o tres meses el cliente descubre que debe 40. Aquí se muestra el valor real desde el principio.'],
      ['Cerrar con sinceridad','"Preferimos que nos diga que no, pero sabiendo todo. No queremos clientes reclamando después por información que no se les dio." Y la invitación: compare y pida siempre el valor total a pagar.'],
    ],
    respuesta:'"Mire, yo quisiera ofrecerle un banco con costos bajos y una tasa bajita. Pero hoy usted tiene un reporte en centrales de riesgo y puede tener algún embargo. Si va a un banco en este momento, se lo van a negar. Estas entidades se crearon precisamente para que las personas que tienen nómina o pensión, aunque estén reportadas, puedan acceder a un crédito y ponerse al día con lo que tienen atrasado. Cuestan más porque le están prestando a una persona con historial difícil. Eso es un riesgo: puede haber un embargo o una insolvencia. Por eso la entidad debe pagar un fondo de garantías más costoso para cubrir ese riesgo. Y le digo algo: hay quienes le dicen \'le presto 30 millones\' y a los tres meses el cliente se entera de que debe 40. Aquí no. Le muestro el valor real desde hoy. Preferimos que nos diga que no, pero bien informado, antes que un problema después. Y si no hace el crédito con nosotros, compare y pida siempre el valor total a pagar."',
    nodecir:['Nombrar o hablar mal de otros asesores o entidades. Basta con la comparación del total.','Recomendar al cliente que deje de pagar sus deudas. La decisión sobre sus deudas es suya; nuestro papel es informar.','Prometer costos, tasas o condiciones sin confirmarlas con la entidad.'],
    nota:'Antes de usar la explicación del fondo de garantías con un cliente, confirme con la entidad cómo se aplica en ese crédito y use sus propias palabras.' },

  { id:'pensionados', titulo:'"No necesito el dinero" (recién pensionados)', etiqueta:'Recién pensionados', buscar:'no necesito dinero recien pensionados colpensiones liquidez primas necesidad',
    detras:'En la base de Colpensiones, los recién pensionados rechazan el crédito porque hoy no sienten la necesidad: acaban de pensionarse, tienen liquidez y es época de primas. No es una duda sobre plazo, cuota o tasa, es falta de urgencia. Hoy no se trata de cerrar el crédito, sino de que, cuando el cliente decida tomar uno, Credixpertos sea la primera opción.',
    pasos:[
      ['Aceptar la objeción','"Qué bueno que hoy no lo necesita. No lo llamo para venderle un crédito." Baja la presión y mantiene la conversación abierta.'],
      ['Preguntar por sus planes, no ofrecer','"¿Qué proyectos tiene ahora que se pensionó? ¿Arreglar la casa, un vehículo, ayudar a los hijos, un negocio?" Solo se menciona el crédito si encaja con lo que el cliente cuenta.'],
      ['Mirar si trae deudas de antes','Muchos llegan a la pensión con tarjetas o cuotas de cuando trabajaban. Si las hay, ahí sí hay una necesidad que atender.'],
      ['Dejarle claro cómo funciona','En dos minutos: qué es una libranza sobre la pensión, que la cuota se descuenta directamente y cuánto podría acceder.'],
      ['Pedir permiso para volver','"¿Le parece si lo llamo en unos meses para ver cómo le va?" Anotar la fecha y cumplirla.'],
      ['Mantener una presencia útil','Un mensaje periódico con información que le sirva a un pensionado, sin insistir en vender.'],
    ],
    respuesta:'"Me alegra que hoy esté tranquilo con el dinero. No lo llamo a presionarlo, sino a que sepa que existimos. Si algún día quiere hacer algo, como arreglar la casa, ayudar a un hijo o poner al día algo pendiente, usted ya sabe cuánto podría acceder y cómo funciona, sin compromiso. ¿Le parece si le dejo mis datos y lo llamo en unos meses para ver cómo va todo?"',
    nodecir:['Inventar urgencia ("aproveche ahora") o presionar a quien no necesita el dinero.','Insistir después de un no claro. Si dice que no lo vuelvan a llamar, se respeta y se anota.','Contactar sin autorización para tratar sus datos: antes de trabajar esta base, confirmar de dónde viene y que el contacto sea permitido.'],
    nota:'Anotar de cada llamada: si hay una necesidad (deuda o proyecto), el motivo del no y la fecha acordada para volver a llamar.' },

  { id:'otras', titulo:'Otras dudas frecuentes', etiqueta:'Otras dudas', buscar:'voy a pensarlo no confio muchas deudas no es el momento consulto familia',
    tabla:[
      ['"Voy a pensarlo"','Hay una duda sin decir','"Claro. Para ayudarle a decidir, ¿qué es lo que le gustaría pensar: el plazo, la cuota, la tasa o los costos?"'],
      ['"No confío"','Miedo a un fraude o a que no le cumplan','Explicar quiénes somos, cómo es el proceso y que el desembolso lo hace la entidad. Invitarlo a verificar.'],
      ['"Ya tengo muchas deudas"','Teme endeudarse más','Mostrar que el crédito sirve para sanar esas deudas y bajar a una sola cuota.'],
      ['"No es el momento"','Falta de urgencia','"¿Qué tendría que pasar para que sí lo sea?" Mostrar lo que le cuesta seguir como está.'],
      ['"Lo consulto con mi familia"','Quiere respaldo','Ofrecer una llamada o un resumen para compartir. Dejar fecha para retomar.'],
    ] },
];

(function(){
  const q = document.createElement('style');
  q.textContent = `
  .bib-card{background:#fff;border:1px solid var(--border,#E6EAEE);border-radius:20px;margin-bottom:18px;}
  .bib-card>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:14px 22px;} .bib-card>summary::-webkit-details-marker{display:none;}
  .bib-tit{font-family:'Manrope',sans-serif;font-weight:800;font-size:16px;flex:1;} .bib-sub{font-size:12px;color:var(--muted,#6B7A89);font-weight:500;margin-left:8px;}
  .bib-ver{font-size:12px;font-weight:700;color:#0E6472;} .bib-card[open] .bib-ver-c{display:none;} .bib-ver-a{display:none;} .bib-card[open] .bib-ver-a{display:inline;}
  .bib-cuerpo{padding:0 22px 20px;border-top:1px solid var(--border,#E6EAEE);padding-top:14px;}
  .bib-buscar{width:100%;font-size:14px;padding:10px 14px;border:1px solid var(--border,#E6EAEE);border-radius:12px;margin-bottom:10px;font-family:inherit;}
  .bib-atajos{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;} .bib-atajo{border:1px solid #BFE0E4;background:#F0FBFC;color:#0E6472;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;}
  .bib-item{border:1px solid var(--border,#E6EAEE);border-radius:14px;margin-bottom:8px;overflow:hidden;} .bib-item>summary{cursor:pointer;padding:11px 16px;font-weight:700;font-size:14px;display:flex;align-items:center;gap:10px;background:#F7FAFB;list-style:none;} .bib-item>summary::-webkit-details-marker{display:none;}
  .bib-et{font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;padding:2px 8px;border-radius:6px;background:#E6FBFC;color:#0a5c6e;white-space:nowrap;}
  .bib-in{padding:6px 16px 14px;font-size:13.5px;line-height:1.55;} .bib-in h4{font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#0E6472;margin:14px 0 5px;}
  .bib-quote{border-left:4px solid #1AD4E0;background:#F4FBFC;padding:10px 14px;border-radius:0 10px 10px 0;font-size:13.5px;}
  .bib-in ul{margin:0;padding-left:18px;} .bib-in li{margin-bottom:3px;} .bib-no li{color:#8A2A2A;}
  .bib-paso{display:grid;grid-template-columns:26px 1fr;gap:10px;margin-bottom:8px;} .bib-n{width:24px;height:24px;border-radius:50%;background:#0A2540;color:#fff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;} .bib-paso b{display:block;}
  .bib-nota{margin-top:12px;font-size:12.5px;background:#FDF8E8;border-radius:10px;padding:8px 12px;color:#6B5518;}
  .bib-tabla{width:100%;border-collapse:collapse;font-size:13px;} .bib-tabla th{text-align:left;font-size:10.5px;text-transform:uppercase;color:#6B7A89;padding:4px 8px;} .bib-tabla td{padding:7px 8px;border-top:1px solid #E6EAEE;vertical-align:top;}
  .bib-copiar{font-size:11px;font-weight:700;color:#0E6472;background:none;border:1px solid #BFE0E4;border-radius:999px;padding:3px 10px;cursor:pointer;margin-top:6px;font-family:inherit;}
  `;
  document.head.appendChild(q);
})();

function bibEsc(t){ return String(t==null?'':t).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function bibNorm(t){ return String(t||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); }
function bibItemHTML(it){
  let h = '';
  if(it.detras) h += `<h4>Qué hay detrás</h4><div>${bibEsc(it.detras)}</div>`;
  if(it.pasos) h += `<h4>Pasos</h4>` + it.pasos.map((p,i)=>`<div class="bib-paso"><div class="bib-n">${i+1}</div><div><b>${bibEsc(p[0])}</b>${bibEsc(p[1])}</div></div>`).join('');
  if(it.respuesta) h += `<h4>${it.pasos ? 'Cómo suena en una conversación' : 'Respuesta sugerida'}</h4><div class="bib-quote">${bibEsc(it.respuesta)}</div><button class="bib-copiar" onclick="bibCopiar('${it.id}')">Copiar respuesta</button>`;
  if(it.preguntas) h += `<h4>Preguntas para apoyar</h4><ul>${it.preguntas.map(x=>`<li>${bibEsc(x)}</li>`).join('')}</ul>`;
  if(it.nodecir) h += `<h4>Qué no decir ni hacer</h4><ul class="bib-no">${it.nodecir.map(x=>`<li>${bibEsc(x)}</li>`).join('')}</ul>`;
  if(it.tabla) h += `<table class="bib-tabla"><thead><tr><th>El cliente dice</th><th>Qué hay detrás</th><th>Cómo responder</th></tr></thead><tbody>${it.tabla.map(r=>`<tr><td><b>${bibEsc(r[0])}</b></td><td>${bibEsc(r[1])}</td><td>${bibEsc(r[2])}</td></tr>`).join('')}</tbody></table>`;
  if(it.nota) h += `<div class="bib-nota">${bibEsc(it.nota)}</div>`;
  return h;
}
function bibLista(filtro){
  const f = bibNorm(filtro).trim();
  const items = BIB_ITEMS.filter(it=>!f || bibNorm([it.titulo,it.etiqueta,it.buscar,it.detras,it.respuesta,(it.pasos||[]).join(' '),(it.tabla||[]).join(' ')].join(' ')).includes(f));
  return items.map(it=>`<details class="bib-item" id="bib_${it.id}" ${f ? 'open' : ''}><summary><span class="bib-et">${bibEsc(it.etiqueta)}</span>${bibEsc(it.titulo)}</summary><div class="bib-in">${bibItemHTML(it)}</div></details>`).join('')
    || '<p style="color:#6B7A89;font-size:13px">No encontré nada con esa palabra. Prueba con "cuota", "tasa", "plazo" o "no confío".</p>';
}
function montarBiblioteca(el){
  if(!el) return;
  const atajos = [['Esto es muy caro','financiera'],['En otro lado me ofrecen más','tasa'],['No necesito el dinero','pensionados'],['Voy a pensarlo','otras'],['La cuota no me alcanza','cuota'],['El plazo es largo','plazo']];
  el.innerHTML = `<details class="bib-card" id="bibCard">
    <summary><span class="bib-tit">Biblioteca de objeciones<span class="bib-sub">Qué responder cuando el cliente duda</span></span><span class="bib-ver"><span class="bib-ver-c">Abrir</span><span class="bib-ver-a">Cerrar</span></span></summary>
    <div class="bib-cuerpo">
      <input type="search" class="bib-buscar" id="bibBuscar" placeholder="Busca una duda del cliente: cuota, tasa, plazo, no confío…" oninput="document.getElementById('bibLista').innerHTML = bibLista(this.value)">
      <div class="bib-atajos"><span style="font-size:11px;font-weight:700;color:#6B7A89;align-self:center">Si el cliente dice:</span>${atajos.map(a=>`<button class="bib-atajo" onclick="bibIr('${a[1]}')">${bibEsc(a[0])}</button>`).join('')}</div>
      <div id="bibLista">${bibLista('')}</div>
    </div></details>`;
}
function bibIr(id){
  document.getElementById('bibBuscar').value = '';
  document.getElementById('bibLista').innerHTML = bibLista('');
  const d = document.getElementById('bib_'+id); if(!d) return;
  d.open = true; d.scrollIntoView({ behavior:'smooth', block:'start' });
}
function bibCopiar(id){
  const it = BIB_ITEMS.find(x=>x.id===id); if(!it || !it.respuesta) return;
  const t = it.respuesta.replace(/^"|"$/g,'');
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(()=>alert('Respuesta copiada.')).catch(()=>{ prompt('Copia el texto:', t); });
}
