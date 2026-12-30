/* Libra · Escáner de valor v1.1 (06/12/2026)
   Recorre TODOS los partidos de las 14 ligas CYT en la ventana de fechas. Lee los precios de Betano por su API JSON
   (mismo origen: una llamada por liga y una por partido) y busca dos clases de valor.
   (A) Córners y tarjetas: modelo CYT v1 (window.__cyt) contra cada línea de Betano, en las dos direcciones.
       Antes de medir, corrige el SESGO del modelo frente al mercado. Para cada mercado (TC, Y) compara P(Más) del modelo
       con la del mercado en la línea mediana de Betano de cada partido; si la media de esa diferencia es de 2 puntos o
       más (n ≥ 10), la descuenta. El 06/12 las tarjetas dieron −8,4 (27 de 30 partidos por debajo del mercado):
       sin esta corrección todo "Menos tarjetas" parecía valor y no lo era. Ventaja = P_aj corregida − 100/cuota.
   (B) 1X2, doble oportunidad, apuesta sin empate y SuperCuotas contra el precio justo de Pinnacle (sin margen), si el
       coordinador dejó window.__pin = [{local, visita, pj:{home,draw,away}}] con las lecturas de Libra Odds /league
       (desde betano.pe no se puede pedir por CORS). EV = cuota Betano × prob. justa − 1.
   Uso (pestaña de betano.pe, javascript_tool):
     eval(localStorage.getItem('cytcode')); eval(localStorage.getItem('escanercode'));
     window.__esc=null; window.__escanear({desde:'AAAA-MM-DD', dias:2}).then(x=>{window.__esc=x}); 'started'
     Se lee window.__esc (texto) unos 60–120 s después; window.__escJ trae la lista.
   Solo propone las celdas que sí del punto 33 de Notion 01 (CELDAS, abajo); las demás salen en AVISOS como "FUERA DE CELDA".
   No escribe nada. Cada candidato sigue el ciclo normal (FICHA, bajas, árbitro, Crítico) antes de ser fila.
   Banderas: "SOSPECHOSO" si la ventaja pasa de +10 (el mercado suele saber algo: derbi, árbitro, bajas);
   "muestra chica" si un equipo tiene menos de 4 partidos en su condición (se exige +3 más). */
