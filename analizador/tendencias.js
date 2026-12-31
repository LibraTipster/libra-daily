/* Libra · Motor de tendencias v2 "Método Alejandro" (06/12/2026 noche, punto 39 de Notion 01; decisión de Alejandro:
   "Sí, arranca"). Reemplaza a v1 (06/12 14:15) SIN quitar factores: Lc/Vc y precio siguen contando, ahora como puntaje.
   Idea (estilo Scout Picks): en cada partido de adultos que Betano lista para D+1 y D+2, revisa las líneas de Betano entre
   1.22 y 2.00 contra los últimos partidos de cada equipo ("se cumplió X de Y") y propone las mejores (máx. 2 por partido y
   nivel, de familias distintas). Pinnacle no decide nada.
   Datos: Betano JSON (mismo origen) + Libra Stats /ls/matchup (últimos 10 de cada equipo con local/visita, goles, remates,
   córners, tarjetas al estilo Betano: amarilla 1, roja 2) + su modelo de goles (Poisson) como referencia.
   Mercados: goles totales y de cada equipo, ambos anotan, doble oportunidad, córners totales y de equipo, tarjetas totales,
   remates totales y de equipo (nuevo en v2).
   Tasas: Lc = local en casa, Vc = visitante fuera, L6/V6 = últimos 6, L10/V10 = los 10.
   P Libra = 0,6·media(Lc,Vc,L10,V10) + 0,4·modelo (sin modelo: media − 3). Tope 85.

   NIVELES (salida):
   - TENDENCIA (se publica con Aprobado del Crítico): cuota 1.30–1.55 y pasa las compuertas.
   - TENDENCIA PRUEBA (va a la pestaña Pruebas, Decisión Descartada, Argumento "PRUEBA · TENDENCIA · <motivo>"):
       · "1.22-1.29": cuota 1.22–1.29 con L10 y V10 ≥ 80 (8 de 10 cada equipo) y ≥ 80 % de los factores.
       · "valor alto": cuota 1.56–2.00 que pasa las compuertas y P ≥ equilibrio.
       · "mercado en prueba": córners, tarjetas, doble oportunidad y remates (hasta que su modelo pase la prueba).
       · "más evidencia": DO "12", remates Más y Champions masculina, Serie A, Eredivisie y LaLiga 2 cuando no llegan a
         L10 y V10 ≥ 80 con Lc y Vc ≥ U. No se excluyen: se miden.
   COMPUERTAS (todas las familias): nLc ≥ 4 y nVc ≥ 4; L6 y V6 ≥ 4/6 (5/6 en córners, tarjetas, DO y remates);
     L10 y V10 ≥ U − 5 (U = 70; 80 en córners, tarjetas, DO y remates); en totales de goles, córners y remates,
     concordancia |L10 − V10| < 20 salvo que los dos estén ≥ 80.
   FACTORES (checklist, % cumplido): L10 ≥ 80, V10 ≥ 80, Lc ≥ U, Vc ≥ U, L6, V6, concordancia (totales), P ≥ equilibrio,
     modelo ≥ equilibrio (si hay modelo).
   PUNTAJE = (L10−U)+(V10−U) + 0,5·[(Lc−U)+(Vc−U)] + (P − equilibrio) + 5 si goles de equipo Menos + 5 si cuota 1.30–1.49
     − 10 si "más evidencia".
   Evidencia (prueba con los picks de Alejandro 01/11–06/12, research_notes/Metodo Alejandro/prueba_v2.md): v1 aceptaba 35
   (77 %, +1,3 %); v2 acepta 71 (82 %, +6,9 %); lo rechazado va −7,4 %. Dentro de muestra: se mide en vivo y con 4 perdidas
   de las primeras 10 una sección vuelve a prueba.
   AJUSTE 30/12/2026 noche (A27, OK de Alejandro: "Sí, exígelos"): TENDENCIA exige TODOS los factores (a = b). Si falta alguno sale como
     PRUEBA con el motivo "factores incompletos" y se sigue midiendo. Picks publicados con los factores anotados, 29/11–30/12: completos
     54-17 (+3,7 u), incompletos 25-22 (−12,4 u).
   GRADUADOS 30/12/2026 noche (A28, OK de Alejandro: "mantén los factores, pero pasemos esas dos tendencias de prueba a picks normales"):
     · goles totales y ambos anotan a cuota 1.22–1.29 con TODOS los factores (en Pruebas: 84-18, 82 %, hacía falta 80);
     · Más tarjetas a cuota 1.22–1.55 con TODOS los factores (en Pruebas: 25-8, 76 %; con los incompletos 45-12).
     Salen como "TENDENCIA (A28 …)". Si falta un factor siguen en Pruebas como antes. Se revisan con 30 resueltos nuevos cada uno.
   AJUSTE 25/12/2026 (A17, revisión de las Pruebas pedida por Alejandro; 1.671 resueltas del 07 al 25/12). Solo cambia el
     nivel PRUEBA, no lo que se publica:
       · córners y goles de equipo ya no entran a Pruebas con cuota menor de 1.30 (iban 150-81: 65 % cuando hacía falta 80 %);
       · los goles de equipo salen siempre como PRUEBA con el motivo "goles de equipo Más/Menos" (A9/A10 no los dejan publicar).
         Se cambia la etiqueta DESPUÉS de elegir, para que la selección de lo publicable quede igual que antes.
   AJUSTE 25/12/2026 noche (A21 y A22, pedido de Alejandro: "cámbiale aspectos" y "si aplicamos lo contrario"). Solo nivel PRUEBA; las líneas
     que ya salían no cambian, estas se AÑADEN:
       · A21 "versión ajustada": hasta 1 más por partido (12 por corrida) que cumpla la regla que mejor fue en las dos mitades de diciembre:
         equipo Menos del LOCAL, equipo Más con menos del 80 % de los factores (sin racha perfecta) y doble oportunidad del local (1X); cuota ≥ 1.30 en goles.
       · A22 "CONTRARIO": cuando sale una racha de córners (1.22–1.55) o "local Más 0.5", se mide el lado opuesto con su cuota REAL de Betano
         (máx. 1 por partido y tipo; 8 de córners y 4 del local por corrida). Es un experimento: en 18.952 partidos de historial la racha de
         córners acertó 76–78 %, así que lo normal es que el contrario pierda. Se cierra o se queda con 60 resueltos.
   AÑADIDO 28/12/2026 (A23, OK de Alejandro): modelo "El más barato del partido". Entre las líneas de goles, ambos anotan y doble oportunidad que
     pasan las compuertas, marca la que menos pierde contra el precio justo (EV ≥ baratoMin). Si ya salía, solo lleva la marca "MÁS BARATO"; si no,
     se AÑADE como PRUEBA (máx. 15 por corrida). También anota si los remates de los últimos 10 van a favor o en contra de la línea: por encima o
     por debajo de 26,5 por partido y 13,2 por equipo (media de Libra Stats). En 49.070 partidos la distancia fue de 1,4–2,2 puntos en Más 1.5. Solo informan.
   AÑADIDO 28/12/2026 noche (A24, OK de Alejandro): modelo "Gana con 2 Goles de Ventaja", solo Pruebas. Betano paga la apuesta a un equipo si se pone 2 goles
     arriba, aunque después no gane. Lista APARTE al final ("DOS GOLES | …"): no toca nada de lo de arriba. Pide que el partido tenga la oferta marcada en
     Betano (marketOffers, tipo 2) en el "Resultado del partido" normal (nunca SuperCuotas), cuota 1.40–2.00 y EV ≥ −2 % contando el pago anticipado.
     Falta el último filtro, "equipo en frío" (últimos 6 por debajo de lo que esperaba su cuota): lo pone frio.py en la Etapa A.
     Prueba: 18 ligas, 2021–2026 (research_notes/Aprendizaje 28-12/pruebas/modelo_dos_goles.py y repeticion_dos_goles.py). Se espera entre −2 % y +2 %.
   AÑADIDO 30/12/2026 (A25, OK de Alejandro: "puedes utilizar esas tres correcciones"), solo Pruebas. No cambia qué se publica ni la P de las TENDENCIA:
     · P corregida = la cuota de Betano sin comisión, movida un 15 % (en escala logística) hacia la racha. La P de antes queda como "P racha".
     · la racha entra mezclada con la media de su liga en ESTA temporada (stats/equipos.json, 115 partidos de peso); sin media de liga, con la cuota.
     · tarjetas y córners usan esa misma media de la temporada en curso.
     · entre las PRUEBA de un partido salen primero las que menos pierden por precio (P corregida × cuota). Las compuertas y niveles no cambian.
     Prueba con 1.336 Pruebas propias: la P vieja prometía 80,4 y 79,0; la corregida 71,2 y 69,7; salió 69,3 y 69,7.
     · "arco ±n" solo informa: puntos de diferencia entre lo que dicen los remates al arco y lo que dicen los goles recientes. En 111.459 partidos, con
       +6 o más el acierto superó a la cuota en +1,6 (2012-21) y +1,3 puntos (2021-26). Todavía no elige nada.
   Uso (pestaña de betano.pe, javascript_tool):
     eval(localStorage.getItem('tendcode'));
     window.__tend=null; window.__tendencias({desde:'AAAA-MM-DD', dias:2}).then(x=>{window.__tend=x}); 'started'
   Se lee window.__tend (texto) a los 2–4 minutos; window.__tendJ trae la lista; window.__tendLog los avisos.
   No escribe nada: cada fila sigue el ciclo normal (bajas, Crítico) antes de escribirse. */
