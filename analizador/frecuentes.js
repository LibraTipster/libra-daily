/* Mavline · Motor de líneas frecuentes v1 "FRECUENTES v1" (30/12/2026, A26; OK de Alejandro). SOLO PRUEBAS: nada de esto se publica.
   Busca en Betano las líneas que se dan mucho según el historial y se queda con ellas solo si la cuota paga lo que hace falta ("conviene desde").
   Seis modelos:
     ALTURA PERÚ        gana el local de altura (cuota 1.40-2.00) contra visita de costa o selva que no es Alianza Lima, Universitario ni Cristal. 75 % de 258.
     FAVORITO EN CASA   gana el favorito local a 1.22-1.50 en Grecia (77,5 % de 768) y LaLiga (75,0 % de 1.013).
     LÍNEA DE LIGA      córners, tarjetas y gol en el 1.er tiempo. La probabilidad cambia según quién juega (ventaja de un equipo sobre el otro y goles
                        esperados, sacados de las cuotas) y según cómo va la liga esta temporada. Ajuste con 2021-24, comprobado con 2024-26.
     CLÁSICOS           Más de X tarjetas en los clásicos de LaLiga, Portugal, Turquía y Países Bajos (2021-26, mezclado con la media de su liga).
     GRAND SLAM         sets, primer set y tie-break según lo favorito que es el favorito. 2013-26; se usa la peor de las dos mitades.
     NBA PUNTOS EXTRA   el no favorito con 6, 8, 10 o 12 puntos más que su línea. Se exige la cuota de las dos últimas temporadas medidas.
   LÍNEA DE LIGA pide además que se dé el 70 % o más con esos dos equipos.
   Una línea por partido y modelo: la más probable de las que pagan lo suficiente, entre 1.22 y 2.00.
   P = la cuota sin comisión, movida un 15 % hacia la frecuencia (igual que A25). "se da" es la frecuencia del historial.
   Detalle y pruebas: research_notes/Lineas frecuentes 30-12/pruebas (linea_segun_partido.py, candidatas_futbol.py, altura_cuotas_limpias.py, tenis_lineas.py, nba_puntos_extra.py).
   Uso (pestaña de betano.pe): eval(localStorage.getItem('freccode')); window.__frec=null;
     window.__frecuentes({desde:'AAAA-MM-DD', dias:2}).then(x=>{window.__frec=x}).catch(e=>{window.__frec='ERR '+e}); 'started'
   Se lee window.__frec (texto) al minuto; window.__frecJ trae la lista. No escribe nada. */
