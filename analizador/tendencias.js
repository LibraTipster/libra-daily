/* Libra · Motor de tendencias v1 (06/12/2026, punto 39 de Notion 01; decisión de Alejandro: "Sí, aplícalo")
   Idea (estilo Scout Picks): en cada partido de adultos que Betano lista para D+1 y D+2, revisa TODAS las líneas que Betano
   ofrece entre 1.22 y 1.55 contra los últimos partidos de cada equipo y dice "se cumplió X de Y". Propone el mercado con más
   tendencia a favor (máximo 2 por partido, de familias distintas). Pinnacle no decide nada.
   Datos: Betano JSON (mismo origen) + Libra Stats /ls/matchup (últimos 10 de liga de cada equipo, con local/visita,
   goles, córners, tarjetas al estilo Betano: amarilla 1, roja 2) + su modelo de goles (Poisson) como referencia.
   Mercados: goles totales, ambos anotan, goles de cada equipo, doble oportunidad, córners totales y de cada equipo,
   tarjetas totales.
   Tasas por línea:
     Lc = local en sus partidos EN CASA (de los últimos 10), Vc = visitante en sus partidos FUERA,
     L6/V6 = últimos 6 de cada uno sin importar condición, L10/V10 = los 10 (temporada reciente).
   P Libra = 0,6·media(Lc,Vc,L10,V10) + 0,4·modelo (si hay modelo; si no, media − 3). Tope 85.
   PASA ("TENDENCIA") si:
     nLc ≥ 4 y nVc ≥ 4; Lc ≥ U y Vc ≥ U; L6 ≥ 4/6 y V6 ≥ 4/6; L10 ≥ U−5 y V10 ≥ U−5; P Libra ≥ 100/cuota + 3.
     U = 70; en córners, tarjetas y doble oportunidad U = 80, L6/V6 ≥ 5/6 y salen como SOMBRA hasta el 16/12.
     Cuota 1.22–1.34: además las cuatro tasas ≥ 85 (si no, no pasa). Prioridad 1.35–1.55.
   Puntaje = suma de (tasa − U) de Lc, Vc, L10, V10 + (P Libra − 100/cuota). Directos (H2H): Libra Stats no los trae;
   el analista los revisa en la FICHA del partido (no bloquean aquí).
   Uso (pestaña de betano.pe, javascript_tool):
     eval(localStorage.getItem('tendcode'));
     window.__tend=null; window.__tendencias({desde:'AAAA-MM-DD', dias:2}).then(x=>{window.__tend=x}); 'started'
   Se lee window.__tend (texto) a los 2–4 minutos; window.__tendJ trae la lista; window.__tendLog los avisos.
   No escribe nada: cada TENDENCIA sigue el ciclo normal (bajas, Crítico) antes de ser fila. */
