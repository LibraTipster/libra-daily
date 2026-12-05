async function(libraQ, d){
  /* Analizador Libra v2 (05/12/2026). Cambios frente a v1:
     1) Córners, tarjetas, tiros, faltas y offsides se calculan con binomial negativa con dispersión mínima (DISP) en vez de la escalera Poisson del Worker: el total de córners venía con dispersión 1 y prometía 76 % para acertar 69-71 %.
     2) Racha: en totales se cuenta, en los últimos partidos de CADA equipo, cuántos cayeron del lado elegido. Si un equipo cae del lado contrario en 4 o más de 6 ("racha"), o los 3 últimos de los dos equipos caen todos del lado contrario ("tend"), el pick no pasa.
     3) Probabilidad efectiva c = mín(conservadora, historial suavizado − 2, 78). El historial suavizado es (aciertos + 4·modelo)/(n + 4).
     4) Precio: Normal solo pasa si c ≥ 100/cuota + 2 (Notion 01 §00.G punto 9).
     5) Valor: cuota 1.50-1.65 (Notion 01 §00.G punto 10).
     v3 (05/12/2026): 6) córners y tarjetas mezclan el Worker (6 partidos) con la temporada completa en casa/fuera
     (GitHub stats/equipos.json, football-data) y la media de la liga: m = (6·Worker + n·temporada + 4·liga)/(10+n);
     con árbitro conocido (window.__arb = nombre, pj ≥ 5) las tarjetas totales pesan 35 % el árbitro.
     7) Línea P1T: chequeo mecánico de la PRUEBA 1T (Notion 01 §00.H). 8) window.__ficha: ficha del partido
     (JSON corto) que la tarea copia en la columna "Ficha" de Propuestas Claude para la app.
     v3.1 (05/12/2026, decisión de Alejandro): Normal desde 1.23; línea "A" = alta probabilidad sin ventaja de precio:
     modelo ≥ 80, mercado sin margen ≥ 70, historial ≥ 80 % con n ≥ 8 y cada equipo ≥ 66 % (4 de 6), sin racha ni tendencia en contra.
     v3.2 (05/12/2026, decisión de Alejandro): dos secciones por cuota, cada una con su lógica.
     Normal 1.22-1.39 = alta probabilidad: c ≥ 72, sin racha y sin ir contra la liga; pasa por precio (c ≥ 100/cuota + 2) o como "A".
     Valor 1.40-2.00 = calibrada: c − 3 ≥ 100/cuota + 2 (no prometer 3 puntos de más), historial ≥ equilibrio.
     Contra la liga (historial completo, informe del 05/12): Menos de goles en liga goleadora salvo Bundesliga, córners
     a menos de 1.30 (252 picks, 69 %) y córners Menos en Eredivisie o selecciones no pasan. lg = tasa de la liga (informativa). */
  if(typeof d==='string') d=JSON.parse(d);
  const J = await (await fetch('https://libra-stats.alejandrobq30.workers.dev/ls/matchup?'+libraQ+'&nocache='+Date.now())).json();
  if(!J.found) return 'LIBRA NO FOUND '+JSON.stringify(J).slice(0,250);
  const parts=d.head.split(' | '); const bh=parts[parts.length-2], ba=parts[parts.length-1];
  const mod=J.modelo, G=mod.goles, MM=mod.mercados;
  const re=/^(\d\d\/\d\d) ([LV]) vs (.+?) (\d+)-(\d+) \| rem (\d+)-(\d+) \| arco (\d+)-(\d+) \| cor (\d+)-(\d+) \| falt (\d+)-(\d+) \| ama (\d+)-(\d+) \| roj (\d+)-(\d+) \| fdj (\d+)-(\d+)$/;
  const parse=arr=>(arr||[]).map(s=>{const m=re.exec(s); if(!m) return null; const n=m.slice(4).map(Number); return {f:m[1],v:m[2],r:m[3],g:[n[0],n[1]],shots:[n[2],n[3]],sot:[n[4],n[5]],cor:[n[6],n[7]],fal:[n[8],n[9]],ama:[n[10],n[11]],roj:[n[12],n[13]],fdj:[n[14],n[15]],cards:[n[10]+2*n[12],n[11]+2*n[13]]}}).filter(Boolean);
  const RH=parse(J.local.partidos), RA=parse(J.visita.partidos);
  /* temporada completa (football-data vía GitHub), caché 6 h en window */
  let S=null; try{ const w=window.__LSE; if(w&&Date.now()-w.t<216e5) S=w.d; else { S=await (await fetch('https://raw.githubusercontent.com/LibraTipster/libra-daily/main/stats/equipos.json?'+Date.now())).json(); window.__LSE={t:Date.now(),d:S}; } }catch(e){ S=null; }
  const AL={'manchester united':'man united','manchester city':'man city','nottingham forest':'nottm forest','newcastle united':'newcastle','tottenham hotspur':'tottenham','brighton hove albion':'brighton','athletic club':'ath bilbao','athletic bilbao':'ath bilbao','atletico madrid':'ath madrid','atletico de madrid':'ath madrid','real betis':'betis','celta vigo':'celta','rayo vallecano':'vallecano','espanyol':'espanol','real sociedad':'sociedad','deportivo la coruna':'la coruna','racing santander':'santander','bayern munchen':'bayern munich','borussia dortmund':'dortmund','eintracht frankfurt':'ein frankfurt','koln':'fc koln','borussia monchengladbach':'mgladbach','monchengladbach':'mgladbach','bayer leverkusen':'leverkusen','hamburger':'hamburg','paris saint germain':'paris sg','psg':'paris sg','olympique marseille':'marseille','olympique lyonnais':'lyon','olympique lyon':'lyon','fortuna sittard':'for sittard','nec':'nijmegen','nec nijmegen':'nijmegen','psv':'psv eindhoven','ado den haag':'den haag','pec zwolle':'zwolle','sporting':'sp lisbon','sporting cp':'sp lisbon','sporting lisbon':'sp lisbon','braga':'sp braga','sc braga':'sp braga','vitoria guimaraes':'guimaraes','inter milan':'inter','internazionale':'inter','sporting gijon':'sp gijon','basaksehir':'buyuksehyr','istanbul basaksehir':'buyuksehyr','goztepe':'goztep'};
  const nz=s=>{let x=String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[&'.]/g,'').replace(/-/g,' '); x=x.split(/\s+/).filter(t=>t&&!/^(fc|sc|cf|ac|afc|sv|vfb|vfl|tsg|cd|ud|rcd|sd|rc|as|ss|us|ogc|club|de|1|04)$/.test(t)).join(' '); return AL[x]||x;};
  const pick=(eqs,name)=>{const t=nz(name); let best=null,bs=0; for(const k of Object.keys(eqs)){const u=nz(k); let s=0; if(u===t) s=3; else if(u.includes(t)||t.includes(u)) s=2; else {const a=t.split(' ').filter(w=>w.length>=4), b=new Set(u.split(' ')); if(a.some(w=>b.has(w))) s=1;} if(s>bs){bs=s;best=k;}} return best;};
  let LG=null, EH=null, EA=null; if(S&&S.ligas) for(const [cd,lg] of Object.entries(S.ligas)){const h=pick(lg.equipos,J.local.team), a=pick(lg.equipos,J.visita.team); if(h&&a&&h!==a){LG=Object.assign({cd},lg); EH=lg.equipos[h]; EA=lg.equipos[a]; EH.nom=h; EA.nom=a; break;}}
  const ARB=(()=>{const n=window.__arb; if(!LG||!n) return null; const k=pick(LG.arbitros||{},n); const x=k&&LG.arbitros[k]; return x&&x.pj>=5?Object.assign({n:k},x):null;})();
  /* media de temporada cruzada: lo que hace el local en casa con lo que concede el visitante fuera, y al revés */
  const sea=(ms,sc)=>{ if(!EH||!EA) return null; const k=ms==='corners'?'cor':ms==='tarjetasBetano'?'tarj':null; if(!k) return null; const H=EH.C, A=EA.F; if(!H||!A||H[k+'_f']==null||A[k+'_c']==null) return null;
    const eL=(H[k+'_f']+A[k+'_c'])/2, eV=(A[k+'_f']+H[k+'_c'])/2, lg=(LG.perfil||{})[ms==='corners'?'corners':'tarjetas'];
    const e={T:eL+eV,L:eL,V:eV}[sc]; return {e,n:Math.min(H.pj,A.pj),lg:lg==null?null:(sc==='T'?lg:lg/2)}; };
  /* valores por equipo, en orden del más reciente al más antiguo: [local[], visita[]] */
  const hv2=(key,k)=>{const f=r=>r[key][0]+r[key][1]; if(k==='T') return [RH.map(f),RA.map(f)]; if(k==='L') return [RH.map(r=>r[key][0]),[]]; return [[],RA.map(r=>r[key][0])];};
  const overNB=(m,disp,line)=>{const k=Math.floor(line); let cdf=0; if(!disp||disp<=1.001){let p=Math.exp(-m); cdf=p; for(let i=1;i<=k;i++){p*=m/i; cdf+=p;}} else {const pp=1/disp, r=m/(disp-1); let p=Math.pow(pp,r); cdf=p; for(let i=0;i<k;i++){p*=(i+r)/(i+1)*(1-pp); cdf+=p;}} return 1-cdf;};
  const SN={T:'Total',L:'Local',V:'Visita'}, SE={T:'total',L:'local',V:'visita'};
  const DISP={corners:{T:1.35,L:1.4,V:1.4},tarjetasBetano:{T:1.3,L:1.3,V:1.3},remates:{T:1.2,L:1.25,V:1.25},rematesAPuerta:{T:1.2,L:1.25,V:1.25},faltas:{T:1.15,L:1.2,V:1.2},fuerasDeJuego:{T:1.3,L:1.35,V:1.35}};
  const mkt=(ms,sc,line)=>{const x=MM[ms]; if(!x) return {p:null,der:true}; const e=x.esperado&&x.esperado[SE[sc]]; const dg=x.dispersion&&x.dispersion[SE[sc]]; const fl=(DISP[ms]||{})[sc]||1;
    if(e!=null){ let m=e; const s=sea(ms,sc); if(s){ m=(6*e+s.n*s.e+(s.lg==null?0:4*s.lg))/(6+s.n+(s.lg==null?0:4)); } if(ms==='tarjetasBetano'&&sc==='T'&&ARB) m=0.65*m+0.35*ARB.tarjetas; return {p:overNB(m,Math.max(dg||1,fl),line),der:false,m}; }
    const lad=x['masDe'+SN[sc]]; const k=String(line); if(lad&&lad[k]!==undefined) return {p:lad[k],der:false}; return {p:null,der:true};};
  const xh=G.esperados.local, xa=G.esperados.visita, xt=G.esperados.total, s1=G.primerTiempo.reparto1T;
  const gm=(sc,per,line)=>{let m; if(per==='F') m={T:xt,L:xh,V:xa}[sc]; else if(per==='1') m=G.primerTiempo.esperados1T[SE[sc]]; else m={T:xt,L:xh,V:xa}[sc]*(1-s1); return {p:overNB(m,1,line),der:per==='2'};};
  const cand=[];
  /* tasa de la liga (temporada) del lado elegido, solo totales del partido */
  const qL=(label,lt,side)=>{ if(!LG||!LG.perfil) return null; const P=LG.perfil, L=parseFloat(lt); let q=null;
    if(label==='Goles'){ q=P['mas'+String(L).replace('.','')]; if(q==null&&P.goles) q=overNB(P.goles,1,L)*100; }
    else if(label==='Goles 1T'&&L===0.5) q=P.t1_mas05;
    else if(label==='Córners'){const t=(P.corners_mas||{})[lt]; q=t!=null?t:(P.corners?overNB(P.corners,Math.max(1.05,(P.corners_sd||0)**2/P.corners),L)*100:null);}
    else if(label==='Tarjetas'){const t=(P.tarjetas_mas||{})[lt]; q=t!=null?t:(P.tarjetas?overNB(P.tarjetas,1.3,L)*100:null);}
    else if(label==='Ambos anotan') q=P.ambos;
    return q==null?null:(side==='Más'||side==='Sí')?q:100-q; };
  /* dirección contra la liga (historial 05/12): Menos de goles en liga goleadora salvo Bundesliga (25-19 sin ella) y córners Menos en Eredivisie/selecciones */
  const LN=((J.liga&&J.liga.Cnm)||'')+' '+((J.liga&&J.liga.Snm)||'');
  const GOL=(LG&&LG.cd!=='D1'&&LG.perfil&&LG.perfil.goles>=3.3)||/netherlands|switzerland|norway/i.test(LN);
  const contra=(label,side,pr)=>{ if(/Córners/.test(label)){ if(pr<1.30) return 'cor<1.30'; if(side==='Menos'&&/netherlands|nations league|qualif/i.test(LN)) return 'corMenosLiga'; }
    if(/[Gg]oles/.test(label)&&side==='Menos'&&GOL) return 'MenosLigaGol'; return null; };
  /* tr ={a:[aciertos local, n local], b:[aciertos visita, n visita], last3opp: true si los 3 últimos de ambos equipos cayeron del lado contrario} */
  const consider=(label,lineTxt,side,pr,mp,fair,hk,hn,der,one,tr)=>{
    if(mp==null||!isFinite(mp)) return;
    const gap=Math.abs(mp-(fair==null?1/pr:fair))*100;
    const blend=(fair!=null&&gap>8)?(mp+fair)/2:mp;
    const cons=blend*100-2;
    const hp=hn?hk/hn*100:null;
    const hs=hn?(hk+4*mp)/(hn+4)*100:null;
    const eff=Math.min(cons, hs==null?999:hs-2, 78);
    const be=100/pr, lq=qL(label,lineTxt,side);
    const flags=[]; const ct=contra(label,side,pr); if(ct) flags.push(ct);
    if(tr){ for(const [nm,x] of [['L',tr.a],['V',tr.b]]) if(x&&x[1]>=5&&(x[1]-x[0])/x[1]>=0.6) flags.push('racha'+nm+'-'+x[0]+'/'+x[1]); if(tr.last3opp) flags.push('tend'); }
    const c={label,lineTxt,side,pr,mp:mp*100,fair:fair==null?null:fair*100,cons,eff,be,gap,hk,hn,hp,lq,der,one,tr,vc:eff/100*pr-1};
    /* sección Normal 1.22-1.39: alta probabilidad, la liga no puede ir en contra */
    if(pr>=1.22&&pr<1.40){const w=flags.slice(); if(eff<72) w.push('c<72'); if(one&&gap>15) w.push('gap>15');
      if(w.length){ if(eff<be+2) w.push('precio'); c.N=w.join(','); }
      else if(eff>=be+2) c.N='OK';
      else {const sd=[tr&&tr.a,tr&&tr.b].filter(x=>x&&x[1]>=5); c.N=(mp*100>=80&&(fair==null?mp*100>=82:fair*100>=70)&&hn>=8&&hp>=80&&sd.length&&sd.every(x=>x[0]/x[1]>=0.66)&&!(tr&&tr.last3opp))?'AP':'precio';}}
    /* sección Valor 1.40-2.00: calibrada, c − 3 ≥ 100/cuota + 2 */
    if(pr>=1.40&&pr<=2.00){const w=flags.slice(); if(eff-3<be+2) w.push('cal'); if(hp==null) w.push('sinhist'); else if(hp<be) w.push('h<eq'); if(gap>15) w.push('gap>15'); c.V=w.length?w.join(','):'OK';}
    cand.push(c);
  };
  const items=body=>{const out=[]; const r=/(\d+(?:\.\d+)?)\s+o([\d.]+)(?:\s+u([\d.]+))?/g; let m; while((m=r.exec(body))){out.push([parseFloat(m[1]),parseFloat(m[2]),m[3]?parseFloat(m[3]):null]);} return out;};
  const sideTr=(pair,L,over)=>{ if(!pair) return null; const cnt=a=>[a.filter(v=>over?v>L:v<L).length,a.length]; const [A,B]=pair;
    const l3=A.slice(0,3).concat(B.slice(0,3)); const last3opp=l3.length>=3&&l3.every(v=>over?v<L:v>L);
    return {a:A.length?cnt(A):null,b:B.length?cnt(B):null,last3opp}; };
  const addLines=(label,body,modelFn,pair)=>{
    const harr=pair?pair[0].concat(pair[1]):null;
    for(const [L,o,u] of items(body)){
      if(Number.isInteger(L)) continue;
      const md=modelFn(L); if(md.p==null) continue; const fo=(o&&u)?(1/o)/(1/o+1/u):null;
      const ho=harr?harr.filter(v=>v>L).length:0, hu=harr?harr.filter(v=>v<L).length:0, hn=harr?harr.length:0;
      if(o) consider(label,String(L),'Más',o,md.p,fo,ho,hn,md.der,!u,sideTr(pair,L,true));
      if(u) consider(label,String(L),'Menos',u,1-md.p,fo==null?null:1-fo,hu,hn,md.der,false,sideTr(pair,L,false));
    }};
  const addYN=(label,body,p,der,hf)=>{
    const m=/Sí\s*;\s*([\d.]+)\s*;\s*No[^;]*;\s*([\d.]+)/.exec(body); if(!m) return; const s=parseFloat(m[1]), n=parseFloat(m[2]); const fs=(1/s)/(1/s+1/n);
    const recs=RH.concat(RA); const hn=recs.length, hs=recs.filter(hf).length;
    const ta=[RH.filter(hf).length,RH.length], tb=[RA.filter(hf).length,RA.length];
    consider(label,'','Sí',s,p,fs,hs,hn,der,false,{a:ta,b:tb,last3opp:false}); consider(label,'','No',n,1-p,1-fs,hn-hs,hn,der,false,{a:[ta[1]-ta[0],ta[1]],b:[tb[1]-tb[0],tb[1]],last3opp:false});};
  const MS=[[/^Más\/Menos Córners/,'corners','Córners','cor'],[/^Tarjetas Totales/,'tarjetasBetano','Tarjetas','cards'],[/^Remates totales/,'remates','Remates','shots'],[/^Tiros al Arco/,'rematesAPuerta','Remates a puerta','sot'],[/^Total de Faltas/,'faltas','Faltas','fal'],[/^Total de Offsides/,'fuerasDeJuego','Offsides','fdj']];
  const cnt={};
  for(const key of ['g','c','t','e']){
    for(const seg of (d[key]||'').split(' || ')){
      const i=seg.indexOf(':'); if(i<0) continue; const title=seg.slice(0,i).trim(), body=seg.slice(i+1);
      let sc=null, rest=title;
      if(title==='Goles totales Más/Menos'){addLines('Goles',body,L=>gm('T','F',L),hv2('g','T'));}
      else if(title===bh+' - Goles totales Más/Menos'){addLines(bh+' goles',body,L=>gm('L','F',L),hv2('g','L'));}
      else if(title===ba+' - Goles totales Más/Menos'){addLines(ba+' goles',body,L=>gm('V','F',L),hv2('g','V'));}
      else if(title==='Goles en Primer Tiempo'){addLines('Goles 1T',body,L=>gm('T','1',L),null);}
      else if(title==='Goles en Primer Tiempo '+bh){addLines(bh+' goles 1T',body,L=>gm('L','1',L),null);}
      else if(title==='Goles en Primer Tiempo '+ba){addLines(ba+' goles 1T',body,L=>gm('V','1',L),null);}
      else if(title==='Más/Menos Goles en Segundo Tiempo'){addLines('Goles 2T',body,L=>gm('T','2',L),null);}
      else if(title==='Ambos equipos anotan'){addYN('Ambos anotan',body,G.ambosAnotan,false,r=>r.g[0]>0&&r.g[1]>0);}
      else if(title==='Ambos equipos reciben una tarjeta'){addYN('Ambos reciben tarjeta',body,MM.tarjetasBetano.masDeLocal['0.5']*MM.tarjetasBetano.masDeVisita['0.5'],true,r=>r.cards[0]>=1&&r.cards[1]>=1);}
      else if(title==='Ambos equipos reciben 2 o más tarjetas'){addYN('Ambos 2+ tarjetas',body,MM.tarjetasBetano.masDeLocal['1.5']*MM.tarjetasBetano.masDeVisita['1.5'],true,r=>r.cards[0]>=2&&r.cards[1]>=2);}
      else {
        if(/^Primer Tiempo|Primer Tiempo|Segundo Tiempo/.test(title)) continue;
        if(title.startsWith(bh+' ')){sc='L'; rest=title.slice(bh.length+1);} else if(title.startsWith(ba+' ')){sc='V'; rest=title.slice(ba.length+1);} else sc='T';
        const e=MS.find(x=>x[0].test(rest)); if(!e) continue;
        const lab=(sc==='T'?'':(sc==='L'?bh:ba)+' ')+e[2];
        addLines(lab,body,L=>mkt(e[1],sc,L),hv2(e[3],sc));
      }
      cnt[key]=(cnt[key]||0)+1;
    }
  }
  const f=(x,d=1)=>x==null?'-':x.toFixed(d);
  const fl=c=>(c.der?' DER':'')+(c.one?' 1S':'')+(c.hn?'':' SH')+(c.label==='Tarjetas'&&c.side==='Más'&&!ARB?' ARB?':'');
  const rs=c=>c.tr?' r'+(c.tr.a?c.tr.a[0]+'/'+c.tr.a[1]:'-')+'·'+(c.tr.b?c.tr.b[0]+'/'+c.tr.b[1]:'-'):'';
  const ln=c=>`${c.label} ${c.side} ${c.lineTxt} @${c.pr} | m${f(c.mp)} f${f(c.fair)} c${f(c.eff)} min${f(c.be+2)} gap${f(c.gap,0)} | h${c.hn?c.hk+'/'+c.hn:'-'}${rs(c)} lg${f(c.lq,0)} | ${c.vc>=0?'+':''}${f(c.vc*100,0)}% cmin${f(1.03/(Math.max(c.eff,1)/100),2)} ref${c.fair?f(100/c.fair,2):'-'}${fl(c)}`;
  const top=(fl2,sc)=>{const b={}; for(const c of cand) if(fl2(c)){const k=c.label+'|'+c.side; if(!b[k]||sc(c)>sc(b[k].c)) b[k]={c,alts:[]};} for(const c of cand) if(fl2(c)){const x=b[c.label+'|'+c.side]; if(x.c!==c) x.alts.push(c.lineTxt+'@'+c.pr);} return Object.values(b).sort((p,q)=>sc(q.c)-sc(p.c));};
  const N=top(c=>c.N==='OK',c=>c.eff).map(b=>'N '+ln(b.c)+(b.alts.length?' alts:'+b.alts.join(','):''));
  const A=top(c=>c.N==='AP',c=>c.hp+c.mp/1000).slice(0,6).map(b=>'A '+ln(b.c));
  const V=top(c=>c.V==='OK',c=>c.eff-3-c.be).map(b=>'V '+ln(b.c)+(b.alts.length?' alts:'+b.alts.join(','):''));
  const near=cand.filter(c=>(c.N&&c.N!=='OK'&&c.N!=='AP'&&c.eff>=66)||(c.V&&c.V!=='OK'&&c.eff>=60&&c.eff-3>=c.be)).sort((a,b)=>b.eff-a.eff).slice(0,9).map(c=>'x '+(c.N&&c.N!=='OK'?c.N:c.V)+' '+ln(c));
  /* PRUEBA 1T (Notion 01 §00.H): solo Eredivisie, Eerste Divisie y Eliteserien */
  const P1T=(()=>{ if(!/eredivisie|eerste|keuken|eliteserien/i.test((J.liga&&J.liga.Snm)||'')) return null; const c=cand.find(x=>x.label==='Goles 1T'&&x.side==='Más'&&x.lineTxt==='0.5'); if(!c) return 'P1T sin cuota de 1T Más 0.5';
    const need=100/c.pr+3, w=[]; if(c.pr<1.30||c.pr>1.55) w.push('cuota');
    if(!LG) w.push('sin datos de equipo: tasas de FootyStats a mano'); else { const lr=LG.perfil.t1_mas05, h=EH.C, a=EA.F; if(lr<need) w.push('liga'+lr); if(h.pj<6||a.pj<6) w.push('pj<6'); if(h.t1_mas05<need) w.push('local'+h.t1_mas05); if(a.t1_mas05<need) w.push('visita'+a.t1_mas05);
      const z=u=>u.slice(0,5).filter(x=>x[4]===0).length; if(z(EH.ultimos)>=3) w.push('rachaL'); if(z(EA.ultimos)>=3) w.push('rachaV'); }
    return `P1T ${w.length?w.join(','):'OK'} @${c.pr} min${f(need)} | liga ${LG?LG.perfil.t1_mas05:'-'} | local en casa ${EH?EH.C.t1_mas05+' (n'+EH.C.pj+')':'-'} | visita fuera ${EA?EA.F.t1_mas05+' (n'+EA.F.pj+')':'-'}`; })();
  /* ficha del partido para la app (columna "Ficha"): últimos 6 de cada equipo + temporada en casa/fuera + árbitro + liga */
  const sm=x=>x?{pj:x.pj,tf:x.tarj_f,tc:x.tarj_c,cf:x.cor_f,cc:x.cor_c,ff:x.fal_f,fc:x.fal_c,t1:x.t1_mas05,gf:x.gf,gc:x.gc}:null;
  const fx=(R,k)=>R.slice(0,k).map(r=>[r.f,r.v,r.r,r.g.join('-'),r.cards.join('-'),r.cor.join('-'),r.fal.join('-'),r.shots.join('-')]);
  const mkF=k=>JSON.stringify({v:1,lg:LG?LG.nombre:((J.liga&&J.liga.Snm)||''),act:S&&S.actualizado||null,L:{n:J.local.team,u:fx(RH,k),s:sm(EH&&EH.C)},V:{n:J.visita.team,u:fx(RA,k),s:sm(EA&&EA.F)},arb:ARB?{n:ARB.n,t:ARB.tarjetas,pj:ARB.pj,m45:(ARB.tarjetas_mas||{})['4.5']}:(window.__arb?{n:String(window.__arb)}:null),lgp:LG?{t:LG.perfil.tarjetas,c:LG.perfil.corners,t1:LG.perfil.t1_mas05,g:LG.perfil.goles}:null});
  let FI=mkF(6); if(FI.length>1900) FI=mkF(5); if(FI.length>1900) FI=mkF(4); window.__ficha=FI;
  const hdr=`v3 | ${J.partido} | ${J.evento.inicioLima} | xG ${xh}-${xa} 1X2 ${G.p1}/${G.pX}/${G.p2} | L ${J.local.forma} ppp${J.local.puntosPorPartido} desc${J.local.diasDescanso} | V ${J.visita.forma} ppp${J.visita.puntosPorPartido} desc${J.visita.diasDescanso} | hist ${RH.length}/${RA.length} | mk ${JSON.stringify(cnt)} | temporada ${LG?LG.cd+' '+EH.nom+'(casa n'+EH.C.pj+')/'+EA.nom+'(fuera n'+EA.F.pj+')':'sin datos'} | árbitro ${ARB?ARB.n+' '+ARB.tarjetas+'/p n'+ARB.pj:(window.__arb?String(window.__arb)+' sin historial':'desconocido')} | ficha ${FI.length} car. en window.__ficha | v3.2 N/A=Normal 1.22-1.39 (A=alta probabilidad sin ventaja de precio) V=Valor 1.40-2.00 calibrada (c-3 ≥ min) | c=efectiva min=100/cuota+2 r=lado elegido local·visita lg=tasa de la liga del lado elegido`;
  return [hdr,...N,...A,...V,...(P1T?[P1T]:[]),...near].join('\n');
}
