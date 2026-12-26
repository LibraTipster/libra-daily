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
   Uso (pestaña de betano.pe, javascript_tool):
     eval(localStorage.getItem('tendcode'));
     window.__tend=null; window.__tendencias({desde:'AAAA-MM-DD', dias:2}).then(x=>{window.__tend=x}); 'started'
   Se lee window.__tend (texto) a los 2–4 minutos; window.__tendJ trae la lista; window.__tendLog los avisos.
   No escribe nada: cada fila sigue el ciclo normal (bajas, Crítico) antes de escribirse. */
(function(){
const BAD=/sub-?\d|u\d\d|juvenil|youth|reserv|femen|women|-f\/|d1-f|srl|simulated|amateur|munster|southern|national-league-south|delhi|regional|isthmian|northern-premier|premier-league-cup|revelacao|primavera|esports|efootball/i;
const api=async u=>(await fetch('/api'+u+(u.includes('?')?'&':'?')+'req=la,s,stnf,c,mb,mbl')).json();
const RE=/^(\d\d\/\d\d) ([LV]) vs (.+?) (\d+)-(\d+) \| rem (\d+)-(\d+) \| arco (\d+)-(\d+) \| cor (\d+)-(\d+) \| falt (\d+)-(\d+) \| ama (\d+)-(\d+) \| roj (\d+)-(\d+) \| fdj (\d+)-(\d+)$/;
const parse=a=>(a||[]).map(s=>{const m=RE.exec(s); if(!m) return null; const n=m.slice(4).map(Number);
  return {v:m[2], g:[n[0],n[1]], rem:[n[2],n[3]], cor:[n[6],n[7]], car:[n[10]+2*n[12], n[11]+2*n[13]]};}).filter(Boolean);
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
const ESTRICTO=['Corners','Tarjetas','Doble oportunidad','Remates'];
const LIGAS_EVID_N=/^(UEFA Champions League|Serie A|Eredivisie|La ?Liga ?2|LaLiga Hypermotion|Segunda Divisi[oó]n)$/i; // nombre exacto de Libra Stats (no Brasileirão Serie A ni la Champions femenina)
window.__tendencias = async function(o){
  o=Object.assign({dias:2, min:1.22, max:2.00, u:70, uEstricto:80, maxPartidos:200, conc:4}, o||{});
  const [Y,M,D]=o.desde.split('-').map(Number); const t0=Date.UTC(Y,M-1,D,5,0,0), t1=t0+o.dias*86400000;
  const log=[], cand=[], extra=[], contra=[], resumen={ligas:0, partidos:0, conDatos:0, sinDatos:0, lineas:0};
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
    const ev=(await api(e.url)).data.event, ms=ev.markets||[]; const [home,away]=(ev.participants||[]).map(p=>p.name);
    if(!home||!away) continue;
    const fl=new Date(ev.startTime-5*3600000).toISOString(); const fecha=fl.slice(0,10), hora=fl.slice(11,16), ymd=fecha.replace(/-/g,'');
    const J=await stats(home,away,ymd); if(!J){ resumen.sinDatos++; log.push(home+' vs '+away+' ('+e.liga+'): Libra Stats sin datos'); continue; }
    resumen.conDatos++;
    const ligaN=(J.liga&&J.liga.Snm)||e.liga; const ligaEvid=LIGAS_EVID_N.test(String((J.liga&&J.liga.Snm)||'').trim());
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
    const pas=[], cons=[];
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
      if(l.c<1.30){ if(m10>=80&&facP>=80){ nivel='PRUEBA'; motivo='1.22-1.29'; } }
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
      if(nivel==='TENDENCIA'&&est){ nivel='PRUEBA'; motivo='mercado en prueba ('+l.mercado+')'; }
      if(nivel==='TENDENCIA'&&masEvid&&!evidOk){ nivel='PRUEBA'; motivo='más evidencia'+(ligaEvid?' (liga)':''); }
      const punt=(L10.p-U)+(V10.p-U)+0.5*((Lc.p-U)+(Vc.p-U))+(P-eq)+((/^goles[LV]$/.test(l.fam)&&l.dir==='Menos')?5:0)+((l.c>=1.30&&l.c<1.50)?5:0)-(masEvid?10:0);
      pas.push({nivel,motivo,fecha,hora,liga:ligaN,partido:home+' vs '+away,mercado:l.mercado,fam:l.fam,dir:l.dir,seleccion:l.sel,cuota:l.c,
        prob:+P.toFixed(1),equilibrio:+eq.toFixed(1),Lc:Lc.h+'/'+Lc.n,Vc:Vc.h+'/'+Vc.n,L6:L6.h+'/6',V6:V6.h+'/6',L10:L10.h+'/'+L10.n,V10:V10.h+'/'+V10.n,
        factores:fac+'/'+facN,modelo:mod==null?'s/m':mod.toFixed(0),puntaje:+punt.toFixed(1),seccion:l.c>=1.40?'Valor':'Normal',url:e.url});
    }
    pas.sort((a,b)=>b.puntaje-a.puntaje);
    for(const nv of ['TENDENCIA','PRUEBA']){ const fams=new Set(); let c=0;
      for(const p of pas){ if(p.nivel!==nv) continue; const fb=p.fam.replace(/[LV]$/,''); if(c<2&&!fams.has(fb)){ cand.push(p); fams.add(fb); c++; } } }
    // A21: una más por partido que cumpla la versión ajustada (si no salió ya)
    const fr=p=>{const [a,b]=p.factores.split('/').map(Number); return a/b;};
    const aj=pas.filter(p=>!cand.includes(p)&&((p.fam==='golesL'&&p.dir==='Menos'&&p.cuota>=1.30)||(/^goles[LV]$/.test(p.fam)&&p.dir==='Más'&&p.cuota>=1.30&&fr(p)<0.8)||(p.fam==='dc'&&p.dir==='1X')));
    if(aj.length) extra.push(aj[0]);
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
  cand.sort((a,b)=>((a.nivel==='PRUEBA')-(b.nivel==='PRUEBA'))||(b.puntaje-a.puntaje));
  window.__tendJ=cand; window.__tendLog=log;
  const nT=cand.filter(c=>c.nivel==='TENDENCIA').length, nP=cand.length-nT;
  const head='TENDENCIAS v2 (p39) | '+o.desde+' +'+o.dias+'d | ligas '+resumen.ligas+' | partidos '+resumen.partidos+' | con datos '+resumen.conDatos+' | sin datos '+resumen.sinDatos+' | líneas 1.22-2.00 '+resumen.lineas+' | publicar '+nT+' | prueba '+nP;
  return [head].concat(cand.map(c=>[c.nivel==='PRUEBA'?'TENDENCIA PRUEBA ('+c.motivo+')':'TENDENCIA',c.fecha+' '+c.hora,c.liga,c.partido,c.seleccion,'@'+c.cuota,'P '+c.prob+' (eq '+c.equilibrio+')','Lc '+c.Lc,'Vc '+c.Vc,'L6 '+c.L6,'V6 '+c.V6,'L10 '+c.L10,'V10 '+c.V10,'factores '+c.factores,'modelo '+c.modelo,'puntaje '+c.puntaje,c.seccion].join(' | ')))
    .concat(log.length?['AVISOS ('+log.length+'): '+log.slice(0,15).join(' ; ')]:[]).join('\n');
};
})();