(function(){
const BAD=/sub-?\d|u\d\d|juvenil|youth|reserv|femen|women|-f\/|d1-f|srl|simulated|amateur|munster|southern|national-league-south|delhi|regional|isthmian|northern-premier|premier-league-cup|revelacao|primavera|esports|efootball/i;
// 28/12/2026: Betano manda los Más/Menos dentro de tableLayout con selections vacías; se copian a selections (antes cada corrida lo hacía a mano)
const plano=j=>{ try{ for(const m of j.data.event.markets||[]) if(!(m.selections||[]).length&&m.tableLayout) m.selections=(m.tableLayout.rows||[]).flatMap(r=>(r.groupSelections||[]).flatMap(g=>g.selections||[])); }catch(e){} return j; };
const api=async u=>plano(await (await fetch('/api'+u+(u.includes('?')?'&':'?')+'req=la,s,stnf,c,mb,mbl')).json());
const RE=/^(\d\d\/\d\d) ([LV]) vs (.+?) (\d+)-(\d+) \| rem (\d+)-(\d+) \| arco (\d+)-(\d+) \| cor (\d+)-(\d+) \| falt (\d+)-(\d+) \| ama (\d+)-(\d+) \| roj (\d+)-(\d+) \| fdj (\d+)-(\d+)$/;
const parse=a=>(a||[]).map(s=>{const m=RE.exec(s); if(!m) return null; const n=m.slice(4).map(Number);
  return {v:m[2], g:[n[0],n[1]], rem:[n[2],n[3]], arco:[n[4],n[5]], cor:[n[6],n[7]], car:[n[10]+2*n[12], n[11]+2*n[13]]};}).filter(Boolean);
const LS='https://libra-stats.alejandrobq30.workers.dev/ls/matchup';
const simp=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\b(FC|CF|SC|AC|AFC|CD|UD|SD|RC|SV|FK|NK|SK|BK|IF|IK|AS|SS|US|Club|Calcio|Futbol|Football)\b\.?/gi,'').replace(/\s+/g,' ').trim();
async function stats(home,away,ymd){
  for (const [h,a] of [[home,away],[simp(home),simp(away)]]){
    try{ const j=await (await fetch(LS+'?home='+encodeURIComponent(h)+'&away='+encodeURIComponent(a)+'&date='+ymd+'&n=10&nocache='+Date.now())).json();
      if (j.found) return j; }catch(e){}
  }
  return null;
}
const pois=(l,k)=>{let p=Math.exp(-l),c=p;for(let i=1;i<=k;i++){p*=l/i;c+=p;}return c;}; // P(X<=k)
/* PRECIO JUSTO (28/12/2026): de las cuotas de Betano 1X2 (SuperCuotas si hay) y Más/Menos 2.5, sin margen, saca los goles esperados
   (Poisson con corrección de empates bajos, rho −0,04) y la probabilidad de cada línea de goles, ambos anotan y doble oportunidad.
   SOLO INFORMA ("justo P · EV"): no elige, no filtra y no cambia ningún nivel. Prueba: 49.161 partidos, 2019–2026, 18 ligas
   (research_notes/Aprendizaje 28-12): promete 76,3 % y sale 76,2 % en Más 1.5; las rachas no añaden nada a este precio (+0,1 ± 0,3 puntos). */
const pjPot=q=>{let a=.4,b=2.5;for(let i=0;i<50;i++){const k=(a+b)/2;q.reduce((s,x)=>s+Math.pow(x,k),0)>1?a=k:b=k;}return q.map(x=>Math.pow(x,(a+b)/2));};
const pjMat=(h,a)=>{const R=-0.04,N=11,f=l=>{const v=[Math.exp(-l)];for(let i=1;i<N;i++)v.push(v[i-1]*l/i);return v;},x=f(h),y=f(a),M=[];let s=0;
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){let p=x[i]*y[j];if(!i&&!j)p*=1-h*a*R;else if(i===1&&!j)p*=1+a*R;else if(!i&&j===1)p*=1+h*R;else if(i===1&&j===1)p*=1-R;M.push([i,j,p]);s+=p;}
  return g=>M.reduce((t,z)=>g(z[0],z[1])?t+z[2]:t,0)/s;};
