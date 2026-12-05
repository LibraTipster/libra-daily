async function(libraQ, d){
  /* Analizador Libra v2 (05/12/2026). Cambios frente a v1:
     1) Córners, tarjetas, tiros, faltas y offsides se calculan con binomial negativa con dispersión mínima (DISP) en vez de la escalera Poisson del Worker: el total de córners venía con dispersión 1 y prometía 76 % para acertar 69-71 %.
     2) Racha: en totales se cuenta, en los últimos partidos de CADA equipo, cuántos cayeron del lado elegido. Si un equipo cae del lado contrario en 4 o más de 6 ("racha"), o los 3 últimos de los dos equipos caen todos del lado contrario ("tend"), el pick no pasa.
     3) Probabilidad efectiva c = mín(conservadora, historial suavizado − 2, 78). El historial suavizado es (aciertos + 4·modelo)/(n + 4).
     4) Precio: Normal solo pasa si c ≥ 100/cuota + 2 (Notion 01 §00.G punto 9).
     5) Valor: cuota 1.50-1.65 (Notion 01 §00.G punto 10). */
  if(typeof d==='string') d=JSON.parse(d);
  const J = await (await fetch('https://libra-stats.alejandrobq30.workers.dev/ls/matchup?'+libraQ+'&nocache='+Date.now())).json();
  if(!J.found) return 'LIBRA NO FOUND '+JSON.stringify(J).slice(0,250);
  const parts=d.head.split(' | '); const bh=parts[parts.length-2], ba=parts[parts.length-1];
  const mod=J.modelo, G=mod.goles, MM=mod.mercados;
  const re=/^(\d\d\/\d\d) ([LV]) vs (.+?) (\d+)-(\d+) \| rem (\d+)-(\d+) \| arco (\d+)-(\d+) \| cor (\d+)-(\d+) \| falt (\d+)-(\d+) \| ama (\d+)-(\d+) \| roj (\d+)-(\d+) \| fdj (\d+)-(\d+)$/;
  const parse=arr=>(arr||[]).map(s=>{const m=re.exec(s); if(!m) return null; const n=m.slice(4).map(Number); return {v:m[2],g:[n[0],n[1]],shots:[n[2],n[3]],sot:[n[4],n[5]],cor:[n[6],n[7]],fal:[n[8],n[9]],ama:[n[10],n[11]],roj:[n[12],n[13]],fdj:[n[14],n[15]],cards:[n[10]+2*n[12],n[11]+2*n[13]]}}).filter(Boolean);
  const RH=parse(J.local.partidos), RA=parse(J.visita.partidos);
  /* valores por equipo, en orden del más reciente al más antiguo: [local[], visita[]] */
  const hv2=(key,k)=>{const f=r=>r[key][0]+r[key][1]; if(k==='T') return [RH.map(f),RA.map(f)]; if(k==='L') return [RH.map(r=>r[key][0]),[]]; return [[],RA.map(r=>r[key][0])];};
  const overNB=(m,disp,line)=>{const k=Math.floor(line); let cdf=0; if(!disp||disp<=1.001){let p=Math.exp(-m); cdf=p; for(let i=1;i<=k;i++){p*=m/i; cdf+=p;}} else {const pp=1/disp, r=m/(disp-1); let p=Math.pow(pp,r); cdf=p; for(let i=0;i<k;i++){p*=(i+r)/(i+1)*(1-pp); cdf+=p;}} return 1-cdf;};
  const SN={T:'Total',L:'Local',V:'Visita'}, SE={T:'total',L:'local',V:'visita'};
  const DISP={corners:{T:1.35,L:1.4,V:1.4},tarjetasBetano:{T:1.3,L:1.3,V:1.3},remates:{T:1.2,L:1.25,V:1.25},rematesAPuerta:{T:1.2,L:1.25,V:1.25},faltas:{T:1.15,L:1.2,V:1.2},fuerasDeJuego:{T:1.3,L:1.35,V:1.35}};
  const mkt=(ms,sc,line)=>{const x=MM[ms]; if(!x) return {p:null,der:true}; const e=x.esperado&&x.esperado[SE[sc]]; const dg=x.dispersion&&x.dispersion[SE[sc]]; const fl=(DISP[ms]||{})[sc]||1;
    if(e!=null) return {p:overNB(e,Math.max(dg||1,fl),line),der:false};
    const lad=x['masDe'+SN[sc]]; const k=String(line); if(lad&&lad[k]!==undefined) return {p:lad[k],der:false}; return {p:null,der:true};};
  const xh=G.esperados.local, xa=G.esperados.visita, xt=G.esperados.total, s1=G.primerTiempo.reparto1T;
  const gm=(sc,per,line)=>{let m; if(per==='F') m={T:xt,L:xh,V:xa}[sc]; else if(per==='1') m=G.primerTiempo.esperados1T[SE[sc]]; else m={T:xt,L:xh,V:xa}[sc]*(1-s1); return {p:overNB(m,1,line),der:per==='2'};};
  const cand=[];
  /* tr = {a:[aciertos local, n local], b:[aciertos visita, n visita], last3opp: true si los 3 últimos de ambos equipos cayeron del lado contrario} */
  const consider=(label,lineTxt,side,pr,mp,fair,hk,hn,der,one,tr)=>{
    if(mp==null||!isFinite(mp)) return;
    const gap=Math.abs(mp-(fair==null?1/pr:fair))*100;
    const blend=(fair!=null&&gap>8)?(mp+fair)/2:mp;
    const cons=blend*100-2;
    const hp=hn?hk/hn*100:null;
    const hs=hn?(hk+4*mp)/(hn+4)*100:null;
    const eff=Math.min(cons, hs==null?999:hs-2, 78);
    const be=100/pr;
    const propia=hp==null?null:Math.min(mp*100,hp)-2;
    const ven=propia==null?null:propia/100*pr-1;
    const flags=[];
    if(tr){ for(const [nm,x] of [['L',tr.a],['V',tr.b]]) if(x&&x[1]>=5&&(x[1]-x[0])/x[1]>=0.6) flags.push('racha'+nm+'-'+x[0]+'/'+x[1]); if(tr.last3opp) flags.push('tend'); }
    const c={label,lineTxt,side,pr,mp:mp*100,fair:fair==null?null:fair*100,cons,eff,be,gap,hk,hn,hp,propia,ven,der,one,tr,vc:eff/100*pr-1};
    if(pr>=1.22&&pr<=1.55){const w=flags.slice(); if(eff<72) w.push('c<72'); if(eff<be+2) w.push('precio'); if(one&&gap>15) w.push('gap>15'); c.N=w.length?w.join(','):'OK';}
    if(pr>=1.50&&pr<=1.65){const w=flags.slice(); if(propia==null) w.push('sinhist'); else {if(propia<58) w.push('propia<58'); if(ven<0.08) w.push('ven<8'); if(Math.abs(mp*100-hp)>10) w.push('m/h>10');} if(gap>15) w.push('gap>15'); c.V=w.length?w.join(','):'OK';}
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
  const fl=c=>(c.der?' DER':'')+(c.one?' 1S':'')+(c.hn?'':' SH');
  const rs=c=>c.tr?' r'+(c.tr.a?c.tr.a[0]+'/'+c.tr.a[1]:'-')+'·'+(c.tr.b?c.tr.b[0]+'/'+c.tr.b[1]:'-'):'';
  const ln=c=>`${c.label} ${c.side} ${c.lineTxt} @${c.pr} | m${f(c.mp)} f${f(c.fair)} c${f(c.eff)} min${f(c.be+2)} gap${f(c.gap,0)} | h${c.hn?c.hk+'/'+c.hn:'-'}${rs(c)} | ${c.vc>=0?'+':''}${f(c.vc*100,0)}% cmin${f(1.03/(Math.max(c.eff,1)/100),2)} ref${c.fair?f(10000/c.fair,2):'-'}${fl(c)}`;
  const lv=c=>`${c.label} ${c.side} ${c.lineTxt} @${c.pr} | m${f(c.mp)} f${f(c.fair)} h${c.hn?c.hk+'/'+c.hn:'-'}(${f(c.hp,0)})${rs(c)} propia${f(c.propia)} ven${f(c.ven*100,1)}% cmin${f(108/c.propia,2)} ref${c.fair?f(10000/c.fair,2):'-'}${fl(c)}`;
  const best={}; for(const c of cand) if(c.N==='OK'){const k=c.label+'|'+c.side; if(!best[k]||c.vc>best[k].c.vc) best[k]={c,alts:[]}; }
  for(const c of cand) if(c.N==='OK'){const b=best[c.label+'|'+c.side]; if(b.c!==c) b.alts.push(c.lineTxt+'@'+c.pr);}
  const N=Object.values(best).sort((a,b)=>b.c.eff-a.c.eff).map(b=>'N '+ln(b.c)+(b.alts.length?' alts:'+b.alts.join(','):''));
  const V=cand.filter(c=>c.V==='OK').sort((a,b)=>b.ven-a.ven).map(c=>'V '+lv(c));
  const near=cand.filter(c=>(c.N&&c.N!=='OK'&&c.eff>=66)||(c.V&&c.V!=='OK'&&c.propia!=null&&c.propia>=54&&c.ven>=0.03)).sort((a,b)=>b.eff-a.eff).slice(0,9).map(c=>'x '+(c.N&&c.N!=='OK'?c.N:c.V)+' '+ln(c));
  const hdr=`v2 | ${J.partido} | ${J.evento.inicioLima} | xG ${xh}-${xa} 1X2 ${G.p1}/${G.pX}/${G.p2} | L ${J.local.forma} ppp${J.local.puntosPorPartido} desc${J.local.diasDescanso} | V ${J.visita.forma} ppp${J.visita.puntosPorPartido} desc${J.visita.diasDescanso} | hist ${RH.length}/${RA.length} | mk ${JSON.stringify(cnt)} | c=efectiva min=100/cuota+2 r=lado elegido local·visita`;
  return [hdr,...N,...V,...near].join('\n');
}