(function(){
const BAD=/sub-?\d|u\d\d|juvenil|youth|reserv|femen|women|-f\/|d1-f|srl|simulated|amateur|munster|southern|national-league-south|delhi|regional|isthmian|northern-premier|premier-league-cup|revelacao|primavera|esports|efootball/i;
const api=async u=>(await fetch('/api'+u+(u.includes('?')?'&':'?')+'req=la,s,stnf,c,mb,mbl')).json();
const RE=/^(\d\d\/\d\d) ([LV]) vs (.+?) (\d+)-(\d+) \| rem (\d+)-(\d+) \| arco (\d+)-(\d+) \| cor (\d+)-(\d+) \| falt (\d+)-(\d+) \| ama (\d+)-(\d+) \| roj (\d+)-(\d+) \| fdj (\d+)-(\d+)$/;
const parse=a=>(a||[]).map(s=>{const m=RE.exec(s); if(!m) return null; const n=m.slice(4).map(Number);
  return {v:m[2], g:[n[0],n[1]], cor:[n[6],n[7]], car:[n[10]+2*n[12], n[11]+2*n[13]]};}).filter(Boolean);
const LS='https://libra-stats.alejandrobq30.workers.dev/ls/matchup';
const simp=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\b(FC|CF|SC|AC|AFC|CD|UD|SD|RC|SV|FK|NK|SK|BK|IF|IK|AS|SS|US|Club|Calcio|Futbol|Football)\b\.?/gi,'').replace(/\s+/g,' ').trim();
async function stats(home,away,ymd){
  for (const [h,a] of [[home,away],[simp(home),simp(away)]]){
    try{ const j=await (await fetch(LS+'?home='+encodeURIComponent(h)+'&away='+encodeURIComponent(a)+'&date='+ymd+'&n=10&nocache='+Date.now())).json();
      if (j.found) return j; }catch(e){}
  }
  return null;
}
// Poisson
const pois=(l,k)=>{let p=Math.exp(-l),c=p;for(let i=1;i<=k;i++){p*=l/i;c+=p;}return c;}; // P(X<=k)
const POCO=['Corners','Tarjetas','Doble oportunidad'];
window.__tendencias = async function(o){
  o=Object.assign({dias:2, min:1.22, max:1.55, u:70, uEstricto:80, sombraHasta:'2026-12-16', maxPartidos:200, conc:4}, o||{});
  const [Y,M,D]=o.desde.split('-').map(Number); const t0=Date.UTC(Y,M-1,D,5,0,0), t1=t0+o.dias*86400000;
  const log=[], cand=[], resumen={ligas:0, partidos:0, conDatos:0, sinDatos:0, lineas:0};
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
    const RH=parse(J.local.partidos), RA=parse(J.visita.partidos); const G=(J.modelo||{}).goles||{}; const xl=(G.esperados||{}).local, xv=(G.esperados||{}).visita;
    // líneas de Betano
    const L=[]; const by=n=>ms.find(m=>m.name===n);
    const ou=(m,fam,mercado,tpl,fnH,fnA,mod)=>{ if(!m) return; for(const s of m.selections||[]){ const d=/^M[aá]s/i.test(s.name)?'Más':(/^Menos/i.test(s.name)?'Menos':null); if(!d||!s.price) continue; const ln=+s.handicap;
      const ok=x=>d==='Más'?x>ln:x<ln; const pm=mod?mod(ln):null; L.push({fam,mercado,sel:tpl.replace('{d}',d).replace('{L}',ln),c:s.price,fH:r=>ok(fnH(r)),fA:r=>ok(fnA(r)),mod:pm==null?null:(d==='Más'?pm:1-pm)}); } };
    const tot=lam=>ln=>lam==null?null:1-pois(lam,Math.floor(ln));
    ou(by('Goles totales Más/Menos'),'goles','Goles','{d} de {L} goles',r=>r.g[0]+r.g[1],r=>r.g[0]+r.g[1],(xl!=null&&xv!=null)?tot(xl+xv):null);
    ou(by(home+' - Goles totales Más/Menos'),'golesL','Goles',home+' {d} de {L} goles',r=>r.g[0],r=>r.g[1],tot(xl));
    ou(by(away+' - Goles totales Más/Menos'),'golesV','Goles',away+' {d} de {L} goles',r=>r.g[1],r=>r.g[0],tot(xv));
    ou(by('Más/Menos Córners'),'cor','Corners','{d} de {L} córners',r=>r.cor[0]+r.cor[1],r=>r.cor[0]+r.cor[1],null);
    ou(by(home+' Más/Menos Córners'),'corL','Corners',home+' {d} de {L} córners',r=>r.cor[0],r=>r.cor[1],null);
    ou(by(away+' Más/Menos Córners'),'corV','Corners',away+' {d} de {L} córners',r=>r.cor[1],r=>r.cor[0],null);
    ou(by('Tarjetas Totales Más/Menos'),'tar','Tarjetas','{d} de {L} tarjetas',r=>r.car[0]+r.car[1],r=>r.car[0]+r.car[1],null);
    const bt=by('Ambos equipos anotan'); (bt?bt.selections:[]).forEach(s=>{ const si=/^S/i.test(s.name); const f=r=>(r.g[0]>0&&r.g[1]>0)===si;
      L.push({fam:'btts',mercado:'Ambos anotan',sel:'Ambos anotan: '+(si?'Sí':'No'),c:s.price,fH:f,fA:f,mod:G.ambosAnotan!=null?(si?G.ambosAnotan:1-G.ambosAnotan):null}); });
    const dc=by('Doble oportunidad'); (dc?dc.selections:[]).forEach(s=>{ const n=s.name; let fH,fA,mod;
      if(n===home+' o Empate'){ fH=r=>r.g[0]>=r.g[1]; fA=r=>r.g[0]<=r.g[1]; mod=G.pDC1X; }
      else if(n===away+' o Empate'){ fH=r=>r.g[0]<=r.g[1]; fA=r=>r.g[0]>=r.g[1]; mod=G.pDCX2; }
      else if(n===home+' o '+away){ fH=r=>r.g[0]!==r.g[1]; fA=fH; mod=G.pDC12; } else return;
      L.push({fam:'dc',mercado:'Doble oportunidad',sel:n,c:s.price,fH,fA,mod:mod==null?null:mod}); });
    const pas=[];
    for(const l of L){
      if(!(l.c>=o.min&&l.c<=o.max)) continue; resumen.lineas++;
      const est=POCO.includes(l.mercado), U=est?o.uEstricto:o.u;
      const rate=(rows,f)=>{const n=rows.length, h=rows.filter(f).length; return {h,n,p:n?100*h/n:0};};
      const Lc=rate(RH.filter(r=>r.v==='L'),l.fH), Vc=rate(RA.filter(r=>r.v==='V'),l.fA), L6=rate(RH.slice(0,6),l.fH), V6=rate(RA.slice(0,6),l.fA), L10=rate(RH,l.fH), V10=rate(RA,l.fA);
      const media=(Lc.p+Vc.p+L10.p+V10.p)/4; const mod=l.mod==null?null:100*l.mod;
      const P=Math.min(85, mod==null? media-3 : 0.6*media+0.4*mod); const eq=100/l.c;
      const min6=est?5:4;
      const motivos=[];
      if(Lc.n<4||Vc.n<4) motivos.push('muestra chica');
      if(Lc.p<U||Vc.p<U) motivos.push('condición');
      if(L6.h<min6||V6.h<min6) motivos.push('últimos 6');
      if(L10.p<U-5||V10.p<U-5) motivos.push('últimos 10');
      if(P<eq+3) motivos.push('precio');
      if(l.c<1.35&&[Lc.p,Vc.p,L10.p,V10.p].some(x=>x<85)) motivos.push('cuota baja sin 85');
      if(motivos.length) continue;
      const punt=(Lc.p-U)+(Vc.p-U)+(L10.p-U)+(V10.p-U)+(P-eq);
      pas.push({fecha,hora,liga:J.liga&&J.liga.Snm||e.liga,partido:home+' vs '+away,mercado:l.mercado,fam:l.fam,seleccion:l.sel,cuota:l.c,
        prob:+P.toFixed(1),equilibrio:+eq.toFixed(1),Lc:Lc.h+'/'+Lc.n,Vc:Vc.h+'/'+Vc.n,L6:L6.h+'/6',V6:V6.h+'/6',L10:L10.h+'/'+L10.n,V10:V10.h+'/'+V10.n,
        modelo:mod==null?'s/m':mod.toFixed(0),puntaje:+punt.toFixed(1),seccion:l.c>=1.40?'Valor':'Normal',sombra:est&&fecha<=o.sombraHasta,url:e.url});
    }
    pas.sort((a,b)=>b.puntaje-a.puntaje);
    const fams=new Set(), top=[]; for(const p of pas){ const fb=p.fam.replace(/[LV]$/,''); if(top.length<2&&!fams.has(fb)){ top.push(p); fams.add(fb);} }
    cand.push(...top);
  }catch(err){ log.push(e.name+': ERR '+err); } } }
  await Promise.all(Array.from({length:o.conc},wp));
  cand.sort((a,b)=>(a.sombra-b.sombra)||(b.puntaje-a.puntaje));
  window.__tendJ=cand; window.__tendLog=log;
  const head='TENDENCIAS v1 (p39) | '+o.desde+' +'+o.dias+'d | ligas '+resumen.ligas+' | partidos '+resumen.partidos+' | con datos '+resumen.conDatos+' | sin datos '+resumen.sinDatos+' | líneas 1.22-1.55 '+resumen.lineas+' | pasan '+cand.filter(c=>!c.sombra).length+' (+'+cand.filter(c=>c.sombra).length+' sombra)';
  return [head].concat(cand.map(c=>['TENDENCIA'+(c.sombra?' SOMBRA':''),c.fecha+' '+c.hora,c.liga,c.partido,c.seleccion,'@'+c.cuota,'P '+c.prob+' (eq '+c.equilibrio+')','Lc '+c.Lc,'Vc '+c.Vc,'L6 '+c.L6,'V6 '+c.V6,'L10 '+c.L10,'V10 '+c.V10,'modelo '+c.modelo,'puntaje '+c.puntaje,c.seccion].join(' | ')))
    .concat(log.length?['AVISOS ('+log.length+'): '+log.slice(0,15).join(' ; ')]:[]).join('\n');
};
})();