// probabilidad de una línea de goles, ambos anotan o doble oportunidad a partir de una matriz de marcadores
const pLinea=(M,l)=>{ const L=l.ln, m=l.dir==='Más'; let x=null;
  if(l.fam==='goles') x=M((i,j)=>i+j>L); else if(l.fam==='golesL') x=M(i=>i>L); else if(l.fam==='golesV') x=M((i,j)=>j>L);
  else if(l.fam==='btts'){ const k=M((i,j)=>i>0&&j>0); return l.dir==='Sí'?k:1-k; }
  else if(l.fam==='dc') return M(l.dir==='1X'?(i,j)=>i>=j:l.dir==='X2'?(i,j)=>i<=j:(i,j)=>i!==j);
  return x==null?null:(m?x:1-x); };
/* A25 (30/12/2026): media de la liga en la temporada en curso para esa línea (0-1), o null si no hay perfil con 60 partidos. */
const SLUG={'inglaterra/premier-league':'E0','inglaterra/championship':'E1','espana/laliga':'SP1','espana/segunda-division':'SP2','alemania/bundesliga':'D1','alemania/2-bundesliga':'D2','italia/serie-a':'I1','francia/ligue-1':'F1',
  'paises-bajos/eredivisie':'N1','portugal/primeira-liga':'P1','turquia/super-lig':'T1','escocia/premiership':'SC0','belgica/1a-pro-league':'B1','grecia/super-league-1':'G1'};
const mediaLiga=(E,slug,l)=>{ const f=((((E||{}).ligas||{})[SLUG[slug]])||{}).perfil; if(!f||!(f.pj>=60)) return null;
  const x=l.fam==='goles'?f['mas'+String(l.ln).replace('.','')]:l.fam==='btts'?f.ambos:l.fam==='cor'?(f.corners_mas||{})[l.ln]:l.fam==='tar'?(f.tarjetas_mas||{})[l.ln]:null;
  if(x==null) return null; const p=(l.dir==='Más'||l.dir==='Sí')?x/100:1-x/100; return Math.min(.97,Math.max(.03,p)); };
