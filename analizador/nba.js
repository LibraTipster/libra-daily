/* Mavline · Motor de NBA v5 "NBA v5" (30/12/2026). SOLO PRUEBAS: nada de esto se publica.
   Idea: DraftKings pone el precio más exacto de la NBA y ESPN lo muestra gratis. Se calcula la probabilidad justa de cada línea con ese precio
   (sin comisión) y se busca dónde Betano paga de más. Probado con 18.211 apuestas de jugador de 2025-27: tomar un precio atrasado con ventaja
   de 3 % o más acertó 58,6 % (hacía falta 52,6) y ganó +11,5 % ±2,1, en las dos temporadas. Con hándicap y totales, 60 % de acierto.
   Lo que NO sirvió (y por eso no decide): rachas, medianas y nuestra proyección contra el precio final; Menos en el primer cuarto; favoritos a ciegas.
   Lo que falta saber: cuántas veces Betano se atrasa. Por eso va a Pruebas.
   Vías: PRECIO (ventaja >= 3 %, cuota 1.40-2.00) · SEGURO (se da 72 % o más, cuota 1.22-1.55, ventaja >= 0) · MEJOR PRECIO (si el partido no
   tiene nada de lo anterior: la línea que menos pierde, con tope de -2 %; se mide aparte).
   Uso (pestaña de betano.pe): eval del código; window.__nba=null; window.__nbaMotor({desde:'AAAA-MM-DD',jug:true}).then(x=>{window.__nba=x}).catch(e=>{window.__nba='ERR '+e}); 'started'
   Se lee window.__nba (texto) al minuto; window.__nbaJ trae la lista. No escribe nada.
   Detalle y pruebas: research_notes/NBA a fondo 30-12. */