(function(){
const LIGAS = {
  E0:'/sport/futbol/inglaterra/premier-league/1/', E1:'/sport/futbol/inglaterra/championship/2/',
  SP1:'/sport/futbol/espana/laliga/5/', SP2:'/sport/futbol/espana/segunda-division/10000/',
  D1:'/sport/futbol/alemania/bundesliga/216/', D2:'/sport/futbol/alemania/2-bundesliga/217/',
  I1:'/sport/futbol/italia/serie-a/1635/', F1:'/sport/futbol/francia/ligue-1/215/',
  N1:'/sport/futbol/paises-bajos/eredivisie/17067/', P1:'/sport/futbol/portugal/primeira-liga/17083/',
  T1:'/sport/futbol/turquia/super-lig/17093/', SC0:'/sport/futbol/escocia/premiership/1647/',
  B1:'/sport/futbol/belgica/1a-pro-league/16849/', G1:'/sport/futbol/grecia/super-league-1/1636/'
};
const norm = s => String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')
  .replace(/\b(fc|cf|ac|sc|cd|ud|rc|afc|ss|as|sv|vfl|vfb|ca|sd|club|de|1\.)\b/g,' ').replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();
// 28/12/2026: Betano manda los Más/Menos dentro de tableLayout con selections vacías; se copian a selections (antes cada corrida lo hacía a mano)
const plano = j => { try{ for(const m of j.data.event.markets||[]) if(!(m.selections||[]).length&&m.tableLayout) m.selections=(m.tableLayout.rows||[]).flatMap(r=>(r.groupSelections||[]).flatMap(g=>g.selections||[])); }catch(e){} return j; };
const api = async u => plano(await (await fetch('/api'+u+(u.includes('?')?'&':'?')+'req=la,s,stnf,c,mb,mbl')).json());
const mk = (ms, re) => ms.find(m => re.test(m.name));
function lineas(ms, home, away){
  const out=[]; const add=(m,code)=>{ if(!m) return; for(const s of m.selections||[]){ const d=/^M[aá]s/i.test(s.name)?'Más':(/^Menos/i.test(s.name)?'Menos':null); if(d&&s.price) out.push({m:code,d,L:s.handicap,c:s.price}); } };
  add(mk(ms,/^Más\/Menos Córners$/i),'TC');
  add(ms.find(m=>m.name===home+' Más/Menos Córners'),'HC');
  add(ms.find(m=>m.name===away+' Más/Menos Córners'),'AC');
  add(mk(ms,/^Tarjetas Totales Más\/Menos$/i),'Y');
  return out;
}
function mediana(ls, code){ // línea donde el mercado está más cerca de 50/50, con P(Más) sin margen
  const by={}; ls.filter(l=>l.m===code).forEach(l=>{ (by[l.L]=by[l.L]||{})[l.d==='Más'?'o':'u']=l.c; });
  let best=null; for (const L in by){ const x=by[L]; if (x.o&&x.u){ const po=(1/x.o)/(1/x.o+1/x.u); if(!best||Math.abs(po-0.5)<Math.abs(best.po/100-0.5)) best={L:+L,po:100*po}; } }
  return best;
}
// Celdas que sí del punto 33 de Notion 01 (06/12): fuera de ellas el candidato se lista aparte y no se propone.
const CELDAS = {'TC|Más':['B1','E1','N1','E0'], 'TC|Menos':['SC0','I1','T1','SP1'], 'HC|Más':'*', 'AC|Más':['E1','P1'], 'Y|Más':['SP2','SP1'], 'Y|Menos':['D2','F1','I1']};
const LINEAS_CELDA = {'HC|Más':[2.5,3.5], 'AC|Más':[1.5,2.5]};
const celdaOk = (cel, lg, m, d, L) => { const k=m+'|'+d, v=cel[k]; if(!v || (v!=='*' && !v.includes(lg))) return false; const ls=LINEAS_CELDA[k]; return !ls || ls.includes(+L); };
window.__escanear = async function(o){
  o = Object.assign({dias:2, min:1.22, max:2.10, ventajaCYT:3, evMin:0.01, ligas:Object.keys(LIGAS), celdas:CELDAS}, o||{});
  if (typeof window.__cyt !== 'function') return 'FALTA CYT: eval(localStorage.getItem("cytcode")) primero';
  const [Y,M,D] = o.desde.split('-').map(Number); const t0=Date.UTC(Y,M-1,D,5,0,0), t1=t0+o.dias*86400000;
  const filas=[], cand=[], fuera=[], log=[], sesgo={TC:[],Y:[]}; let nEv=0;
  const lee = txt => { const r={}; txt.split('\n').slice(1).forEach(row=>{ const m=row.match(/^(TC|HC|AC|Y) (Más|Menos) ([\d.]+)(?: @([\d.]+))?: P ([\d.]+).*P_aj ([\d.]+)/), tp=row.match(/TEMPORADA P ([\d.]+)/); if(m) r[m[1]+'|'+m[2]+'|'+m[3]+'|'+(m[4]||'')]={p:+m[5],paj:+m[6],tp:tp?+tp[1]:null}; }); return r; };
  // A25 (30/12/2026, solo Pruebas): P que se anota en las PRUEBA de córners y tarjetas = 85 % cuota sin comisión + 15 % nuestra cuenta (tarjetas: la de esta temporada).
  const pPrueba = (f,l,x) => { const y=f.todas.find(z=>z.m===l.m&&z.L===l.L&&z.d!==l.d), ju=y?100*(1/l.c)/(1/l.c+1/y.c):95.5/l.c; return 'PRUEBAS P '+(0.85*ju+0.15*(x.tp!=null?x.tp:x.paj)).toFixed(1)+' (justo '+ju.toFixed(1)+')'; };
  for (const lg of o.ligas){
    let evs=[];
    try { const j=await api(LIGAS[lg]); evs=(j.data.blocks||[]).flatMap(b=>b.events||[]).filter(e=>e.startTime>=t0&&e.startTime<t1); }
    catch(e){ log.push(lg+': ERR liga '+e); continue; }
    for (const e of evs){
      nEv++;
      try{
        const ev=(await api(e.url)).data.event, ms=ev.markets||[];
        const [home,away]=(ev.participants||[]).map(p=>p.name);
        const fecha=new Date(ev.startTime-5*3600000).toISOString().slice(0,16).replace('T',' ');
        const r1=ms.find(m=>m.name==='Resultado del partido')||mk(ms,/^Resultado del partido/);
        const p1={}; (r1?r1.selections:[]).forEach(s=>p1[s.name]=s.price);
        const g=mk(ms,/^Goles totales Más\/Menos$/i); let o25=null,u25=null;
        (g?g.selections:[]).forEach(s=>{ if(s.handicap===2.5){ if(/^M[aá]s/.test(s.name))o25=s.price; else u25=s.price; } });
        const base={lg, partido:home+' vs '+away, fecha, url:e.url};
        // (A) CYT: todas las líneas + la mediana de TC e Y sin cuota (para el sesgo)
        const todas=lineas(ms,home,away);
        const med={TC:mediana(todas,'TC'), Y:mediana(todas,'Y')};
        const ls=todas.filter(l=>l.c>=o.min&&l.c<=o.max);
        const extra=['TC','Y'].filter(k=>med[k]).map(k=>({m:k,d:'Más',L:med[k].L}));
        if ((ls.length||extra.length) && p1['1'] && p1['X'] && p1['2']){
          const txt=await window.__cyt({lg, home, away, h:p1['1'], d:p1['X'], a:p1['2'], o25, u25, lineas:ls.concat(extra)});
          if (/^CYT v1/.test(txt)){
            const r=lee(txt);
            for (const k of ['TC','Y']){ const x=med[k] && r[k+'|Más|'+med[k].L+'|']; if (x) sesgo[k].push(x.p-med[k].po); }
            filas.push({base, ls, todas, r, chica:/muestra chica/.test(txt)});
          } else log.push(base.partido+': '+txt.slice(0,90));
        }
        // (B) Pinnacle
        const pin=(window.__pin||[]).find(p=>{ const a=norm(p.local), b=norm(p.visita), h=norm(home), w=norm(away);
          const hit=(x,y)=>x&&y&&(x.includes(y)||y.includes(x)||x.split(' ').some(t=>t.length>3&&y.includes(t)));
          return hit(a,h)&&hit(b,w); });
        if (pin && pin.pj){
          const pH=pin.pj.home, pD=pin.pj.draw, pA=pin.pj.away;
          const opc=[['1 '+home,p1['1'],pH],['X empate',p1['X'],pD],['2 '+away,p1['2'],pA]];
          const sc=mk(ms,/SuperCuotas/i);
          if (sc) sc.selections.forEach(s=>opc.push(['SuperCuota '+(s.fullName||s.name), s.price, s.name==='1'?pH:s.name==='X'?pD:pA]));
          const dc=mk(ms,/^Doble oportunidad$/i);
          (dc?dc.selections:[]).forEach(s=>{ const n=s.name; const p= n===home+' o Empate'?pH+pD : n===away+' o Empate'?pA+pD : n===home+' o '+away?pH+pA : null; if(p) opc.push(['DC '+n, s.price, p]); });
          const dnb=mk(ms,/^Apuesta sin Empate$/i);
          (dnb?dnb.selections:[]).forEach(s=>{ const p= s.name===home?pH/(pH+pA) : s.name===away?pA/(pH+pA) : null; if(p) opc.push(['Sin empate '+s.name, s.price, p]); });
          for (const [n,c,p] of opc){ if(!c||c<o.min||c>o.max) continue; const ev2=c*p-1;
            if (ev2>=o.evMin) cand.push(Object.assign({}, base, {tipo:'PINNACLE', mercado:n, cuota:c, prob:+(100*p).toFixed(1), ventaja:+(100*ev2).toFixed(1), seccion:c>=1.40?'Valor':'Normal', nota:'EV contra Pinnacle justa'})); }
        }
      }catch(err){ log.push(e.name+': ERR '+err); }
    }
  }
  // sesgo medio por mercado (TC se aplica también a HC y AC)
  const sz={}; for (const k of ['TC','Y']){ const v=sesgo[k]; sz[k]= v.length>=10 ? v.reduce((s,x)=>s+x,0)/v.length : 0; if (Math.abs(sz[k])<2) sz[k]=0; }
  for (const f of filas){
    for (const l of f.ls){
      const x=f.r[l.m+'|'+l.d+'|'+l.L+'|'+l.c]; if(!x) continue;
      const s = sz[l.m==='Y'?'Y':'TC']; const paj = x.paj + (l.d==='Más' ? -s : s);
      const ven=paj-100/l.c, exig=o.ventajaCYT+(f.chica?3:0)+(l.c>=1.40?1:0);
      if (ven>=exig) (celdaOk(o.celdas, f.base.lg, l.m, l.d, l.L) ? cand : fuera).push(Object.assign({}, f.base, {tipo:'CYT', mercado:l.m+' '+l.d+' '+l.L, cuota:l.c, prob:+paj.toFixed(1), ventaja:+ven.toFixed(1), seccion:l.c>=1.40?'Valor':'Normal',
        nota:[f.chica?'muestra chica':'', s?('sesgo '+(l.m==='Y'?'Y':'TC')+' '+s.toFixed(1)+' descontado'):'', ven>10?'SOSPECHOSO: revisar árbitro, derbi y bajas':'', pPrueba(f,l,x)].filter(Boolean).join('; ')}));
    }
  }
  cand.sort((a,b)=>b.ventaja-a.ventaja);
  fuera.sort((a,b)=>b.ventaja-a.ventaja);
  window.__escJ=cand; window.__escFuera=fuera; window.__escLog=log;
  if (fuera.length) log.unshift('FUERA DE CELDA p33, no se proponen ('+fuera.length+'): '+fuera.map(c=>c.partido+' '+c.mercado+' @'+c.cuota+' +'+c.ventaja).join(', '));
  const avg=v=>v.length?(v.reduce((s,x)=>s+x,0)/v.length).toFixed(1):'s/d';
  const head='ESCANER v1.1 (celdas p33) | '+o.desde+' +'+o.dias+'d | partidos '+nEv+' | candidatos '+cand.length+' | fuera de celda '+fuera.length+' | sesgo CYT: córners '+avg(sesgo.TC)+' (n '+sesgo.TC.length+'), tarjetas '+avg(sesgo.Y)+' (n '+sesgo.Y.length+') | Pinnacle '+((window.__pin||[]).length)+' partidos';
  return [head].concat(cand.map(c=>[c.fecha,c.lg,c.partido,c.tipo,c.mercado,'@'+c.cuota,'P '+c.prob,(c.tipo==='CYT'?'ventaja +'+c.ventaja+' pts':'EV +'+c.ventaja+' %'),c.seccion,c.nota].join(' | '))).concat(log.length?['AVISOS ('+log.length+'): '+log.slice(0,12).join(' ; ')]:[]).join('\n');
};
})();
