/* Mavline · Motor de NBA v5 "NBA v5" (30/12/2026). SOLO PRUEBAS: nada de esto se publica.
   Alejandro, 30/12: "lo más importante es que nuestras líneas se ganen"; hay miembros de todo el mundo y no todos usan la misma casa.
   Por eso PRIMERO EL ACIERTO: líneas que cualquier casa ofrece, con probabilidad alta y TODOS los factores cumplidos; la cuota de Betano es solo un ejemplo
   y cada pick lleva su cuota mínima, que vale en cualquier casa. No se cuenta ninguna oferta propia de Betano (20 puntos de ventaja).
   Probabilidad: precio de DraftKings en ESPN, sin comisión (si aún no salió, la línea principal de la casa). A eso se suma lo que añaden los factores, medido
   en 171.716 líneas de jugador de 2023-24, 2025-26 y 2026-27: con los cuatro cumplidos la línea se dio 82 de cada 100 (el precio decía 79,5); con dos o menos, 77-78.
   Factores de jugador: últimos 10, temporada, minutos estables (24 o más, desviación hasta 6), sin riesgo de paliza (solo a Más), sin duda médica, la línea no va en contra.
   Vías: ACIERTO (el filtro de siempre, sin bajarlo: probabilidad 72 % o más, cuota 1.22-1.60, todos los factores, costo máximo 5 %, y 8 % en jugador porque Betano los cobra más caros; hasta 2 jugadores y 1 línea de partido) ·
   PRECIO (ventaja de 3 % o más y probabilidad de 60 % o más; una por partido; se mide aparte porque depende de la casa).
   31/12 (Alejandro: "que no bajes el filtro… que simplemente coloques una categoría… Así tenemos más variedad"; "a largo plazo también es muy bueno el tema de las cuotas altas"):
   VARIEDAD (mismas reglas de ACIERTO, pero le faltan uno o dos factores y tiene 75 % o más; nunca con duda médica ni con la línea en contra; hasta 2 por partido) ·
   CUOTA ALTA (cuota 1.80-2.50, dos motivos, hasta una de cada uno por partido):
     REBOTES = Menos de rebotes con todos los factores. En 6.143 líneas de cuatro temporadas (2022-23 comprobada a ciegas) se dio 51,2 de cada 100 y el precio decía 46,9. Se suman 3,5 puntos y solo entra si aun así compensa.
     PRECIO = la casa paga 3 % o más sobre el precio justo (simulado en 2025-27: 50-54 % de acierto y +11 a +14 %).
   Fuera por perder en todas las pruebas: no favoritos a ciegas, dobles-dobles, triples-dobles y escalones de cuota 3.50 o más. Detalle: research_notes/NBA cuotas altas 31-12.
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
// el Más lejos de la línea principal sale menos de lo que dice la fórmula (343.000 líneas): se baja la probabilidad de los escalones altos
const cola=p=>{ const T=[[0,.84],[.16,.88],[.24,.92],[.32,.95],[.40,.98],[.5,1]]; if(p>=.5) return p; let i=1; while(T[i][0]<p) i++; const [a,x]=T[i-1],[b,y]=T[i]; return p*(x+(y-x)*(p-a)/(b-a)); };
window.__nbaT={justa,cola,colas,media,N,inv,nv,PAR};

const BONO={1:{4:.015,2:-.01},'-1':{4:.025,2:0}};   // lo que suman o restan los factores (Más / Menos), por lo bajo de lo medido
window.__nbaMotor=async function(o){
  o=Object.assign({jug:true,min:1.22,max:2.50,ev:.03,pAc:.72,cAc:1.60,evAc:-.05,evJ:-.08,pVa:.75,cAl:1.80,bRe:.035,lista:'/sport/basquetbol/ee-uu/nba/441g/'},o||{});
  const [Y,M,D]=o.desde.split('-').map(Number), t0=Date.UTC(Y,M-1,D,5), t1=t0+864e5, log=[], out=[], med={cj:0,aj:0,ag:0,n:0,ev:0,c0:0,c3:0,jn:0,jev:0,j0:0,j3:0,va:0,al:0,alR:0,alP:0};
  const j=await api(o.lista), E=new Map(); (function w(x,d){ if(!x||typeof x!=='object'||d>9) return; if(x.id&&x.startTime&&x.url&&/ - /.test(x.name||'')) E.set(x.id,x); for(const k in x) w(x[k],d+1); })(j,0);
  const L=[...E.values()].filter(e=>e.startTime>=t0&&e.startTime<t1&&e.startTime>Date.now());
  const sb=await ig(SI+'scoreboard?dates='+o.desde.replace(/-/g,'')), DK=(sb.events||[]).map(e=>{ const c=e.competitions[0].competitors, h=c.find(x=>x.homeAway==='home').team, a=c.find(x=>x.homeAway==='away').team; return {id:e.id,h:h.displayName,a:a.displayName,hi:h.id,ai:a.id}; });
  const baja={}; try{ for(const t of (await ig(SI+'injuries')).injuries||[]) for(const i of t.injuries||[]) baja[nk((i.athlete||{}).displayName)]=i.status; }catch(e){ log.push('sin lista de bajas: '+e); }

  async function partido(e){
    const [home,away]=e.name.split(' - '), x=DK.find(d=>eq(d.h)===eq(home)&&eq(d.a)===eq(away)); if(!x){ log.push(e.name+': no está en ESPN'); return; }
    const od=await ig(EV+x.id+'/competitions/'+x.id+'/odds'), it=((od||{}).items||[]).find(i=>i.provider.id==='100'); if(!it){ log.push(e.name+': sin línea de DraftKings'); return; }
    const c0=(await api(e.url)).data, ms=c0.event.markets||[];
    const c=lee(it,'current')||lee(it,'close'), ap=lee(it,'open'); if(!c){ log.push(e.name+': línea de DraftKings incompleta'); return; }
    const mu=mm(c), to=mt(c), mu0=ap?mm(ap):mu, to0=ap?mt(ap):to, ph=nv(c.mh,c.ma), C=[];
    const lima=new Date(e.startTime-5*36e5).toISOString();
    const pon=(fam,mercado,s,cu,p,mueve,misma,ref,extra)=>{ if(!(cu>1)||!(p>0)) return; const ev=p*cu-1, jg=fam==='JUGADOR'; if(cu<o.min||cu>o.max||p>=.97) return; if(jg&&cu>=o.cAl) med.al++; if(cu<=2){ med.n++; med.ev+=ev; med.c0+=ev>=0; med.c3+=ev>=o.ev; } if(jg&&cu<=2){ med.jn++; med.jev+=ev; med.j0+=ev>=0; med.j3+=ev>=o.ev; } C.push(Object.assign({fam,mercado,s,cu,p,ev,mueve,misma,ref},extra||{})); };
    const g=ms.find(m=>m.name==='Ganador'); if(g) (g.selections||[]).slice(0,2).forEach((s,i)=>pon('LADO','Ganador','Gana '+(i?away:home),s.price,i?1-ph:ph,(i?-1:1)*(mu-mu0),true,'DraftKings '+(i?c.ma:c.mh),{eq:i?'a':'h',x:v=>v.d>0}));
    for(const m of ms){
      if(m.name==='Hándicap') for(const s of sel(m)){ const loc=s.name.indexOf(home)===0, h=+s.handicap; if(isNaN(h)||h===Math.round(h)) continue; const p=loc?1-N((-h-mu)/13):N((h-mu)/13); pon('LADO','Hándicap asiático',(loc?home:away)+' '+(h>0?'+':'')+h,s.price,p,(loc?1:-1)*(mu-mu0),h===(loc?c.sp:-c.sp),'DraftKings '+home+' '+(c.sp>0?'+':'')+c.sp+' ('+c.sh+'/'+c.sa+')',{eq:loc?'h':'a',x:v=>v.d+h>0}); }
      const eT=m.name==='Total de Puntos'?[to,18,'',to-to0]:m.name==='Total de Puntos '+home?[(to+mu)/2,11.5,home+' ',(to-to0+mu-mu0)/2]:m.name==='Total de Puntos '+away?[(to-mu)/2,11.5,away+' ',(to-to0-mu+mu0)/2]:null;
      if(eT&&m.tableLayout) for(const s of sel(m)){ const h=+s.handicap, mas=/^M[aá]s/i.test(s.name); if(isNaN(h)||h===Math.round(h)) continue; const p=mas?1-N((h-eT[0])/eT[1]):N((h-eT[0])/eT[1]); pon('TOTAL','Otro',eT[2]+(mas?'Más de ':'Menos de ')+h+' puntos'+(eT[2]?'':' totales'),s.price,p,(mas?1:-1)*eT[3],!eT[2]&&h===c.L,'DraftKings total '+c.L+' ('+c.ov+'/'+c.un+')'+(eT[2]?', '+home+' '+(c.sp>0?'+':'')+c.sp:''),{eq:eT[2]?(eT[2]===home+' '?'h':'a'):'t',x:v=>{ const k=eT[2]?v.f:v.f+v.c; return mas?k>h:k<h; }}); }
    }
    // JUGADORES
    let dkn=0, cas=0; if(o.jug){ const pb=await ig(EV+x.id+'/competitions/'+x.id+'/odds/100/propBets?limit=1000'), nom={}, ids={}, R={};
      await Promise.all([x.hi,x.ai].map(async t=>{ for(const a of (await ig(SI+'teams/'+t+'/roster')).athletes||[]){ nom[a.id]=a.displayName; ids[nk(a.displayName)]=a.id; } }));
      if(pb){ const J=jugDK(pb); for(const k in J){ const [a,s]=k.split('|'); if(nom[a]){ R[nk(nom[a])+'|'+s]=Object.assign({id:a,f:'DraftKings'},J[k]); dkn++; } } } else log.push(e.name+': DraftKings aún sin jugadores, se usa la línea principal de la casa');
      const c1=(await api(e.url,1)).data.event.markets||[], F=[];
      for(const m of c1){ const z=BET.find(b=>b[0].test(m.name)), t=(m.tableLayout||{}).title, es=!z&&ESC[t]; if(!z&&!es) continue; for(const f of (m.tableLayout||{}).rows||[]){ const Q={}; for(const s of (f.groupSelections||[]).flatMap(g=>g.selections||[])){ if(!s.price) continue; if(es){ const k=parseInt(s.name); if(k) F.push([f.title,es,k,s.price,true]); } else { const h=+s.handicap, mas=/^M[aá]s/i.test(s.name); if(h!==Math.round(h)){ F.push([f.title,z[1],Math.floor(h)+1,s.price,mas]); (Q[h]=Q[h]||{})[mas?'o':'u']=s.price; } } }
          if(z){ const y=nk(f.title)+'|'+z[1], b=Object.keys(Q).filter(h=>Q[h].o&&Q[h].u).sort((a,b)=>Math.abs(1/Q[a].o-1/Q[a].u)-Math.abs(1/Q[b].o-1/Q[b].u))[0]; if(b!=null&&!R[y]&&ids[nk(f.title)]){ R[y]={id:ids[nk(f.title)],f:'línea principal',L:+b,o:Q[b].o,u:Q[b].u}; cas++; } } } }
      for(const [nombre,s,k,cu,mas] of F){ const r=R[nk(nombre)+'|'+s]; if(!r) continue; const aj=(v,L)=>v!=null&&mas&&k>Math.floor(L)+1?cola(v):v, pm=aj(justa(s,r.L,r.o,r.u,k),r.L); if(pm==null) continue; const p0=r.L0!=null&&r.o0&&r.u0?aj(justa(s,r.L0,r.o0,r.u0,k),r.L0):null;
        pon('JUGADOR','Otro',nombre+' '+(mas?'Más de ':'Menos de ')+(k-.5)+' '+PAR[s][3],cu,mas?pm:1-pm,p0==null?0:(mas?1:-1)*(pm-p0),k===Math.floor(r.L)+1,r.f+' '+r.L+' ('+r.o+'/'+r.u+')'+(r.L0!=null&&r.L0!==r.L?', abrió en '+r.L0:''),{jug:nombre,id:r.id,st:s,k,mas,dk:r.f==='DraftKings'}); }
    }
    // factores de cada candidata: z.F = [nombre, sí/no], z.q = probabilidad con lo que suman los factores
    const GL={}, hist=id=>GL[id]=GL[id]||(async()=>{ const gl=await ig('https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/'+id+'/gamelog?season='+(M>=8?Y+1:Y)), S={}; for(const t of gl.seasonTypes||[]) if(/Regular|Postseason/i.test(t.displayName)) for(const k of t.categories||[]) for(const v of k.events||[]) S[v.eventId]=v.stats;
      const i=gl.names, g=(v,k)=>v[i.indexOf(k)]; return Object.keys(S).map(k=>[((gl.events||{})[k]||{}).gameDate||'',S[k]]).sort((a,b)=>a[0]<b[0]?1:-1).map(v=>v[1]).filter(v=>+v[0]>0).map(v=>{ const p=+g(v,'points'),r=+g(v,'totalRebounds'),a=+g(v,'assists'),t=parseInt(g(v,'threePointFieldGoalsMade-threePointFieldGoalsAttempted')),s=+g(v,'steals'),b=+g(v,'blocks'); return {min:+v[0],P:p,R:r,A:a,T:t,S:p+r+a,PR:p+r,PA:p+a,RA:r+a,ST:s,BL:b,SB:s+b}; }); })();
    const EQ={}, cal=t=>EQ[t]=EQ[t]||(async()=>((await ig(SI+'teams/'+t+'/schedule')).events||[]).map(q=>{ const k=q.competitions[0], a=k.competitors.find(w=>w.id===t), b=k.competitors.find(w=>w.id!==t); if(!((k.status||{}).type||{}).completed||!a.score||!b.score) return null; const f=a.score.value, c=b.score.value; return {f,c,d:f-c,q:q.date}; }).filter(Boolean).slice(-10))();
    const reb=z=>z.st==='R'&&!z.mas&&z.p>=.40&&z.p<=.56, tiene=(z,n)=>(z.F.find(f=>f[0]===n)||[0,true])[1];
    const evalua=async z=>{ if(z.F) return z; const F=z.F=[], n=z.n=[];
      if(z.jug){ const gs=await hist(z.id), da=v=>z.mas?v[z.st]>=z.k:v[z.st]<z.k, u=gs.slice(0,10), h=u.filter(da).length, tt=gs.filter(da).length, me=u.reduce((a,b)=>a+b.min,0)/Math.max(1,u.length), sd=Math.sqrt(u.reduce((a,b)=>a+(b.min-me)**2,0)/Math.max(1,u.length)), b=baja[nk(z.jug)];
        F.push(['últimos 10',u.length>=10&&h>=Math.round(10*z.p)],['temporada',gs.length>=10&&tt/gs.length>=z.p-.02],['minutos estables',me>=24&&sd<=6],['sin riesgo de paliza',!z.mas||Math.abs(c.sp)<10]);
        const a=F.filter(f=>f[1]).length, bo=BONO[z.mas?1:-1]; z.ts=gs.length?tt/gs.length:0; z.q=lim(z.p+(z.p<.58?(a===4&&reb(z)?o.bRe:0):z.st==='T'?-.01:PAR[z.st][4]?(a===4?bo[4]:a<=2?bo[2]:0):0),.02,.95)   /* los triples no mejoran con los factores; por debajo de 58 % solo mejora el Menos de rebotes */; F.push(['sin duda médica',!b],['la línea no va en contra',z.mueve>=-.01]);
        n.push('últimos '+u.length+': '+h+' · temporada '+tt+' de '+gs.length+' · minutos '+me.toFixed(0)+' ±'+sd.toFixed(0)); if(b) n.push('estado: '+b); z.txt='La cumplió en '+h+' de sus últimos '+u.length+' partidos y en '+tt+' de '+gs.length+' de la temporada, con '+me.toFixed(0)+' minutos de media.'; }
      else { const [mi,ri]=z.eq==='a'?[x.ai,x.hi]:[x.hi,x.ai], A=await cal(mi), B=(await cal(ri)).map(v=>z.eq==='t'?v:{f:v.c,c:v.f,d:-v.d,q:v.q}), na=A.filter(z.x).length, nb=B.filter(z.x).length, un=z.eq==='a'?away:home, ot=z.eq==='a'?home:away; z.q=z.p;
        F.push(['últimos 10 de '+un,A.length>=10&&na>=7],['últimos 10 de '+ot,B.length>=10&&nb>=7],['la línea no va en contra',z.mueve>=-.5]); if(z.fam==='LADO'&&A.length) F.push(['sin partido ayer',e.startTime-Date.parse(A[A.length-1].q)>30*36e5]);
        n.push('se dio en '+na+' de los últimos '+A.length+' de '+un+' y en '+nb+' de '+B.length+' de '+ot); z.txt='Se dio en '+na+' de los últimos '+A.length+' partidos de '+un+' y en '+nb+' de los últimos '+B.length+' de '+ot+'.'; }
      z.a=F.filter(f=>f[1]).length; z.todo=z.a===F.length; z.ev=z.q*z.cu-1; return z; };
    const prueba=async l=>{ let k=0; await Promise.all([0,1,2,3,4].map(async()=>{ while(k<l.length){ const z=l[k++]; try{ await evalua(z); }catch(q){ z.todo=false; z.q=z.p; z.a=0; z.n=z.n||[]; log.push(z.s+': sin historial '+q); } } })); };
    const fuera=z=>z.jug&&/^(out|doubtful)$/i.test(baja[nk(z.jug)]||''), usa=new Set(), pick=[], ok=z=>!usa.has(z.jug||z.fam)&&!fuera(z), mete=(z,via)=>{ z.via=via; usa.add(z.jug||z.fam); pick.push(z); }, orden=(a,b)=>(b.q+b.ev)-(a.q+a.ev);
    // candidatas a ACIERTO: por jugador, sus 4 mejores; hasta 25 jugadores por partido
    const base=C.filter(z=>!fuera(z)&&z.p>=o.pAc-.025&&z.cu<=o.cAc&&z.p*z.cu-1>=(z.jug?o.evJ:o.evAc)-.03).sort((a,b)=>(b.p*b.cu+b.p)-(a.p*a.cu+a.p)), pj={}, cj=[], cp=[]; for(const z of base){ if(!z.jug){ if(cp.length<12) cp.push(z); continue; } if(!PAR[z.st][4]) continue; const v=pj[z.jug]=pj[z.jug]||[]; if(v.length<4&&(v.length||Object.keys(pj).length<=25)){ v.push(z); cj.push(z); } }
    await prueba(cj); await prueba(cp);
    const vale=z=>z.todo&&z.q>=o.pAc&&z.ev>=(z.jug?o.evJ:o.evAc), aj=cj.filter(vale).sort(orden), ag=cp.filter(vale).sort(orden); med.cj+=cj.length; med.aj+=new Set(aj.map(z=>z.jug)).size; med.ag+=ag.length;
    let st=null; for(const v of [z=>true,z=>z.st!==st,z=>true]){ if(pick.length>=2) break; const z=aj.find(y=>ok(y)&&v(y)); if(z){ mete(z,'ACIERTO'); st=z.st; } }   // el segundo, de otra estadística si se puede
    { const z=ag.find(ok); if(z) mete(z,'ACIERTO'); }
    // CUOTA ALTA: solo jugadores; REBOTES (todos los factores y compensa con lo medido) y PRECIO (3 % o más sobre el justo)
    const alt=C.filter(z=>z.jug&&PAR[z.st][4]&&z.cu>=o.cAl&&!fuera(z)), aR=alt.filter(z=>reb(z)&&(z.p+o.bRe)*z.cu>=1), aP=alt.filter(z=>z.dk&&z.ev>=o.ev).sort((a,b)=>b.ev-a.ev).slice(0,8); await prueba([...new Set([...aR,...aP])]);
    const vR=aR.filter(z=>z.todo&&z.q*z.cu>=1).sort((a,b)=>b.ev-a.ev), vP=aP.filter(z=>z.F&&z.ts>=z.p-.10&&tiene(z,'sin duda médica')&&tiene(z,'la línea no va en contra')); med.alR+=vR.length; med.alP+=vP.length;
    for(const [v,mo] of [[vR,'REBOTES'],[vP,'PRECIO']]){ const z=v.find(ok); if(z){ z.mo=mo; mete(z,'CUOTA ALTA'); } }
    // VARIEDAD: lo que casi pasa el filtro (falta uno o dos factores), con su propia etiqueta
    const casi=z=>!z.todo&&z.F&&z.F.length-z.a<=(z.jug?2:1)&&z.q>=o.pVa&&z.ev>=(z.jug?o.evJ:o.evAc)&&tiene(z,'sin duda médica')&&tiene(z,'la línea no va en contra'), va=cj.concat(cp).filter(casi).sort(orden); med.va+=new Set(va.map(z=>z.jug||z.s)).size;
    for(let i=0;i<2;i++){ const z=va.find(y=>ok(y)&&(!i||y.fam!==pick[pick.length-1].fam||y.st!==pick[pick.length-1].st))||va.find(ok); if(z) mete(z,'VARIEDAD'); }
    const pr=C.filter(z=>z.cu<=2&&z.dk!==false&&z.p*z.cu-1>=o.ev&&z.p>=.60&&ok(z)).sort((a,b)=>b.p*b.cu-a.p*a.cu).slice(0,1); await prueba(pr); if(pr[0]) mete(pr[0],'PRECIO');
    for(const z of pick){ const F=z.F, a=z.a, no=F.filter(f=>!f[1]).map(f=>f[0]), P=(100*z.q).toFixed(1), eqb=(100/z.cu).toFixed(1), mi=Math.ceil(100/z.q)/100; if(z.p*z.cu-1>=.15) log.push('ventaja muy grande, comprobar que Betano no tenga otra línea o una baja de última hora: '+z.s+' @'+z.cu);
      out.push({via:z.via,fam:z.fam,fecha:lima.slice(0,10),hora:lima.slice(11,16),partido:home+' vs '+away,mercado:z.mercado,sel:z.s,cuota:z.cu,prob:+P,ev:+(100*z.ev).toFixed(1),minima:mi,fac:a+'/'+F.length,url:e.url,espn:x.id,
        arg:'SOMBRA NBA v5 · familia '+z.fam+' · vía '+z.via+(z.mo?' · motivo '+z.mo:'')+' · factores '+a+'/'+F.length+(no.length?' (falta: '+no.join(', ')+')':'')+' · probabilidad '+P+' % (precio solo '+(100*z.p).toFixed(1)+'; la cuota pide '+eqb+') · '+z.ref+' · '+z.n.join(' · '),
        porque:z.txt+(z.via==='CUOTA ALTA'?' Es de cuota alta: se da cerca de la mitad de las veces, pero cada acierto paga más.':z.via==='VARIEDAD'?' Es de variedad: no cumple '+(no.length>1?'estos factores: ':'este factor: ')+no.join(' y ')+'.':'')+' Probabilidad: '+Math.round(100*z.q)+' de cada 100. Compensa en cualquier casa desde cuota '+mi.toFixed(2)+'. El riesgo: '+(z.jug?(z.mas?'faltas tempranas o una noche floja de tiro.':'más minutos de lo normal o una prórroga.'):z.fam==='TOTAL'?'una prórroga o una noche rara de tiros.':'una baja de última hora.')}); }
    if(!pick.length) log.push(e.name+': ninguna línea cumple todos los factores');
    log.push(e.name+': líneas '+C.length+', de jugador con DraftKings '+dkn+' y con la casa '+cas);
  }
  let k=0; await Promise.all([0,1,2].map(async()=>{ while(k<L.length){ const e=L[k++]; try{ await partido(e); }catch(x){ log.push(e.name+': ERR '+x); } } }));
  out.sort((a,b)=>a.fecha+a.hora<b.fecha+b.hora?-1:a.fecha+a.hora>b.fecha+b.hora?1:b.ev-a.ev); window.__nbaJ=out; window.__nbaMed=med; const pc=(a,b)=>b?(100*a/b).toFixed(1)+' %':'-', V={}; out.forEach(z=>V[z.via]=(V[z.via]||0)+1);
  return ['NBA v5 | '+o.desde+' | partidos '+L.length+' | líneas comparadas '+med.n+' (ventaja media '+pc(med.ev,med.n)+', a favor '+med.c0+', con 3 % o más '+med.c3+') | jugadores '+med.jn+' (media '+pc(med.jev,med.jn)+', a favor '+med.j0+', con 3 % o más '+med.j3+') | con todos los factores: '+med.aj+' jugadores (de '+med.cj+' líneas miradas) y '+med.ag+' líneas de partido | variedad '+med.va+' | cuota alta: '+med.al+' líneas miradas, '+med.alR+' de rebotes y '+med.alP+' por precio | elegidas '+out.length+' '+JSON.stringify(V)]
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