(function(){
const plano=j=>{ try{ for(const m of j.data.event.markets||[]) if(!(m.selections||[]).length&&m.tableLayout) m.selections=(m.tableLayout.rows||[]).flatMap(r=>(r.groupSelections||[]).flatMap(g=>g.selections||[])); }catch(e){} return j; };
const api=async u=>{ let er; for(let i=0;i<3;i++){ try{ const r=await fetch('/api'+u+'?req=la,s,stnf,c,mb,mbl'); if(r.ok) return plano(await r.json()); er='HTTP '+r.status; }catch(e){ er=e; } await new Promise(z=>setTimeout(z,600*(i+1))); } throw er; };
const nm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const LG=p=>Math.log(p/(1-p)), SG=x=>1/(1+Math.exp(-x));
const pc=(j,f)=>SG(LG(j)+.15*(LG(f)-LG(j)));
const FUT={ // liga: [ruta en Betano, nombre]
  PE:['/sport/futbol/peru/liga1/17079/','Liga 1 Perú'], G1:['/sport/futbol/grecia/super-league-1/1636/','Super League Grecia'], SP1:['/sport/futbol/espana/laliga/5/','LaLiga'], SP2:['/sport/futbol/espana/segunda-division/10000/','LaLiga 2'],
  E0:['/sport/futbol/inglaterra/premier-league/1/','Premier League'], E1:['/sport/futbol/inglaterra/championship/2/','Championship'], I1:['/sport/futbol/italia/serie-a/1635/','Serie A'], D1:['/sport/futbol/alemania/bundesliga/216/','Bundesliga'],
  N1:['/sport/futbol/paises-bajos/eredivisie/17067/','Eredivisie'], P1:['/sport/futbol/portugal/primeira-liga/17083/','Primeira Liga'], T1:['/sport/futbol/turquia/super-lig/17093/','Super Lig'], SC0:['/sport/futbol/escocia/premiership/1647/','Premiership'] };
// LÍNEA DE LIGA: [liga, familia, dirección, línea, a, b·dif, c·|dif|, d·(P(Más 2.5)-0,5), frecuencia 2021-26, clave del perfil de esta temporada, frecuencia 2021-26 de esa clave en la misma dirección]
const LIN=[
 ['I1','tar','Más',2.5,1.956,.019,-1.695,-.277,80.4,'tarjetas_mas|2.5',80.4], ['E0','tar','Menos',5.5,.911,-.302,1.199,-1.155,76.4,'tarjetas_mas|5.5',76.4], ['E0','tar','Menos',6.5,1.674,-.215,.897,-.862,86.7,'tarjetas_mas|5.5',76.4],
 ['SP1','corV','Menos',5.5,.81,1.491,.076,-.509,73.3,null,0], ['SP1','cor','Menos',12.5,1.569,-.209,-.033,-1.562,82.4,'corners_mas|11.5',74.2], ['SP2','cor','Menos',11.5,1.076,-.115,.019,-1.314,76.1,'corners_mas|11.5',76.1],
 ['E0','cor','Más',7.5,1.134,.25,.197,.838,78.0,'corners_mas|7.5',78.0], ['E1','cor','Más',7.5,1.277,.037,.25,1.607,78.6,'corners_mas|7.5',78.6],
 ['SC0','g1','Más',0.5,.885,-.141,.615,.967,74.5,'t1_mas05',74.5], ['E0','g1','Más',0.5,.825,.161,.299,1.609,73.5,'t1_mas05',73.5], ['D1','g1','Más',0.5,.974,-.108,.436,1.53,77.3,'t1_mas05',77.3], ['N1','g1','Más',0.5,.757,-.021,.842,1.015,75.4,'t1_mas05',75.4]];
const pLiga=(L,q,EQ)=>{ // probabilidad según quién juega + cómo va la liga esta temporada (115 partidos de peso para el historial)
  const s=1/q[0]+1/q[1]+1/q[2], d=(1/q[0]-1/q[2])/s, o=(1/q[3])/(1/q[3]+1/q[4]); let x=L[4]+L[5]*d+L[6]*Math.abs(d)+L[7]*(o-.5), nota='';
  const f=(((EQ||{}).ligas||{})[L[0]]||{}).perfil; if(L[9]&&f&&f.pj>=60){ const [k,l]=L[9].split('|'); let v=l?(f[k]||{})[l]:f[k]; if(v!=null){ if(L[2]==='Menos') v=100-v; const b=L[10]/100, z=(v/100*f.pj+115*b)/(f.pj+115); x+=LG(z)-LG(b); nota='esta temporada '+Math.round(v)+' % en '+f.pj+(L[9]==='tarjetas_mas|5.5'&&L[3]===6.5||L[9]==='corners_mas|11.5'&&L[3]===12.5?' (línea vecina)':''); } }
  return [SG(x),nota]; };
const AP=/\bcusco\b|cienciano|garcilaso|chankas|huancayo|\badt\b|asociacion deportiva tarma|binacional/, PG=/alianza lima|universitario|sporting cristal/, PN=/melgar|\butc\b|cajamarca|ayacucho|comerciantes|llacuabamba/;
const PC=/alianza atletico|grau|sport boys|juan pablo|vallejo|mannucci|union comercio|alianza universidad|cantolao|moquegua|deportivo municipal|san martin/;
// CLÁSICOS: parejas y [línea, frecuencia mezclada]
const CL={ SP1:[[[/betis/,/sevilla/],[/real madrid/,/barcelona/],[/atletico/,/real madrid/],[/athletic/,/real sociedad/],[/espanyol/,/barcelona/],[/valencia/,/levante/]],[[2.5,.918],[3.5,.843],[4.5,.738],[5.5,.62]],56],
  P1:[[[/benfica/,/sporting cp|sporting lisb/],[/benfica/,/\bporto\b/],[/\bporto\b/,/sporting cp|sporting lisb/],[/\bporto\b/,/guimaraes/]],[[2.5,.96],[3.5,.895],[4.5,.787],[5.5,.695]],43],
  T1:[[[/galatasaray/,/fenerbahce/],[/besiktas/,/fenerbahce/],[/galatasaray/,/besiktas/]],[[2.5,.921],[3.5,.864],[4.5,.768],[5.5,.64]],33],
  N1:[[[/ajax/,/feyenoord/],[/ajax/,/psv/],[/feyenoord/,/psv/]],[[2.5,.775],[3.5,.603]],33],
  E0:[[[/arsenal/,/tottenham/],[/liverpool/,/everton/],[/manchester city/,/manchester united/],[/liverpool/,/manchester united/],[/chelsea/,/tottenham/],[/arsenal/,/chelsea/],[/newcastle/,/sunderland/],[/crystal palace/,/brighton/],[/leeds/,/manchester united/],[/west ham/,/tottenham/]],[],0] }; // Premier: solo para no pedir "Menos tarjetas" en un derbi
const clasico=(lg,h,a)=>!!CL[lg]&&CL[lg][0].some(([x,y])=>(x.test(h)&&y.test(a))||(y.test(h)&&x.test(a)));
// GRAND SLAM: por sexo y banda del favorito, [línea, frecuencia de la peor mitad]
const SLAM={ m:[[.5,[['s1m85',.80],['m45',.70]]],[.6,[['s1m85',.781],['m45',.742]]],[.7,[['s1m85',.793],['m45',.778],['set1',.673],['f31',.638]]],[.8,[['m45',.837],['f31',.766],['set1',.755],['s1me105',.746],['s1m85',.741]]],[.9,[['m45',.93],['f31',.911],['set1',.866],['s1me105',.808],['f30',.679]]]],
  w:[[.5,[['s1me105',.769],['fset',.762],['sintb',.73]]],[.6,[['fset',.796],['s1me105',.761],['sintb',.738]]],[.7,[['fset',.87],['sintb',.794],['s1me105',.787],['set1',.714],['m25',.695]]],[.8,[['set1',.821],['s1me105',.813],['sintb',.796],['m25',.747],['f20',.691]]],[.9,[['m25',.814],['f20',.788]]]] };
const SURL=['abierto-de-australia/abierto-de-australia/17854','abierto-de-australia/abierto-de-australia-f/17856','roland-garros/roland-garros/18203','roland-garros/roland-garros-f/18204','wimbledon/wimbledon/18310','wimbledon/wimbledon-f/18311','abierto-de-ee-uu/abierto-de-ee-uu/18487','abierto-de-ee-uu/abierto-de-ee-uu-f/18488'];
const NBA=[[12,.815],[10,.785],[8,.735],[6,.67]]; // puntos extra y frecuencia de las dos últimas temporadas medidas
window.__frecT={pLiga,LIN,clasico,SLAM,pc}; // para las pruebas

window.__frecuentes=async function(o){
  o=Object.assign({dias:2,min:1.22,max:2.00,topes:{'LÍNEA DE LIGA':15,'GRAND SLAM':15,'NBA PUNTOS EXTRA':10},slam:SURL.map(x=>'/sport/tenis/'+x+'/'),conc:4},o||{});
  const [Y,M,D]=o.desde.split('-').map(Number), t0=Date.UTC(Y,M-1,D,5), t1=t0+o.dias*864e5, out=[], log=[], cta={}; let EQ=null;
  try{ EQ=await (await fetch('https://raw.githubusercontent.com/LibraTipster/libra-daily/main/stats/equipos.json?nc='+Date.now())).json(); }catch(e){ log.push('sin perfil de temporada: '+e); }
  const lista=[], lee=async(u,tipo,lg,filtro)=>{ try{ const j=await api(u); let n=0; for(const b of (j.data||{}).blocks||[]) if(!filtro||filtro.test(b.name||'')) for(const e of b.events||[]) if(e.startTime>=t0&&e.startTime<t1&&e.startTime>Date.now()&&/ - /.test(e.name||'')&&!lista.some(x=>x.url===e.url)){ lista.push({url:e.url,name:e.name,t:e.startTime,tipo,lg}); n++; } cta[lg]=n; }catch(e){ log.push('ERR '+lg+': '+e); } };
  await Promise.all(Object.keys(FUT).map(k=>lee(FUT[k][0],'F',k)).concat([lee('/sport/basquetbol/campeonatos/ee-uu/11326/','B','NBA',/\bNBA$/)],o.slam.map(u=>lee(u,'T',u.split('/').slice(-3)[0]))));
  const pon=(e,home,away,mod,dep,liga,mercado,sel,c,justa,f,fmin,arg,porque)=>{ const L=new Date(e.t-5*36e5).toISOString(), P=100*pc(Math.min(.97,Math.max(.03,justa)),f);
    out.push({mod,fecha:L.slice(0,10),hora:L.slice(11,16),dep,liga,partido:home+' vs '+away,mercado,sel,cuota:c,prob:+P.toFixed(1),eq:+(100/c).toFixed(1),da:+(100*f).toFixed(1),desde:+fmin.toFixed(2),url:e.url,
      arg:'PRUEBA · FRECUENTE · '+mod+' · se da '+(100*f).toFixed(1)+' % · conviene desde '+fmin.toFixed(2)+' · P '+P.toFixed(1)+' (equilibrio '+(100/c).toFixed(1)+') · '+arg, porque}); };
  // de varias opciones, la más probable de las que pagan lo suficiente
  const mejor=z=>z.filter(x=>x.c>=o.min&&x.c<=o.max&&x.c>=1/x.f).sort((a,b)=>b.f-a.f)[0];
  async function futbol(e,ev,home,away){
    const ms=ev.markets||[], by=n=>ms.find(m=>m.name===n), h=nm(home), a=nm(away), lg=e.lg, liga=FUT[lg][1];
    const r=by('Resultado del partido'), q1=r?['1','X','2'].map(n=>(r.selections.find(s=>s.name===n)||{}).price):[], g=by('Goles totales Más/Menos');
    const de=(m,d,L)=>{ const s=((m||{}).selections||[]).filter(x=>+x.handicap===L&&x.price), y=s.find(x=>(d==='Más'?/^M[aá]s/i:/^Menos/i).test(x.name)), n=s.find(x=>(d==='Más'?/^Menos/i:/^M[aá]s/i).test(x.name)); return y?{c:y.price,j:n?(1/y.price)/(1/y.price+1/n.price):.95/y.price}:null; };
    const okq=q1.length===3&&q1.every(x=>x>1), j1=okq?(1/q1[0])/(1/q1[0]+1/q1[1]+1/q1[2]):null;
    if(lg==='PE'&&okq&&AP.test(h)&&!AP.test(a)&&!PG.test(a)&&!PN.test(a)){
      if(!PC.test(a)) log.push('ALTURA: visita nueva, comprobar si es de costa o selva: '+home+' vs '+away+' (gana local '+q1[0]+')');
      else if(q1[0]>=1.40&&q1[0]<=2.00) pon(e,home,away,'ALTURA PERÚ','Fútbol',liga,'Ganador','Gana '+home,q1[0],j1,.75,1.40,'local de altura, 75 % de 258 partidos (2017-26); con cuota 1.40-2.00, 78 % de 73',home+' juega en la altura contra un equipo de costa o selva. En partidos así el local ganó 75 de cada 100. El riesgo: con estas cuotas hay pocos partidos medidos.');
    }
    if((lg==='G1'||lg==='SP1')&&okq&&q1[0]>=o.min&&q1[0]<=1.50){ const gr=lg==='G1', f=gr?.775:.75; pon(e,home,away,'FAVORITO EN CASA','Fútbol',liga,'Ganador','Gana '+home,q1[0],j1,f,1.22,'favorito local a 1.20-1.50 en '+(gr?'Grecia: 77,5 % de 768, +3,3 %':'LaLiga: 75,0 % de 1.013, +1,6 %')+' (2005-26)',home+' es favorito en su campo. En '+(gr?'Grecia':'LaLiga')+' los favoritos locales de esta cuota ganaron '+(gr?'77':'75')+' de cada 100. El riesgo es el empate, que hace perder el pick.'); }
    const cl=clasico(lg,h,a);
    if(cl&&CL[lg][1].length){ const m=by('Tarjetas Totales Más/Menos'); if(!m) log.push('CLÁSICO sin tarjetas todavía: '+home+' vs '+away);
      const x=mejor(CL[lg][1].map(([L,f])=>Object.assign({L,f},de(m,'Más',L))).filter(z=>z.c)); if(x) pon(e,home,away,'CLÁSICOS','Fútbol',liga,'Tarjetas','Más de '+x.L+' tarjetas',x.c,x.j,x.f,1/x.f,CL[lg][2]+' clásicos de '+liga+' (2021-26), mezclados con la media de la liga','Es un clásico y en estos partidos hay más tarjetas que en uno normal. La línea se dio cerca del '+Math.round(100*x.f)+' % de las veces. El riesgo: un árbitro que deja jugar.'); }
    const o25=de(g,'Más',2.5), u25=de(g,'Menos',2.5);
    if(okq&&o25&&u25){ const z=[]; for(const L of LIN){ if(L[0]!==lg||(cl&&L[1]==='tar')) continue; const m=by(L[1]==='tar'?'Tarjetas Totales Más/Menos':L[1]==='cor'?'Más/Menos Córners':L[1]==='corV'?away+' Más/Menos Córners':'Goles en Primer Tiempo'), d=de(m,L[2],L[3]); if(!d) continue;
        const [f,n]=pLiga(L,[...q1,o25.c,u25.c],EQ); z.push(Object.assign({L,f,n},d)); }
      const x=mejor(z.filter(y=>y.f>=.70)); if(x){ const L=x.L, u=L[1]==='tar'?'tarjetas':L[1]==='g1'?'goles':'córners', sel=L[1]==='g1'?'1T '+L[2]+' de '+L[3]+' goles':(L[1]==='corV'?away+' ':'')+L[2]+' de '+L[3]+' '+u;
        pon(e,home,away,'LÍNEA DE LIGA','Fútbol',liga,L[1]==='tar'?'Tarjetas':L[1]==='g1'?'Goles':'Corners',sel,x.c,x.j,x.f,1/x.f,'en la liga se da '+L[8]+' % (2021-26); con estos dos equipos, '+(100*x.f).toFixed(1)+' %'+(x.n?' · '+x.n:''),'En '+liga+' esta línea se da '+Math.round(L[8])+' de cada 100 veces, y con estos dos equipos sale cerca del '+Math.round(100*x.f)+' %. Betano la paga por encima de eso. El riesgo: es una media de la liga y no mira bajas ni árbitro.'); } }
  }
  function nba(e,ev,home,away){
    const m=(ev.markets||[]).find(x=>x.name==='Hándicap'); if(!m) return; const H={}, A={}; for(const s of m.selections||[]) if(s.price){ if(s.name.indexOf(home)===0) H[+s.handicap]=s.price; else if(s.name.indexOf(away)===0) A[+s.handicap]=s.price; }
    const w=Object.keys(H).map(Number).filter(x=>A[-x]).sort((a,b)=>a-b).map(x=>[x,(1/H[x])/(1/H[x]+1/A[-x])]); let l=null; for(let i=1;i<w.length;i++) if(w[i-1][1]<.5&&w[i][1]>=.5){ const [x0,p0]=w[i-1],[x1,p1]=w[i]; l=x0+(x1-x0)*(.5-p0)/(p1-p0); break; }
    if(l==null||Math.abs(l)<1){ return; } const lo=l>0, T=lo?H:A, R=lo?A:H, eq=lo?home:away, b=Math.abs(l);   // l = línea del local donde cubre la mitad
    const z=[]; for(const [k,f] of NBA){ const x=Object.keys(T).map(Number).filter(v=>v>=b+k&&v<b+k+1.5).sort((p,q)=>p-q)[0]; if(x!=null) z.push({x,k,f,c:T[x],j:R[-x]?(1/T[x])/(1/T[x]+1/R[-x]):.95/T[x]}); }
    const x=mejor(z); if(x) pon(e,home,away,'NBA PUNTOS EXTRA','Básquet','NBA','Hándicap asiático',eq+' +'+x.x,x.c,x.j,x.f,1/x.f,'no favorito; su línea es +'+b.toFixed(1)+' y se le dan '+(x.x-b).toFixed(1)+' puntos más · con +'+x.k+' cubrió '+(100*x.f).toFixed(1)+' % en 2020-22',eq+' no es favorito, pero con '+x.x+' puntos a favor puede perder y aun así cumplir. Con esa ayuda el no favorito cubrió '+Math.round(100*x.f)+' de cada 100. El riesgo es una paliza.');
  }
  function tenis(e,ev,home,away){
    const ms=ev.markets||[], by=n=>ms.find(m=>m.name===n), g=by('Ganador'), P=[home,away].map(n=>((g||{}).selections||[]).find(s=>s.name===n)); if(!P[0]||!P[1]||/clasific|qualif|previa/i.test((ev.leagueName||'')+e.url)) return;
    const p0=(1/P[0].price)/(1/P[0].price+1/P[1].price), i=p0>=.5?0:1, pf=i?1-p0:p0, F=[home,away][i], w=/-f$/.test(e.lg), hs=by('Hándicap de partido (Set)'), ts=ms.find(m=>/^Total de Sets/i.test(m.name));
    const s5=[...((hs||{}).selections||[]),...((ts||{}).selections||[])].some(s=>Math.abs(+s.handicap)>=2.5&&!(ts&&/^(M[aá]s|Menos)/i.test(s.name)&&+s.handicap===2.5)); if(!w&&!s5) return;   // hombres: solo cuadro principal, a cinco sets
    const S=(m,ok)=>{ const s=((m||{}).selections||[]).filter(x=>x.price), y=s.find(ok); return y?[y,s]:null; }, par=(y,n)=>y?{c:y.price,j:n?(1/y.price)/(1/y.price+1/n.price):.95/y.price}:null;
    const ou=(m,d,L)=>{ const s=((m||{}).selections||[]).filter(x=>+x.handicap===L&&x.price), re=d==='Más'?/^M[aá]s/i:/^Menos/i; return par(s.find(x=>re.test(x.name)),s.find(x=>!re.test(x.name))); };
    const sn=(m,v)=>{ const s=((m||{}).selections||[]); return par(s.find(x=>(v?/^S/i:/^No/i).test(x.name)),s.find(x=>(v?/^No/i:/^S/i).test(x.name))); };
    const hd=L=>{ const s=((hs||{}).selections||[]); return par(s.find(x=>x.name.indexOf(F)===0&&+x.handicap===-L),s.find(x=>x.name.indexOf(F)!==0&&+x.handicap===L)); };
    const j1=by('Total de Juegos por Set (Set 1)'), OP={ m45:()=>[ou(ts,'Menos',4.5),'Total de sets','Menos de 4.5 sets','que el partido no llegue a cinco sets'], m25:()=>[ou(ts,'Menos',2.5)||sn(by('Ambos Jugadores Ganan un Set'),false),'Total de sets','Menos de 2.5 sets','que se decida en dos sets'],
      f31:()=>[hd(1.5),'Otro',F+' gana 3-0 o 3-1','que gane sin llegar a cinco sets'], f30:()=>[hd(2.5),'Otro',F+' gana 3-0','que gane sin ceder un set'], f20:()=>[hd(1.5),'Otro',F+' gana 2-0','que gane sin ceder un set'],
      fset:()=>[sn(by(F+' Gana un Set'),true),'Ganar un set',F+' gana un set','que gane al menos un set'],
      set1:()=>{ const s=((by('Ganador del Set (Set 1)')||{}).selections||[]); return [par(s.find(x=>x.name===F),s.find(x=>x.name!==F)),'Otro',F+' gana el primer set','que gane el primer set']; },
      s1m85:()=>[ou(j1,'Más',8.5),'Total de games','Primer set Más de 8.5 games','que el primer set tenga nueve juegos o más'], s1me105:()=>[ou(j1,'Menos',10.5),'Total de games','Primer set Menos de 10.5 games','que el primer set acabe en diez juegos o menos'],
      sintb:()=>[ou(by('Total de Tie Breaks'),'Menos',0.5),'Otro','Sin tie-break en el partido','que ningún set llegue al tie-break'] };
    const T=SLAM[w?'w':'m'].filter(b=>pf>=b[0]).pop()[1], z=T.map(([k,f])=>{ const [d,mk,sel,tx]=OP[k](); return d?{f,c:d.c,j:d.j,mk,sel,tx}:null; }).filter(Boolean), x=mejor(z);
    if(x) pon(e,home,away,'GRAND SLAM','Tenis',ev.leagueName||'Grand Slam',x.mk,x.sel,x.c,x.j,x.f,1/x.f,'favorito '+F+' al '+Math.round(100*pf)+' % según la cuota · Grand Slam de '+(w?'mujeres':'hombres')+' 2013-26, la peor de las dos mitades','En un Grand Slam, con un favorito de este nivel, '+x.tx+' pasa '+Math.round(100*x.f)+' de cada 100 veces, y Betano lo paga por encima. El riesgo: no mira lesiones ni cansancio.');
  }
  let k=0; const wk=async()=>{ while(k<lista.length){ const e=lista[k++]; try{ const ev=((await api(e.url)).data||{}).event; if(!ev){ log.push(e.name+': sin ficha'); continue; } const [h,a]=(ev.participants||[]).map(p=>p.name); if(!h||!a) continue; if(e.tipo==='F') await futbol(e,ev,h,a); else if(e.tipo==='B') nba(e,ev,h,a); else tenis(e,ev,h,a); }catch(x){ log.push(e.name+': ERR '+x); } } };
  await Promise.all(Array.from({length:o.conc},wk));
  // topes por modelo: primero las que más pagan sobre lo que hace falta
  const N={}, fin=out.sort((a,b)=>b.cuota/b.desde-a.cuota/a.desde).filter(x=>(N[x.mod]=(N[x.mod]||0)+1)<=(o.topes[x.mod]||99)).sort((a,b)=>a.mod<b.mod?-1:a.mod>b.mod?1:(a.fecha+a.hora<b.fecha+b.hora?-1:1));
  window.__frecJ=fin; window.__frecLog=log; const C={}; fin.forEach(x=>C[x.mod]=(C[x.mod]||0)+1);
  return ['FRECUENTES v1 (A26) | '+o.desde+' +'+o.dias+'d | partidos '+lista.length+' ('+Object.keys(cta).filter(x=>cta[x]).map(x=>x+' '+cta[x]).join(', ')+') | líneas '+fin.length+' | '+(Object.keys(C).map(x=>x+' '+C[x]).join(', ')||'ninguna')]
    .concat(fin.map(x=>['FRECUENTE',x.fecha+' '+x.hora,x.dep,x.liga,x.partido,x.mercado,x.sel,'@'+x.cuota,'P '+x.prob,'mínima '+x.desde,'ARG: '+x.arg,'PORQUE: '+x.porque].join(' | ')))
    .concat(log.length?['AVISOS ('+log.length+'): '+log.slice(0,15).join(' ; ')]:[]).join('\n');
};
})();