const LG=p=>Math.log(p/(1-p));
const pCorregida=(justa,aciertos,n,media)=>{ const j=Math.min(.97,Math.max(.03,justa)), sh=(aciertos+115*(media==null?j:media))/(n+115); return 1/(1+Math.exp(-(LG(j)+.15*(LG(sh)-LG(j))))); };
function precioJusto(ms){ try{
  const by=n=>ms.find(m=>m.name===n), r=by('Resultado del partido SuperCuotas')||by('Resultado del partido'), g=by('Goles totales Más/Menos'); if(!r||!g) return null;
  const q=['1','X','2'].map(n=>(r.selections.find(s=>s.name===n)||{}).price), ln=re=>(g.selections.find(s=>+s.handicap===2.5&&re.test(s.name))||{}).price, o=ln(/^M[aá]s/i), u=ln(/^Menos/i);
  if(!q.every(x=>x>1)||!(o>1)||!(u>1)) return null;
  const p=pjPot(q.map(x=>1/x)), po=(1/o)/(1/o+1/u); let a=.3,b=7;
  for(let i=0;i<40;i++){const m=(a+b)/2;1-Math.exp(-m)*(1+m+m*m/2)<po?a=m:b=m;} const T=(a+b)/2; a=.03;b=.97;
  for(let i=0;i<20;i++){const s=(a+b)/2,M=pjMat(T*s,T*(1-s));M((i,j)=>i>j)-M((i,j)=>i<j)<p[0]-p[2]?a=s:b=s;}
  const s=(a+b)/2, M=pjMat(T*s,T*(1-s));
  const FJ=l=>l.fam==='goles'&&l.ln===2.5?(l.dir==='Más'?po:1-po):l.fam==='dc'?(l.dir==='1X'?p[0]+p[1]:l.dir==='X2'?p[1]+p[2]:p[0]+p[2]):pLinea(M,l);
  FJ.T=T; FJ.s=s; FJ.p=p; return FJ;
}catch(e){ return null; } }
/* A24: probabilidad de ponerse 2 goles arriba en algún momento y NO ganar, para local y visita. Ritmo de gol constante: n goles (Poisson de T) y cada uno es del
   local con probabilidad s. En 32.000 partidos pasó de 1,24 a 1,32 veces lo que sale aquí: el cálculo se queda corto, no se corrige hacia arriba. */
const dosGoles=(T,s)=>{ let w=Math.exp(-T), h=0, a=0, est=new Map([['0,0,0',1]]);
  for(let n=0;n<13;n++){ for(const [k,p] of est){ const [d,x,y]=k.split(',').map(Number); if(x&&d<=0) h+=w*p; if(y&&d>=0) a+=w*p; }
    const nu=new Map(); for(const [k,p] of est){ const [d,x,y]=k.split(',').map(Number); for(const [e,q] of [[d+1,s],[d-1,1-s]]){ const kk=[e,x||+(e>=2),y||+(e<=-2)].join(','); nu.set(kk,(nu.get(kk)||0)+p*q); } }
    est=nu; w*=T/(n+1); }
  return [h,a]; };