(function(){
const N=x=>{ const t=1/(1+.2316419*Math.abs(x)), d=.3989423*Math.exp(-x*x/2), p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274)))); return x>0?1-p:p; };
const inv=p=>{ let a=-6,b=6; for(let i=0;i<50;i++){ const m=(a+b)/2; if(N(m)<p) a=m; else b=m; } return (a+b)/2; };
const nv=(a,b)=>(1/a)/(1/a+1/b), lim=(p,a,b)=>Math.min(b,Math.max(a,p));
// estadística: [corrección del Más (el Más sale menos de lo que dice DraftKings), kap, phi, nombre, traduce a otra línea]
const PAR={P:[-.0147,2.4,.03,'puntos',1],R:[-.0096,.3,0,'rebotes',1],A:[-.0053,.15,0,'asistencias',1],T:[-.0021,.02,.02,'triples',1],S:[-.021,2.1,0,'puntos + rebotes + asistencias',1],PR:[-.0167,2.4,0,'puntos + rebotes',1],PA:[-.0126,1.8,0,'puntos + asistencias',1],RA:[-.011,.5,0,'rebotes + asistencias',1],ST:[-.016,.02,0,'robos',0],BL:[-.0133,.02,.02,'tapones',0],SB:[-.0074,.02,.02,'robos + tapones',0]};
const DKT={'Total Points':'P','Total Rebounds':'R','Total Assists':'A','Total 3-Point Field Goals':'T','Total Points, Rebounds, and Assists':'S','Total Points and Rebounds':'PR','Total Points and Assists':'PA','Total Assists and Rebounds':'RA','Total Steals':'ST','Total Blocks':'BL','Total Steals and Blocks':'SB'};
const BET=[[/^Total de Puntos, Rebotes y Asistencias \[/,'S'],[/^Total de Puntos y Rebotes \[/i,'PR'],[/^Total de puntos y asistencias \[/i,'PA'],[/^Total de Rebotes y asistencias \[/i,'RA'],[/^Total de robos y bloqueos \[/i,'SB'],[/^Total de Puntos \[/,'P'],[/^Total de rebotes \[/i,'R'],[/^Asistencias totales \[/i,'A'],[/^Total de Tiros de tres puntos anotados \[/i,'T'],[/^Robos totales \[/i,'ST'],[/^Total de bloqueos \[/i,'BL']];
const ESC={'Puntos':'P','Rebotes':'R','Asistencias':'A','Tiros de tres puntos anotados':'T','Puntos+Rebotes+Asistencias':'S','Rebotes+Asistencias':'RA'};
const colas=(mu,phi,kap,n)=>{ const v=mu*(1+kap+phi*mu), r=mu*mu/(v-mu), p=r/(r+mu); let f=Math.pow(p,r), c=f; const o=[1,1-c]; for(let k=1;k<n;k++){ f*=(k-1+r)/k*(1-p); c+=f; o.push(1-c); } return o; };
const media=(K,p,phi,kap)=>{ let a=.05,b=K*3+3; for(let i=0;i<30;i++){ const m=(a+b)/2; if(colas(m,phi,kap,K+1)[K]<p) a=m; else b=m; } return (a+b)/2; };
// probabilidad justa de k o más, según la línea de DraftKings (L, cuota Más, cuota Menos)
const justa=(s,L,o,u,k)=>{ const [cor,kap,phi,,tr]=PAR[s], p=lim(nv(o,u)+cor,.03,.97), K=Math.floor(L)+1; if(k===K) return p; if(!tr||k<1) return null; const w=colas(media(K,p,phi,kap),phi,kap,Math.max(K,k)+2); return w[k]; };
const nk=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z ]/g,'').replace(/ (jr|sr|ii|iii|iv)$/,'').replace(/ /g,'');
const eq=s=>nk(s).replace('losangelesclippers','laclippers');
const num=x=>{ if(x==null) return null; const s=String(x).replace(/^[ou+]/i,''); if(/^(even|pk)$/i.test(s)) return 0; const v=parseFloat(s); return isNaN(v)?null:v; };
const ig=async u=>{ let e; for(let i=0;i<3;i++){ try{ const r=await fetch(u); if(r.ok) return await r.json(); if(r.status===404) return null; e='HTTP '+r.status; }catch(x){ e=x; } await new Promise(z=>setTimeout(z,500*(i+1))); } throw e; };
const api=(u,b)=>ig('/api'+u+'?'+(b?'bt='+b+'&':'')+'req=la,s,stnf,c,mb');
const sel=m=>(m.selections||[]).length?m.selections:((m.tableLayout||{}).rows||[]).flatMap(r=>(r.groupSelections||[]).flatMap(g=>g.selections||[]));
const EV='https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba/events/', SI='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/';
// línea de partido de DraftKings en un momento (open, current, close) y diferencia y total de puntos que implica
const lee=(it,m)=>{ const H=it.homeTeamOdds||{}, A=it.awayTeamOdds||{}, q=(t,k,f)=>{ const z=((t[m]||{})[k])||{}; return z[f||'decimal']; }, v={sp:num(q(H,'pointSpread','american')),sh:q(H,'spread'),sa:q(A,'spread'),mh:q(H,'moneyLine'),ma:q(A,'moneyLine'),L:num((((it[m]||{}).total)||{}).american),ov:((it[m]||{}).over||{}).decimal,un:((it[m]||{}).under||{}).decimal}; return Object.values(v).some(z=>z==null)?null:v; };
const mm=z=>-z.sp+13*inv(lim(nv(z.sh,z.sa),.1,.9)), mt=z=>z.L+18*inv(lim(nv(z.ov,z.un),.1,.9)), oferta=p=>p<.5?.013:p<.6?.010:.004;
const jugDK=pb=>{ const T={}, R={}; for(const i of pb.items){ const s=DKT[(i.type||{}).name], a=i.athlete&&(i.athlete.$ref.match(/\/(\d+)\?/)||[])[1]; if(s&&a) (T[a+'|'+s]=T[a+'|'+s]||[]).push(i); }
  for(const k in T){ const z=T[k]; if(z.length!==2) continue; const v=z.map(i=>[num(((i.odds||{}).total||{}).value),+(((i.odds||{}).decimal||{}).value),num(((i.odds||{}).total||{}).open),+(((i.odds||{}).decimal||{}).open)]); if(v[0][0]==null||v[0][0]!==v[1][0]||v[0][0]===Math.round(v[0][0])||!v[0][1]||!v[1][1]) continue; const su=1/v[0][1]+1/v[1][1]; if(su<1.01||su>1.14) continue; R[k]={L:v[0][0],o:v[0][1],u:v[1][1],L0:v[0][2],o0:v[0][3],u0:v[1][3]}; } return R; };
window.__nbaT={justa,colas,media,N,inv,nv,PAR};

window.__nbaMotor=async function(o){
  o=Object.assign({jug:true,min:1.22,max:2.00,ev:.03,porPartido:3,lista:'/sport/basquetbol/ee-uu/nba/441g/'},o||{});
  const [Y,M,D]=o.desde.split('-').map(Number), t0=Date.UTC(Y,M-1,D,5), t1=t0+864e5, log=[], out=[], med={n:0,ev:0,c0:0,c3:0,jn:0,jev:0,j0:0,j3:0};
  const j=await api(o.lista), E=new Map(); (function w(x,d){ if(!x||typeof x!=='object'||d>9) return; if(x.id&&x.startTime&&x.url&&/ - /.test(x.name||'')) E.set(x.id,x); for(const k in x) w(x[k],d+1); })(j,0);
  const L=[...E.values()].filter(e=>e.startTime>=t0&&e.startTime<t1&&e.startTime>Date.now());
  const sb=await ig(SI+'scoreboard?dates='+o.desde.replace(/-/g,'')), DK=(sb.events||[]).map(e=>{ const c=e.competitions[0].competitors, h=c.find(x=>x.homeAway==='home').team, a=c.find(x=>x.homeAway==='away').team; return {id:e.id,h:h.displayName,a:a.displayName,hi:h.id,ai:a.id}; });
  const baja={}; try{ for(const t of (await ig(SI+'injuries')).injuries||[]) for(const i of t.injuries||[]) baja[nk((i.athlete||{}).displayName)]=i.status; }catch(e){ log.push('sin lista de bajas: '+e); }

  async function partido(e){
    const [home,away]=e.name.split(' - '), x=DK.find(d=>eq(d.h)===eq(home)&&eq(d.a)===eq(away)); if(!x){ log.push(e.name+': no está en ESPN'); return; }
    const od=await ig(EV+x.id+'/competitions/'+x.id+'/odds'), it=((od||{}).items||[]).find(i=>i.provider.id==='100'); if(!it){ log.push(e.name+': sin línea de DraftKings'); return; }
    const c0=(await api(e.url)).data, ms=c0.event.markets||[], of=((c0.marketOffersData||{}).marketOffers)||{};
    const c=lee(it,'current')||lee(it,'close'), ap=lee(it,'open'); if(!c){ log.push(e.name+': línea de DraftKings incompleta'); return; }
    const mu=mm(c), to=mt(c), mu0=ap?mm(ap):mu, to0=ap?mt(ap):to, ph=nv(c.mh,c.ma), C=[];
    const lima=new Date(e.startTime-5*36e5).toISOString();
    const pon=(fam,mercado,s,cu,p,mueve,misma,ref,extra)=>{ if(!(cu>1)||!(p>0)) return; const ev=p*cu-1, jg=fam==='JUGADOR'; if(cu<o.min||cu>o.max||p>=.97) return; med.n++; med.ev+=ev; med.c0+=ev>=0; med.c3+=ev>=o.ev; if(jg){ med.jn++; med.jev+=ev; med.j0+=ev>=0; med.j3+=ev>=o.ev; } C.push(Object.assign({fam,mercado,s,cu,p,ev,mueve,misma,ref},extra||{})); };
    // GANADOR con la oferta de 20 puntos de ventaja (suma lo medido en 3.140 partidos, por lo bajo)
    const g=ms.find(m=>m.name==='Ganador'); if(g){ const v20=(of[g.id]||[]).some(z=>/20 puntos/i.test(z.text||'')); (g.selections||[]).slice(0,2).forEach((s,i)=>{ const p=i?1-ph:ph, ex=v20?oferta(p):0; pon('LADO','Ganador','Gana '+(i?away:home)+(v20?' (o va 20 arriba)':''),s.price,p+ex,(i?-1:1)*(mu-mu0),true,'DraftKings '+(i?c.ma:c.mh)+(v20?' · la oferta de 20 puntos suma '+(100*ex).toFixed(1):''),{eq:i?'a':'h',x:v=>v.d>0}); }); }
    for(const m of ms){
      if(m.name==='Hándicap') for(const s of sel(m)){ const loc=s.name.indexOf(home)===0, h=+s.handicap; if(isNaN(h)||h===Math.round(h)) continue; const p=loc?1-N((-h-mu)/13):N((h-mu)/13); pon('LADO','Hándicap asiático',(loc?home:away)+' '+(h>0?'+':'')+h,s.price,p,(loc?1:-1)*(mu-mu0),h===(loc?c.sp:-c.sp),'DraftKings '+home+' '+(c.sp>0?'+':'')+c.sp+' ('+c.sh+'/'+c.sa+')',{eq:loc?'h':'a',x:v=>v.d+h>0}); }
      const eT=m.name==='Total de Puntos'?[to,18,'',to-to0]:m.name==='Total de Puntos '+home?[(to+mu)/2,11.5,home+' ',(to-to0+mu-mu0)/2]:m.name==='Total de Puntos '+away?[(to-mu)/2,11.5,away+' ',(to-to0-mu+mu0)/2]:null;
      if(eT&&m.tableLayout) for(const s of sel(m)){ const h=+s.handicap, mas=/^M[aá]s/i.test(s.name); if(isNaN(h)||h===Math.round(h)) continue; const p=mas?1-N((h-eT[0])/eT[1]):N((h-eT[0])/eT[1]); pon('TOTAL','Otro',eT[2]+(mas?'Más de ':'Menos de ')+h+' puntos'+(eT[2]?'':' totales'),s.price,p,(mas?1:-1)*eT[3],!eT[2]&&h===c.L,'DraftKings total '+c.L+' ('+c.ov+'/'+c.un+')'+(eT[2]?', '+home+' '+(c.sp>0?'+':'')+c.sp:''),{eq:eT[2]?(eT[2]===home+' '?'h':'a'):'t',x:v=>{ const k=eT[2]?v.f:v.f+v.c; return mas?k>h:k<h; }}); }
    }
    // JUGADORES
    let dkn=0; if(o.jug){ const pb=await ig(EV+x.id+'/competitions/'+x.id+'/odds/100/propBets?limit=1000'); if(!pb) log.push(e.name+': DraftKings aún sin jugadores'); else {
      const nom={}; await Promise.all([x.hi,x.ai].map(async t=>{ for(const a of (await ig(SI+'teams/'+t+'/roster')).athletes||[]) nom[a.id]=a.displayName; }));
      const J=jugDK(pb), R={}; for(const k in J){ const [a,s]=k.split('|'); if(nom[a]){ R[nk(nom[a])+'|'+s]=Object.assign({id:a},J[k]); dkn++; } }
      const c1=(await api(e.url,1)).data.event.markets||[], une=(nombre,s,k,cu,mas)=>{ const r=R[nk(nombre)+'|'+s]; if(!r) return; const pm=justa(s,r.L,r.o,r.u,k); if(pm==null) return; const K0=r.L0!=null?Math.floor(r.L0)+1:null, p0=K0&&r.o0&&r.u0?justa(s,r.L0,r.o0,r.u0,k):null;
        pon('JUGADOR','Otro',nombre+' '+(mas?'Más de ':'Menos de ')+(k-.5)+' '+PAR[s][3],cu,mas?pm:1-pm,p0==null?0:(mas?1:-1)*(pm-p0),k===Math.floor(r.L)+1,'DraftKings '+r.L+' ('+r.o+'/'+r.u+')'+(r.L0!=null&&r.L0!==r.L?', abrió en '+r.L0:''),{jug:nombre,id:r.id,st:s,k,mas}); };
      for(const m of c1){ const z=BET.find(b=>b[0].test(m.name)), t=(m.tableLayout||{}).title, es=!z&&ESC[t]; if(!z&&!es) continue; for(const f of (m.tableLayout||{}).rows||[]) for(const s of (f.groupSelections||[]).flatMap(g=>g.selections||[])){ if(!s.price) continue; if(es){ const k=parseInt(s.name); if(k) une(f.title,es,k,s.price,true); } else { const h=+s.handicap; if(h!==Math.round(h)) une(f.title,z[1],Math.floor(h)+1,s.price,/^M[aá]s/i.test(s.name)); } } }
    } }
    // elección: hasta porPartido, una por jugador y una por familia de partido
    const usa=new Set(), pick=[], ok=z=>!usa.has(z.jug||z.fam)&&!(z.jug&&/^(out|doubtful)$/i.test(baja[nk(z.jug)]||'')), mete=(z,via)=>{ z.via=via; usa.add(z.jug||z.fam); pick.push(z); };
    const pr=C.filter(z=>z.ev>=o.ev&&z.cu>=1.4).sort((a,b)=>b.ev-a.ev), se=C.filter(z=>z.ev>=0&&z.p>=.72&&z.cu<=1.55).sort((a,b)=>b.ev-a.ev);
    for(const z of se){ if(pick.length>=1) break; if(ok(z)) mete(z,'SEGURO'); }
    for(const z of pr){ if(pick.length>=o.porPartido) break; if(ok(z)) mete(z,'PRECIO'); }
    if(!pick.length){ const z=C.filter(y=>y.ev>=-.02&&ok(y)).sort((a,b)=>b.ev-a.ev)[0]; if(z) mete(z,'MEJOR PRECIO'); }
    for(const z of pick){
      const F=[['precio',z.ev>=o.ev],['misma línea que DraftKings',z.misma],['la línea no va en contra',z.mueve>=-(z.jug?.01:.3)]], n=[];
      if(z.jug){ try{ const gl=await ig('https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/'+z.id+'/gamelog?season='+(M>=8?Y+1:Y)), S={}; for(const t of gl.seasonTypes||[]) if(/Regular|Postseason/i.test(t.displayName)) for(const k of t.categories||[]) for(const v of k.events||[]) S[v.eventId]=v.stats;
          const gs=Object.keys(S).map(k=>[((gl.events||{})[k]||{}).gameDate||'',S[k]]).sort((a,b)=>a[0]<b[0]?1:-1).map(v=>v[1]).filter(v=>+v[0]>0), i=gl.names, g=(v,k)=>v[i.indexOf(k)], val=v=>{ const p=+g(v,'points'),r=+g(v,'totalRebounds'),a=+g(v,'assists'),t=parseInt(g(v,'threePointFieldGoalsMade-threePointFieldGoalsAttempted')),s=+g(v,'steals'),b=+g(v,'blocks'); return {P:p,R:r,A:a,T:t,S:p+r+a,PR:p+r,PA:p+a,RA:r+a,ST:s,BL:b,SB:s+b}[z.st]; };
          const da=v=>z.mas?val(v)>=z.k:val(v)<z.k, u=gs.slice(0,10), h=u.filter(da).length, tt=gs.filter(da).length, mi=u.map(v=>+v[0]), me=mi.reduce((a,b)=>a+b,0)/Math.max(1,mi.length), sd=Math.sqrt(mi.reduce((a,b)=>a+(b-me)**2,0)/Math.max(1,mi.length));
          F.push(['últimos 10',u.length>=8&&h/u.length>=1/z.cu-.03],['temporada',gs.length>=10&&tt/gs.length>=1/z.cu-.03],['minutos estables',me>=20&&sd<=7]); n.push('últimos '+u.length+': '+h+' · temporada '+tt+' de '+gs.length+' · minutos '+me.toFixed(0)+' ±'+sd.toFixed(0)); z.h=h; z.u=u.length; }catch(x){ log.push(z.jug+': sin historial '+x); }
        const b=baja[nk(z.jug)]; F.push(['sin duda médica',!b],['sin riesgo de paliza',!z.mas||Math.abs(c.sp)<10]); if(b) n.push('estado: '+b); }
      if(z.x){ try{ const [mi,ri]=z.eq==='a'?[x.ai,x.hi]:[x.hi,x.ai], G=async(t,vu)=>((await ig(SI+'teams/'+t+'/schedule')).events||[]).map(q=>{ const k=q.competitions[0], a=k.competitors.find(w=>w.id===t), b=k.competitors.find(w=>w.id!==t); if(!((k.status||{}).type||{}).completed||!a.score||!b.score) return null; const f=a.score.value, c=b.score.value; return vu?{f:c,c:f,d:c-f,q:q.date}:{f,c,d:f-c,q:q.date}; }).filter(Boolean).slice(-10), A=await G(mi,false), B=await G(ri,z.eq!=='t'), na=A.filter(z.x).length, nb=B.filter(z.x).length, ba=1/z.cu-.03, un=z.eq==='a'?away:home, ot=z.eq==='a'?home:away;
          F.push(['últimos 10 de '+un,A.length>=8&&na/A.length>=ba],['últimos 10 de '+ot,B.length>=8&&nb/B.length>=ba]); if(A.length&&z.fam==='LADO') F.push(['sin partido ayer',e.startTime-Date.parse(A[A.length-1].q)>30*36e5]); n.push('se dio en '+na+' de los últimos '+A.length+' de '+un+' y en '+nb+' de '+B.length+' de '+ot); z.txt=' Se dio en '+na+' de los últimos '+A.length+' partidos de '+un+' y en '+nb+' de los de '+ot+'.'; }catch(q){ log.push(e.name+': sin historial de equipos '+q); } }
      const a=F.filter(f=>f[1]).length, no=F.filter(f=>!f[1]).map(f=>f[0]), P=(100*z.p).toFixed(1), eqb=(100/z.cu).toFixed(1); if(z.ev>=.15) log.push('ventaja muy grande, comprobar que Betano no tenga otra línea o una baja de última hora: '+z.s+' @'+z.cu);
      out.push({via:z.via,fam:z.fam,fecha:lima.slice(0,10),hora:lima.slice(11,16),partido:home+' vs '+away,mercado:z.mercado,sel:z.s,cuota:z.cu,prob:+P,ev:+(100*z.ev).toFixed(1),minima:+(1/z.p).toFixed(2),fac:a+'/'+F.length,url:e.url,espn:x.id,
        arg:'SOMBRA NBA v5 · familia '+z.fam+' · vía '+z.via+' · factores '+a+'/'+F.length+(no.length?' (falta: '+no.join(', ')+')':'')+' · justa '+P+' % (hace falta '+eqb+') · ventaja '+(100*z.ev).toFixed(1)+' % · '+z.ref+(n.length?' · '+n.join(' · '):''),
        porque:'Según el precio de la casa que mejor calcula la NBA, esta línea se da '+P+' de cada 100 veces, y con esta cuota hacen falta '+eqb+'.'+(z.h!=null?' El jugador la cumplió en '+z.h+' de sus últimos '+z.u+' partidos.':z.txt||'')+(z.ev<0?' Aquí no hay ventaja: es la línea que menos pierde del partido.':'')+' El riesgo: '+(z.jug?(z.mas?'faltas tempranas o una paliza que lo siente en el banco.':'más minutos de lo normal o una prórroga.'):z.fam==='TOTAL'?'una prórroga o una noche rara de tiros.':'una baja de última hora.')}); }
    log.push(e.name+': líneas '+C.length+', jugadores en DraftKings '+dkn);
  }
  let k=0; await Promise.all([0,1,2].map(async()=>{ while(k<L.length){ const e=L[k++]; try{ await partido(e); }catch(x){ log.push(e.name+': ERR '+x); } } }));
  out.sort((a,b)=>a.fecha+a.hora<b.fecha+b.hora?-1:a.fecha+a.hora>b.fecha+b.hora?1:b.ev-a.ev); window.__nbaJ=out; window.__nbaMed=med; const pc=(a,b)=>b?(100*a/b).toFixed(1)+' %':'-', V={}; out.forEach(z=>V[z.via]=(V[z.via]||0)+1);
  return ['NBA v5 | '+o.desde+' | partidos '+L.length+' | líneas comparadas '+med.n+' (ventaja media '+pc(med.ev,med.n)+', a favor '+med.c0+', con 3 % o más '+med.c3+') | jugadores '+med.jn+' (media '+pc(med.jev,med.jn)+', a favor '+med.j0+', con 3 % o más '+med.j3+') | elegidas '+out.length+' '+JSON.stringify(V)]
    .concat(out.map(z=>['NBA',z.fecha+' '+z.hora,z.partido,z.mercado,z.sel,'@'+z.cuota,'P '+z.prob,'mínima '+z.minima,'ESPN '+z.espn,'ARG: '+z.arg,'PORQUE: '+z.porque].join(' | '))).concat(['AVISOS: '+log.join(' ; ')]).join('\n');
};

/* LIQUIDAR filas "SOMBRA NBA v5": window.__nbaLiquidar([{espn:'401910229',sel:'Indiana Pacers +8.5',cuota:1.24},...]).then(x=>{window.__nbaL=x})
   Una línea por fila: Ganó / Perdió / Nulo / PENDIENTE / REVISAR, el dato real del acta de ESPN y el CLV contra el cierre de DraftKings (cuota x probabilidad justa del cierre − 1). */
window.__nbaLiquidar=async function(L){
  const P={}, uno=id=>P[id]=P[id]||(async()=>{ const [r,od,pb]=await Promise.all([ig(SI+'summary?event='+id),ig(EV+id+'/competitions/'+id+'/odds'),ig(EV+id+'/competitions/'+id+'/odds/100/propBets?limit=1000')]); return {r,it:((od||{}).items||[]).find(i=>i.provider.id==='100'),J:pb?jugDK(pb):{}}; })();
  const U={'puntos':v=>v.PTS,'rebotes':v=>v.REB,'asistencias':v=>v.AST,'triples':v=>parseInt(v['3PT']),'puntos + rebotes + asistencias':v=>+v.PTS+ +v.REB+ +v.AST,'puntos + rebotes':v=>+v.PTS+ +v.REB,'puntos + asistencias':v=>+v.PTS+ +v.AST,'rebotes + asistencias':v=>+v.REB+ +v.AST,'robos':v=>v.STL,'tapones':v=>v.BLK,'robos + tapones':v=>+v.STL+ +v.BLK};
  const una=async f=>{ const {r,it,J}=await uno(f.espn), k=r.header.competitions[0], st=k.status.type; if(/POSTPONED|CANCELED/.test(st.name)) return ['Nulo','partido aplazado o cancelado']; if(!st.completed) return ['PENDIENTE',st.description];
    const h=k.competitors.find(x=>x.homeAway==='home'), a=k.competitors.find(x=>x.homeAway==='away'), H=+h.score, A=+a.score, mar=h.team.displayName+' '+H+'-'+A+' '+a.team.displayName, c=it&&(lee(it,'close')||lee(it,'current')), clv=p=>p>0?' · CLV '+(100*(f.cuota*p-1)).toFixed(1)+' %':'', es=(n,t)=>eq(n)===eq(t.team.displayName), W=(b,d,p)=>[b?'Ganó':'Perdió',d+clv(p)]; let m;
    if((m=/^Gana (.+?)( \(o va 20 arriba\))?$/.exec(f.sel))){ const l=es(m[1],h); if(!l&&!es(m[1],a)) return ['REVISAR','equipo no encontrado']; const g=l?H>A:A>H, ma=Math.max(0,...(r.plays||[]).map(x=>(x.homeScore-x.awayScore)*(l?1:-1))), ant=!g&&!!m[2]&&ma>=20; let p=c?nv(c.mh,c.ma):0; if(p){ if(!l) p=1-p; if(m[2]) p+=oferta(p); } return W(g||ant,mar+(ant?' · ganó por pago anticipado: llegó a ir '+ma+' arriba':''),p); }
    if((m=/^(.+) ([+-]\d+(?:\.\d+)?)$/.exec(f.sel))){ const l=es(m[1],h), n=+m[2]; if(!l&&!es(m[1],a)) return ['REVISAR','equipo no encontrado']; const mu=c?mm(c):0; return W((l?H-A:A-H)+n>0,mar,c?(l?1-N((-n-mu)/13):N((n-mu)/13)):0); }
    if((m=/^(?:(.+) )?(M[aá]s|Menos) de (\d+(?:\.\d+)?) (.+)$/.exec(f.sel))){ const mas=/^M[aá]s/.test(m[2]), n=+m[3]; let v,p=0,d;
      const T=(x,mu,s)=>c?(mas?1-N((n-mu)/s):N((n-mu)/s)):0;
      if(/puntos totales/.test(m[4])&&!m[1]){ v=H+A; d=mar+', total '+v; p=c?T(0,mt(c),18):0; }
      else if(m[4]==='puntos'&&(es(m[1],h)||es(m[1],a))){ const l=es(m[1],h); v=l?H:A; d=mar; p=c?T(0,(mt(c)+(l?1:-1)*mm(c))/2,11.5):0; }
      else { let q=null,id; for(const t of (r.boxscore||{}).players||[]) for(const g of t.statistics||[]) for(const x of g.athletes||[]) if(nk(x.athlete.displayName)===nk(m[1])){ id=x.athlete.id; q=x.didNotPlay||!(x.stats||[]).length?0:Object.fromEntries(g.names.map((y,i)=>[y,x.stats[i]])); }
        if(q===null) return ['REVISAR','jugador no encontrado en el acta']; if(!q||!(parseInt(q.MIN)>0)) return ['Nulo','no jugó · '+mar]; if(!U[m[4]]) return ['REVISAR','estadística no reconocida']; v=+U[m[4]](q); if(isNaN(v)) return ['REVISAR','sin dato']; d=m[1]+': '+v+' '+m[4]+' en '+q.MIN+' min · '+mar;
        const s=Object.keys(PAR).find(y=>PAR[y][3]===m[4]), z=J[id+'|'+s]; if(z){ const y=justa(s,z.L,z.o,z.u,Math.floor(n)+1); if(y!=null) p=mas?y:1-y; } }
      return v===n?['Nulo',d]:W(mas?v>n:v<n,d,p); }
    return ['REVISAR','selección no reconocida']; };
  const out=[]; for(const f of L){ let z; try{ z=await una(f); }catch(x){ z=['REVISAR','ERR '+x]; } out.push(['LIQ',f.espn,f.sel,z[0],z[1]].join(' | ')); } return out.join('\n');
};
})();