window.__pj={precioJusto,dosGoles,pLinea,mediaLiga,pCorregida}; // para las pruebas
const ESTRICTO=['Corners','Tarjetas','Doble oportunidad','Remates'];
const LIGAS_EVID_N=/^(UEFA Champions League|Serie A|Eredivisie|La ?Liga ?2|LaLiga Hypermotion|Segunda Divisi[oó]n)$/i; // nombre exacto de Libra Stats (no Brasileirão Serie A ni la Champions femenina)
window.__tendencias = async function(o){
  o=Object.assign({dias:2, min:1.22, max:2.00, u:70, uEstricto:80, maxPartidos:200, conc:4, baratoMin:-4, baratoMax:15, dosMin:1.40, dosMax:2.00, dosEv:-2}, o||{});
  const [Y,M,D]=o.desde.split('-').map(Number); const t0=Date.UTC(Y,M-1,D,5,0,0), t1=t0+o.dias*86400000;
  const log=[], cand=[], extra=[], contra=[], bara=[], dos=[], remT=[], resumen={ligas:0, partidos:0, conDatos:0, sinDatos:0, lineas:0}; let con2=0;
  let EQ=null; try{ EQ=window.__cytEq||(window.__cytEq=await (await fetch('https://raw.githubusercontent.com/LibraTipster/libra-daily/main/stats/equipos.json?nc='+Date.now())).json()); }catch(e){ log.push('A25: sin medias de liga, se usa solo la cuota: '+e); }
  // 1) descubrir todos los partidos de adultos
  const lj=await api('/sport/futbol/ligas/'); const urls=[...new Set((JSON.stringify(lj.data).match(/\/sport\/futbol\/[a-z0-9\-]+\/[a-z0-9\-]+\/\d+\//g)||[]))].filter(u=>!BAD.test(u));
  const evs=new Map(); let i=0;
  async function wl(){ while(i<urls.length){ const u=urls[i++]; try{ const j=await api(u); let any=false;
    for(const b of (j.data.blocks||[])) for(const e of (b.events||[])){ if(e.startTime>=t0&&e.startTime<t1&&!BAD.test(e.url||'')&&!evs.has(e.id)){ evs.set(e.id,{url:e.url,name:e.name,t:e.startTime,liga:u.split('/').slice(3,5).join('/')}); any=true; } }
    if(any) resumen.ligas++; }catch(e){} } }
  await Promise.all(Array.from({length:6},wl));
  const lista=[...evs.values()].sort((a,b)=>a.t-b.t).slice(0,o.maxPartidos); resumen.partidos=lista.length;
  // 2) por partido: mercados de Betano + tendencias
  let k=0;
  async function wp(){ while(k<lista.length){ const e=lista[k++]; try{
    const dat=(await api(e.url)).data, ev=dat.event, ms=ev.markets||[]; const [home,away]=(ev.participants||[]).map(p=>p.name);
    if(!home||!away) continue;
    const fl=new Date(ev.startTime-5*3600000).toISOString(); const fecha=fl.slice(0,10), hora=fl.slice(11,16), ymd=fecha.replace(/-/g,'');
    // A24: antes de Libra Stats, porque no usa rachas
    const dg=[]; try{ const rp=ms.find(m=>m.name==='Resultado del partido'), of=rp?(((dat.marketOffersData||{}).marketOffers||{})[rp.id]||[]):[];
      if(of.some(x=>x.offerTypeId===2||/2 goles de ventaja/i.test(x.text||''))){ con2++; const f=precioJusto(ms); if(f){ const D=dosGoles(f.T,f.s);
        for(const [nm,eq,i] of [['1',home,0],['2',away,2]]){ const c=(rp.selections.find(s=>s.name===nm)||{}).price; if(!(c>=o.dosMin&&c<=o.dosMax)) continue;
          const pg=f.p[i], pd=D[i?1:0], v=100*((pg+pd)*c-1); if(v<o.dosEv) continue;
          dg.push({fecha,hora,slug:e.liga,liga:ev.leagueName||e.liga,partido:home+' vs '+away,equipo:eq,seleccion:'Gana '+eq,cuota:c,prob:+(100*(pg+pd)).toFixed(1),pg:+(100*pg).toFixed(1),pd:+(100*pd).toFixed(1),equilibrio:+(100/c).toFixed(1),ev:+v.toFixed(1),url:e.url}); } } } }catch(err){ log.push('2 GOLES '+e.name+': '+err); }
    dos.push(...dg);
    const J=await stats(home,away,ymd); if(!J){ resumen.sinDatos++; log.push(home+' vs '+away+' ('+e.liga+'): Libra Stats sin datos'); continue; }
    resumen.conDatos++;
    const ligaN=(J.liga&&J.liga.Snm)||e.liga; for(const x of dg) if(J.liga&&J.liga.Snm) x.liga=J.liga.Snm; const ligaEvid=LIGAS_EVID_N.test(String((J.liga&&J.liga.Snm)||'').trim());
    const RH=parse(J.local.partidos), RA=parse(J.visita.partidos); const G=(J.modelo||{}).goles||{}; const xl=(G.esperados||{}).local, xv=(G.esperados||{}).visita;
    // líneas de Betano
    const L=[]; const by=n=>ms.find(m=>m.name===n);
    const ou=(m,fam,mercado,tpl,fnH,fnA,mod,total)=>{ if(!m) return; for(const s of m.selections||[]){ const d=/^M[aá]s/i.test(s.name)?'Más':(/^Menos/i.test(s.name)?'Menos':null); if(!d||!s.price) continue; const ln=+s.handicap;
      const ok=x=>d==='Más'?x>ln:x<ln; const pm=mod?mod(ln):null; const dx=d==='Más'?'Menos':'Más', op=(m.selections||[]).find(z=>+z.handicap===ln&&z.price&&(dx==='Más'?/^M[aá]s/i:/^Menos/i).test(z.name));
      L.push({fam,mercado,dir:d,ln,cx:op?op.price:null,selx:tpl.replace('{d}',dx).replace('{L}',ln),total:!!total,sel:tpl.replace('{d}',d).replace('{L}',ln),c:s.price,fH:r=>ok(fnH(r)),fA:r=>ok(fnA(r)),mod:pm==null?null:(d==='Más'?pm:1-pm)}); } };
    const tot=lam=>ln=>lam==null?null:1-pois(lam,Math.floor(ln));
    ou(by('Goles totales Más/Menos'),'goles','Goles','{d} de {L} goles',r=>r.g[0]+r.g[1],r=>r.g[0]+r.g[1],(xl!=null&&xv!=null)?tot(xl+xv):null,true);
    ou(by(home+' - Goles totales Más/Menos'),'golesL','Goles',home+' {d} de {L} goles',r=>r.g[0],r=>r.g[1],tot(xl));
    ou(by(away+' - Goles totales Más/Menos'),'golesV','Goles',away+' {d} de {L} goles',r=>r.g[1],r=>r.g[0],tot(xv));
    ou(by('Más/Menos Córners'),'cor','Corners','{d} de {L} córners',r=>r.cor[0]+r.cor[1],r=>r.cor[0]+r.cor[1],null,true);
    ou(by(home+' Más/Menos Córners'),'corL','Corners',home+' {d} de {L} córners',r=>r.cor[0],r=>r.cor[1],null);
    ou(by(away+' Más/Menos Córners'),'corV','Corners',away+' {d} de {L} córners',r=>r.cor[1],r=>r.cor[0],null);
    ou(by('Tarjetas Totales Más/Menos'),'tar','Tarjetas','{d} de {L} tarjetas',r=>r.car[0]+r.car[1],r=>r.car[0]+r.car[1],null);
    // remates (nuevo en v2): Betano los nombra "Remates"/"Tiros"; se excluyen "a puerta"/"al arco"
    const remM=ms.filter(m=>/(remates|tiros)/i.test(m.name)&&/M[aá]s\/Menos/i.test(m.name)&&!/(puerta|arco|target)/i.test(m.name));
    for(const m of remM){ const n=m.name;
      if(n.indexOf(home)===0) ou(m,'remL','Remates',home+' {d} de {L} remates',r=>r.rem[0],r=>r.rem[1],null);
      else if(n.indexOf(away)===0) ou(m,'remV','Remates',away+' {d} de {L} remates',r=>r.rem[1],r=>r.rem[0],null);
      else ou(m,'rem','Remates','{d} de {L} remates',r=>r.rem[0]+r.rem[1],r=>r.rem[0]+r.rem[1],null,true); }
    const bt=by('Ambos equipos anotan'); (bt?bt.selections:[]).forEach(s=>{ const si=/^S/i.test(s.name); const f=r=>(r.g[0]>0&&r.g[1]>0)===si;
      L.push({fam:'btts',mercado:'Ambos anotan',dir:si?'Sí':'No',sel:'Ambos anotan: '+(si?'Sí':'No'),c:s.price,fH:f,fA:f,mod:G.ambosAnotan!=null?(si?G.ambosAnotan:1-G.ambosAnotan):null}); });
    const dc=by('Doble oportunidad'); (dc?dc.selections:[]).forEach(s=>{ const n=s.name; let fH,fA,mod,d;
      if(n===home+' o Empate'){ fH=r=>r.g[0]>=r.g[1]; fA=r=>r.g[0]<=r.g[1]; mod=G.pDC1X; d='1X'; }
      else if(n===away+' o Empate'){ fH=r=>r.g[0]<=r.g[1]; fA=r=>r.g[0]>=r.g[1]; mod=G.pDCX2; d='X2'; }
      else if(n===home+' o '+away){ fH=r=>r.g[0]!==r.g[1]; fA=fH; mod=G.pDC12; d='12'; } else return;
      L.push({fam:'dc',mercado:'Doble oportunidad',dir:d,sel:n,c:s.price,fH,fA,mod:mod==null?null:mod}); });
    const pas=[], cons=[], pj=precioJusto(ms);
    // remates de los últimos 10 (partidos con dato): total del partido, y a favor de un equipo con los que recibe el rival
    const mr=(rows,f)=>{const x=rows.filter(r=>r.rem[0]+r.rem[1]>0); return x.length>=6?x.reduce((s,r)=>s+f(r.rem),0)/x.length:null;}, me=(a,b)=>a==null||b==null?null:(a+b)/2;
    const RM={goles:me(mr(RH,z=>z[0]+z[1]),mr(RA,z=>z[0]+z[1])), golesL:me(mr(RH,z=>z[0]),mr(RA,z=>z[1])), golesV:me(mr(RA,z=>z[0]),mr(RH,z=>z[1]))}; RM.btts=RM.goles; if(RM.goles!=null) remT.push(RM.goles);
    // A25: goles que sugieren los remates al arco de los últimos 10 frente a los que sugieren los goles recientes (solo informa)
    const lam=(k,m0)=>{ const f=(rows,i)=>{const x=k==='arco'?rows.filter(r=>r.arco[0]+r.arco[1]>0):rows; return x.length>=6?x.reduce((s,r)=>s+r[k][i],0)/x.length:null;}, a=f(RH,0),b=f(RH,1),c=f(RA,1),d=f(RA,0);
      return [a,b,c,d].some(x=>x==null)?null:pjMat(1.5*(a+m0)*(d+m0)/(4*m0*m0),1.2*(c+m0)*(b+m0)/(4*m0*m0)); };
    const Ma=lam('arco',4.4), Mg=lam('g',1.35);
    for(const l of L){
      if(!(l.c>=o.min&&l.c<=o.max)) continue; resumen.lineas++;
      const est=ESTRICTO.includes(l.mercado), U=est?o.uEstricto:o.u;
      const rate=(rows,f)=>{const n=rows.length, h=rows.filter(f).length; return {h,n,p:n?100*h/n:0};};
      const Lc=rate(RH.filter(r=>r.v==='L'),l.fH), Vc=rate(RA.filter(r=>r.v==='V'),l.fA), L6=rate(RH.slice(0,6),l.fH), V6=rate(RA.slice(0,6),l.fA), L10=rate(RH,l.fH), V10=rate(RA,l.fA);
      const media=(Lc.p+Vc.p+L10.p+V10.p)/4; const mod=l.mod==null?null:100*l.mod;
      const P=Math.min(85, mod==null? media-3 : 0.6*media+0.4*mod); const eq=100/l.c;
      const min6=est?5:4, m10=Math.min(L10.p,V10.p);
      const concOk=!l.total || Math.abs(L10.p-V10.p)<20 || m10>=80;
      // compuertas
      if(Lc.n<4||Vc.n<4) continue;
      if(L6.h<min6||V6.h<min6) continue;
      if(L10.p<U-5||V10.p<U-5) continue;
      if(!concOk) continue;
      // factores
      const F=[L10.p>=80, V10.p>=80, Lc.p>=U, Vc.p>=U, L6.h>=min6, V6.h>=min6, P>=eq]; if(l.total) F.push(concOk); if(mod!=null) F.push(mod>=eq);
      const fac=F.filter(Boolean).length, facN=F.length, facP=100*fac/facN;
      // nivel
      const masEvid=(l.fam==='dc'&&l.dir==='12')||(l.mercado==='Remates'&&l.dir==='Más')||ligaEvid;
      const evidOk=m10>=80&&Lc.p>=U&&Vc.p>=U;
      let nivel=null, motivo='';
      const gol28=(l.fam==='goles'||l.fam==='btts')&&l.c<1.30&&m10>=80&&fac===facN, tar28=l.fam==='tar'&&l.dir==='Más'&&l.c<=1.55&&m10>=80&&fac===facN; // A28
      if(gol28||tar28){ nivel='TENDENCIA'; motivo=gol28?'A28 goles cuota baja':'A28 tarjetas Más'; }
      else if(l.c<1.30){ if(m10>=80&&facP>=80){ nivel='PRUEBA'; motivo='1.22-1.29'; } }
      else if(l.c>1.55){ if(P>=eq){ nivel='PRUEBA'; motivo='valor alto 1.56-2.00'; } }
      else nivel='TENDENCIA';
      if(!nivel) continue;
      // A22: lado contrario, con la cuota real de la otra selección
      if(l.cx&&l.cx<=6&&l.c<=1.55&&(/^cor/.test(l.fam)||(l.fam==='golesL'&&l.dir==='Más'&&l.ln===0.5))){
        const q=100*(1/l.cx)/(1/l.cx+1/l.c);
        cons.push({nivel:'PRUEBA',motivo:'CONTRARIO '+(l.fam==='golesL'?'gol del local':'córners')+' · contra '+l.sel+' @'+l.c,tipo:l.fam==='golesL'?'gol':'cor',fuerza:media-eq,fecha,hora,liga:ligaN,partido:home+' vs '+away,mercado:l.mercado,fam:l.fam,dir:l.dir==='Más'?'Menos':'Más',seleccion:l.selx,cuota:l.cx,
          prob:+q.toFixed(1),equilibrio:+(100/l.cx).toFixed(1),Lc:Lc.h+'/'+Lc.n,Vc:Vc.h+'/'+Vc.n,L6:L6.h+'/6',V6:V6.h+'/6',L10:L10.h+'/'+L10.n,V10:V10.h+'/'+V10.n,factores:fac+'/'+facN,modelo:'s/m',puntaje:0,seccion:'Valor',url:e.url});
      }
      if(nivel==='PRUEBA'&&l.c<1.30&&/^(cor|goles[LV])/.test(l.fam)) continue; // A17 (25/12)
      if(nivel==='TENDENCIA'&&est&&!tar28){ nivel='PRUEBA'; motivo='mercado en prueba ('+l.mercado+')'; }
      if(nivel==='TENDENCIA'&&masEvid&&!evidOk){ nivel='PRUEBA'; motivo='más evidencia'+(ligaEvid?' (liga)':''); }
      if(nivel==='TENDENCIA'&&fac<facN){ nivel='INCOMPLETA'; motivo='factores incompletos'; } // A27
      const punt=(L10.p-U)+(V10.p-U)+0.5*((Lc.p-U)+(Vc.p-U))+(P-eq)+((/^goles[LV]$/.test(l.fam)&&l.dir==='Menos')?5:0)+((l.c>=1.30&&l.c<1.50)?5:0)-(masEvid?10:0);
      pas.push({nivel,motivo,fecha,hora,liga:ligaN,partido:home+' vs '+away,mercado:l.mercado,fam:l.fam,dir:l.dir,seleccion:l.sel,cuota:l.c,
        prob:+P.toFixed(1),equilibrio:+eq.toFixed(1),Lc:Lc.h+'/'+Lc.n,Vc:Vc.h+'/'+Vc.n,L6:L6.h+'/6',V6:V6.h+'/6',L10:L10.h+'/'+L10.n,V10:V10.h+'/'+V10.n,
        factores:fac+'/'+facN,modelo:mod==null?'s/m':mod.toFixed(0),puntaje:+punt.toFixed(1),seccion:l.c>=1.40?'Valor':'Normal',url:e.url});
      const pf=pj?pj(l):null;
      { const u=pas[pas.length-1], j=pf>0?pf:l.cx?(1/l.c)/(1/l.c+1/l.cx):.955/l.c; u.pc=+(100*pCorregida(j,L10.h+V10.h,L10.n+V10.n,mediaLiga(EQ,e.liga,l))).toFixed(1);
        const da=Ma&&Mg?pLinea(Ma,l)-pLinea(Mg,l):null; if(da!=null&&!isNaN(da)) u.arco=Math.round(100*da); }
      if(pf>0){ const u=pas[pas.length-1]; u.justo=+(100*pf).toFixed(1); u.ev=+(100*(pf*l.c-1)).toFixed(1);
        const rm=RM[l.fam]; if(rm!=null) u.rem='remates '+rm.toFixed(1)+' '+((l.dir==='Más'||l.dir==='Sí')===(rm>(/[LV]$/.test(l.fam)?13.2:26.5))?'a favor':'en contra'); }
    }
    pas.sort((a,b)=>b.puntaje-a.puntaje);
    for(const nv of ['TENDENCIA','PRUEBA']){ const fams=new Set(); let c=0;
      for(const p of (nv==='PRUEBA'?pas.slice().sort((a,b)=>b.pc*b.cuota-a.pc*a.cuota||b.puntaje-a.puntaje):pas)){ if(p.nivel!==nv) continue; const fb=p.fam.replace(/[LV]$/,''); if(c<2&&!fams.has(fb)){ cand.push(p); fams.add(fb); c++; } } }
    // A27: lo que se publicaba con algún factor sin cumplir pasa a Pruebas. Se elige aparte (máx. 2 por partido) para no quitar sitio a lo que ya se medía
    { const fams=new Set(cand.filter(p=>p.nivel==='TENDENCIA'&&pas.includes(p)).map(p=>p.fam.replace(/[LV]$/,''))); let c=0;
      for(const p of pas){ if(p.nivel!=='INCOMPLETA') continue; p.nivel='PRUEBA'; const fb=p.fam.replace(/[LV]$/,''); if(c<2&&!fams.has(fb)){ cand.push(p); fams.add(fb); c++; } } }
    // A21: una más por partido que cumpla la versión ajustada (si no salió ya)
    const fr=p=>{const [a,b]=p.factores.split('/').map(Number); return a/b;};
    const aj=pas.filter(p=>!cand.includes(p)&&((p.fam==='golesL'&&p.dir==='Menos'&&p.cuota>=1.30)||(/^goles[LV]$/.test(p.fam)&&p.dir==='Más'&&p.cuota>=1.30&&fr(p)<0.8)||(p.fam==='dc'&&p.dir==='1X')));
    if(aj.length) extra.push(aj[0]);
    // A23: la línea que menos pierde contra el precio justo
    const ba=pas.filter(p=>p.ev!=null).sort((a,b)=>b.ev-a.ev||b.puntaje-a.puntaje)[0]; if(ba&&ba.ev>=o.baratoMin) bara.push(ba);
    // A22: un contrario por partido y tipo, el de la racha que más se aparta de la cuota
    for(const tp of ['cor','gol']){ const x=cons.filter(c=>c.tipo===tp).sort((a,b)=>b.fuerza-a.fuerza)[0]; if(x) contra.push(x); }
  }catch(err){ log.push(e.name+': ERR '+err); } } }
  await Promise.all(Array.from({length:o.conc},wp));
  // topes por corrida (en lista aparte: no quitan sitio a lo que ya salía)
  const orden=(a,b)=>b.puntaje-a.puntaje||(b.fuerza||0)-(a.fuerza||0)||(a.partido<b.partido?-1:1);
  for(const p of extra.sort(orden).slice(0,12)){ p.motivo='versión ajustada'+(p.motivo?' · '+p.motivo:''); p.nivel='PRUEBA'; cand.push(p); }
  for(const [tp,mx] of [['cor',8],['gol',4]]) cand.push(...contra.filter(c=>c.tipo===tp).sort(orden).slice(0,mx));
  // A9/A10: goles de equipo, siempre a Pruebas (solo cambia la etiqueta, después de elegir)
  for(const c of cand){ if(/^goles[LV]$/.test(c.fam)&&!c.tipo){ c.motivo='goles de equipo '+c.dir+(c.motivo?' · '+c.motivo:''); c.nivel='PRUEBA'; } }
  // A23: marca las que ya salían y añade las que faltan (primero las más baratas)
  let nB=0; for(const p of bara.sort((a,b)=>b.ev-a.ev||b.puntaje-a.puntaje)){ if(cand.includes(p)){ p.barato=true; continue; }
    if(nB++<o.baratoMax){ p.barato=true; p.nivel='PRUEBA'; p.motivo='MÁS BARATO del partido'; cand.push(p); } }
  for(const c of cand) if(c.nivel==='PRUEBA'&&!c.tipo&&c.pc!=null){ c.pRacha=c.prob; c.prob=c.pc; } // A25
  cand.sort((a,b)=>((a.nivel==='PRUEBA')-(b.nivel==='PRUEBA'))||(b.puntaje-a.puntaje));
  window.__tendJ=cand; window.__tendDos=dos; window.__tendLog=log; window.__tendRem={n:remT.length, media:remT.length?+(remT.reduce((s,x)=>s+x,0)/remT.length).toFixed(1):null};
  const nT=cand.filter(c=>c.nivel==='TENDENCIA').length, nP=cand.length-nT;
  const head='TENDENCIAS v2 (p39) | '+o.desde+' +'+o.dias+'d | ligas '+resumen.ligas+' | partidos '+resumen.partidos+' | con datos '+resumen.conDatos+' | sin datos '+resumen.sinDatos+' | líneas 1.22-2.00 '+resumen.lineas+' | publicar '+nT+' | prueba '+nP;
  return [head].concat(cand.map(c=>[c.nivel==='PRUEBA'?'TENDENCIA PRUEBA ('+c.motivo+')':'TENDENCIA'+(c.motivo?' ('+c.motivo+')':''),c.fecha+' '+c.hora,c.liga,c.partido,c.seleccion,'@'+c.cuota,'P '+c.prob+' (eq '+c.equilibrio+')','Lc '+c.Lc,'Vc '+c.Vc,'L6 '+c.L6,'V6 '+c.V6,'L10 '+c.L10,'V10 '+c.V10,'factores '+c.factores,'modelo '+c.modelo,'puntaje '+c.puntaje,c.seccion].concat(c.pRacha==null?[]:['P racha '+c.pRacha],c.arco==null?[]:['arco '+(c.arco>0?'+':'')+c.arco],c.justo==null?[]:['justo '+c.justo+' EV '+(c.ev>0?'+':'')+c.ev+'%'],c.barato?['MÁS BARATO'].concat(c.rem||[]):[]).join(' | ')))
    .concat(['CON 2 GOLES DE VENTAJA (A24) | partidos con la oferta '+con2+' | candidatos '+dos.length+' | falta el filtro de equipo en frío: frio.py'])
    .concat(dos.sort((a,b)=>b.ev-a.ev).map(d=>['DOS GOLES',d.fecha+' '+d.hora,d.slug,d.liga,d.partido,d.seleccion,'@'+d.cuota,'P '+d.prob+' (eq '+d.equilibrio+')','gana '+d.pg,'2 arriba sin ganar '+d.pd,'EV '+(d.ev>0?'+':'')+d.ev+'%'].join(' | ')))
    .concat(log.length?['AVISOS ('+log.length+'): '+log.slice(0,15).join(' ; ')]:[]).join('\n');
};
})();
