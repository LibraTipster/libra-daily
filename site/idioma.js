/* Idiomas de Mavline (español, inglés, portugués de Brasil). Lo usan las páginas de www.mavline.club y la app de miembros.
   Se arma con web-idiomas/armar.py. El idioma sale de: ?lang= > lo que eligió la persona > idioma del teléfono y país.
   Los textos originales están en español; aquí se cambian en pantalla y se pueden devolver. */
(function(){
  'use strict';
  if(window.mavIdioma) return;
  var D = document, H = D.documentElement, YO = D.currentScript && D.currentScript.src || 'https://app.libratipster.online/idioma.js';
  var BASE = YO.replace(/[^\/]*$/, ''), VER = '5a355a3c', GEO = 'https://mavline-acceso.alejandrobq30.workers.dev/cdn-cgi/trace', IA = 'https://mavline-acceso.alejandrobq30.workers.dev/traducir';
  var NOM = { es: 'Español', en: 'English', pt: 'Português' }, ORDEN = ['es', 'en', 'pt'], HTML = { es: 'es', en: 'en', pt: 'pt-BR' };
  var ES_P = ' AR BO CL CO CR CU DO EC ES GQ GT HN MX NI PA PE PR PY SV UY VE ', PT_P = ' BR PT AO MZ CV GW ST TL ';
  var APP = !!window.MAV_APP, l = 'es', dic = null, cache = {}, obs = null, listo = false, faltan = window.__mavFaltan = {};
  function lee(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function pon(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  function val(x){ x = String(x || '').toLowerCase().slice(0, 2); return NOM[x] ? x : null; }

  /* ---------- qué idioma toca ---------- */
  function nav(){ var a = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'es']); return String(a[0] || 'es').toLowerCase().slice(0, 2); }
  function porPais(p){ var n = nav(); if(n === 'es') return 'es'; if(PT_P.indexOf(' ' + p + ' ') >= 0) return 'pt'; if(ES_P.indexOf(' ' + p + ' ') >= 0) return 'es'; return n === 'pt' ? 'pt' : 'en'; }
  function sinPais(){ var n = nav(); return n === 'es' || n === 'pt' ? n : 'en'; }
  function elige(cb){
    var q = val((/[?&]lang=([a-z]{2})/i.exec(location.search) || [])[1]);
    if(q){ pon('mav.idioma', q); return cb(q); }
    var g = val(lee('mav.idioma')); if(g) return cb(g);
    if(/bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|lighthouse/i.test(navigator.userAgent)) return cb('es');
    if(nav() === 'es') return cb('es');
    try{ var c = JSON.parse(lee('mav.geo') || 'null'); if(c && Date.now() - c.t < 6048e5) return cb(porPais(c.p)); }catch(e){}
    var fin = false, ya = function(x){ if(fin) return; fin = true; cb(x); };
    setTimeout(function(){ ya(sinPais()); }, 1200);
    try{ fetch(GEO, { cache: 'no-store', credentials: 'omit' }).then(function(r){ return r.text(); }).then(function(t){
      var p = (/^loc=([A-Z]{2})/m.exec(t) || [])[1]; if(!p) return ya(sinPais());
      pon('mav.geo', JSON.stringify({ p: p, t: Date.now() })); ya(porPais(p));
    }, function(){ ya(sinPais()); }); }catch(e){ ya(sinPais()); }
  }

  /* ---------- traductor ---------- */
  var NUM = /\d+(?:[.,:\/]\d+)*/g, B = 'A-Za-z0-9_\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F';
  var TIPO = { x: '[^\\s]+', n: '[+\u2212\u2013-]?\\d[\\d.,]*', u: '[+\u2212\u2013-]?\\d[\\d.,]*u', h: '\\d{1,2}:\\d{2}(?:\\s?[AaPp]\\.?\\s?[Mm]\\.?(?: [+\u2212]1 d\u00EDa)?)?', w: 'hoy|ma\u00F1ana', d: 'hoy|ma\u00F1ana|ayer|el [^.]{3,40}' };
  function esc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function numeros(s){ var a = []; var k = s.replace(NUM, function(m){ a.push(m); return '#'; }); return [k, a]; }
  function llena(t, a){ var i = 0; return t.replace(/#/g, function(){ return i < a.length ? a[i++] : '#'; }); }
  function prepara(d){
    d.pl = d.pl.map(function(p){
      var es = p[0], tr = p[1], n = [], lit = '';
      es.split(/\{[a-z]\}|#/).forEach(function(x){ if(x.length > lit.length) lit = x; });
      var re = es.split(/(\{[a-z]\}|#)/).map(function(x){
        if(x === '#'){ n.push('#'); return '(\\d+(?:[.,:\\/]\\d+)*)'; }
        var m = /^\{([a-z])\}$/.exec(x); if(!m) return esc(x);
        n.push(m[1]); return TIPO[m[1]] ? '(' + TIPO[m[1]] + ')' : '(.{1,60}?)';
      }).join('');
      return { re: new RegExp('^' + re + '$'), lit: lit, n: n, tr: tr };
    });
    d.vo = d.vo.map(function(v){ var c = v[0].charAt(0) === '='; if(c) v[0] = v[0].slice(1); return [new RegExp('(^|[^' + B + '])(?:' + v[0].replace(/\bN\b/g, '(\\d+(?:[.,]\\d+)?)').replace(/ /g, '\\s') + ')(?![' + B + '])', c ? '' : 'i'), v[1]]; });
    d.pa = {}; d.pais.forEach(function(p){ d.pa[p[0]] = p[1]; });
    d.paRe = new RegExp('(^|[^' + B + '])(' + d.pais.map(function(p){ return esc(p[0]); }).sort(function(a, b){ return b.length - a.length; }).join('|') + ')(?![' + B + '])');
    return d;
  }
  var ESP = /(^|\s|[("\u00AB\u201C])(el|los|las|un|una|que|con|por|para|sin|del|en|m\u00E1s|menos|cuota|partidos?|equipos?|gana|se|lo|su|sus|al|como|hay|est\u00E1|son|es|muy|ya|desde|entre|sobre|ambos|\u00FAltimos?|bajas?|riesgo|racha|goles|tarjetas|c\u00F3rners|le|les|cuando|pero|tiene|puede)(?=$|[\s.,;:)"\u00BB\u201D!?])/i;
  var NOMBRE = /^(de|del|la|las|los|el|y|e|do|da|dos|das|of|the|und|van|den|der|al|di|du|des|le|d|vs|sc|fc|cf|ac|in|on|at|and|for|a|o|x|u|to|or|et|na|sur|ter|aan|om|a|i|si)$/;
  function parece(s){ return ESP.test(s) || /[\u00BF\u00A1]/.test(s); }
  function mayus(o, t){ var c = o.charAt(0); return c !== c.toLowerCase() && c === c.toUpperCase() ? t.charAt(0).toUpperCase() + t.slice(1) : t; }

  function otroDia(s){ return s ? s.replace('d\u00EDa', l === 'pt' ? 'dia' : 'day') : ''; }  /* "+1 día": el partido cae en otra fecha en el país de la persona */
  function hora(h){
    var m = /^(\d{1,2}):(\d{2})\s?(?:([AaPp])\.?\s?[Mm]\.?( [+\u2212]1 d\u00EDa)?)?$/.exec(h); if(!m || !m[3]) return h;
    var p = m[3].toUpperCase() === 'P', x = +m[1] % 12 + (p ? 12 : 0);
    return (l === 'pt' ? (x < 10 ? '0' : '') + x + ':' + m[2] : m[1] + ':' + m[2] + ' ' + (p ? 'PM' : 'AM')) + otroDia(m[4]);
  }
  var DIA = ['domingo', 'lunes', 'martes', 'mi\u00E9rcoles', 'jueves', 'viernes', 's\u00E1bado'], MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var F = {
    en: { d: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], m: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], hoy: 'today', 'ma\u00F1ana': 'tomorrow', ayer: 'yesterday' },
    pt: { d: ['domingo', 'segunda-feira', 'ter\u00E7a-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 's\u00E1bado'], m: ['janeiro', 'fevereiro', 'mar\u00E7o', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], hoy: 'hoje', 'ma\u00F1ana': 'amanh\u00E3', ayer: 'ontem' }
  };
  function ind(l3, x){ x = x.toLowerCase().replace('.', ''); if(x === 'set') x = 'sep'; if(x === 'setiembre') x = 'septiembre'; for(var i = 0; i < l3.length; i++) if(l3[i] === x || l3[i].slice(0, 3) === x) return i; return -1; }
  function corta(s){ return s.charAt(0).toUpperCase() + s.slice(1, 3); }
  function fecha(s){
    s = s.replace(/^el /, ''); var f = F[l], b = s.toLowerCase(), m, i, j; if(f[b]) return mayus(s, f[b]);
    if((m = /^([a-z\u00E1\u00E9]+),? (\d{1,2})(?: de)? ([a-z]+)\.?$/i.exec(s))){ i = ind(DIA, m[1]); j = ind(MES, m[3]); if(i < 0 || j < 0) return null;
      var c = m[1].length <= 3; return l === 'en' ? (c ? corta(f.d[i]) : f.d[i]) + ', ' + (c ? corta(f.m[j]) : f.m[j]) + ' ' + m[2] : mayus(b === s ? 'a' : 'A', c ? corta(f.d[i]).toLowerCase() : f.d[i]) + ', ' + m[2] + (c ? ' ' + f.m[j].slice(0, 3) : ' de ' + f.m[j]); }
    if((m = /^(\d{1,2})(?: de)? ([a-z]+)\.?$/i.exec(s))){ j = ind(MES, m[2]); if(j < 0) return null; var k = m[2].replace('.', '').length <= 3 || /^set$/i.test(m[2]); return l === 'en' ? (k ? corta(f.m[j]) : f.m[j]) + ' ' + m[1] : m[1] + (k ? ' ' + f.m[j].slice(0, 3) : ' de ' + f.m[j]); }
    if(/^[a-z\u00E1\u00E9]{3,9}$/i.test(s) && (i = ind(DIA, s)) >= 0 && (s.length === 3 || DIA[i] === b)) return s.length === 3 ? corta(f.d[i]) : mayus(s, f.d[i]);
    return null;
  }
  /* cambia palabra por palabra una selección o una liga; solo vale si todo lo que queda sin cambiar son nombres propios */
  function palabras(s){
    var t = [[s, 0]], hubo = false;
    function pasa(re, f){ for(var i = 0, v = 0; i < t.length && v < 60; i++){ if(t[i][1]) continue; var x = t[i][0], m = re.exec(x); if(!m) continue; v++;
      var a = m.index + m[1].length, r = f(m, x.slice(a, m.index + m[0].length)); if(r == null) continue;
      hubo = true; t.splice(i, 1, [x.slice(0, a), 0], [r, 1], [x.slice(m.index + m[0].length), 0]); } }
    var liga = /League|Liga|Divisi|Cup|Copa|Serie|Lig\b|\(|Championship|Premiership|Open|Pro |ATP|WTA|Masters|Challenger|Elite|Cl\u00E1s|Amist/i.test(s);
    if(liga) pasa(dic.paRe, function(m){ return dic.pa[m[2]]; });
    dic.vo.forEach(function(v){ pasa(v[0], function(m, o){ return mayus(o, v[1].replace(/\$(\d)/g, function(_, k){ return m[+k + 1]; })); }); });
    if(!hubo) return null;
    var resto = t.filter(function(x){ return !x[1]; }).map(function(x){ return x[0]; }).join(' ').match(new RegExp('[' + B + "'\u2019]+", 'g')) || [];
    for(var i = 0; i < resto.length; i++){ var w = resto[i]; if(w.length > 1 && !/\d/.test(w) && w.charAt(0) === w.charAt(0).toLowerCase() && !NOMBRE.test(w) && !/^[a-z]{1,2}['\u2019][A-Z\u00C0-\u00DE]/.test(w) && !(i === 0 && s.indexOf(w) === 0 && /^[a-z]+$/.test(w) && !parece(w))) return null; }
    return t.map(function(x){ return x[0]; }).join('');
  }
  function numera(t){
    if(l === 'en') return t.replace(/(\d) %/g, '$1%').replace(/(^|[^\d.,])(\d{1,3}),(\d{1,2})(?![\d,])/g, '$1$2.$3');
    return t.replace(/(^|[^\d.,])(\d{1,3}(?:,\d{3})+)(?![\d])/g, function(m, a, b){ return a + b.replace(/,/g, '.'); }).replace(/(\d)\.(\d{1,2}) ?%/g, '$1,$2%');
  }
  /* devuelve el texto traducido o null si no se sabe */
  function tr(s, p){
    if(s === '') return s;
    var k = 's' + s; if(cache[k] !== undefined) return cache[k];
    var r = tr0(s, p || 0); cache[k] = r; return r;
  }
  function fijo(s){ var t = dic.ex[s]; if(t !== undefined) return t; var q = numeros(s); t = dic.ex[q[0]]; return t !== undefined ? numera(llena(t, q[1])) : null; }
  function tr0(s, p){
    var t = fijo(s), m, i;
    if(t != null) return t;
    if(/^\d{1,2}:\d{2}\s?[AaPp]\.?\s?[Mm]\.?( [+\u2212]1 d\u00EDa)?$/.test(s)) return hora(s);
    if(dic.pa[s]) return dic.pa[s];
    if((t = fecha(s)) != null) return t;
    if(!new RegExp('[' + 'A-Za-z\u00C0-\u024F' + ']{2}').test(s)) return s;
    if(p > 5) return null;
    var f = dic.pl;
    for(i = 0; i < f.length; i++){
      var e = f[i]; if(e.lit && s.indexOf(e.lit) < 0) continue;
      if(!(m = e.re.exec(s))) continue;
      var ok = true, v = {}, nn = [];
      for(var j = 0; j < e.n.length && ok; j++){ var c = e.n[j], x = m[j + 1];
        if(c === '#'){ nn.push(x); continue; }
        if(c === 'h') x = hora(x); else if(c === 'w' || c === 'd'){ x = fecha(x); if(x == null) ok = false; }
        else if(!TIPO[c]){ var y = tr(x, p + 1); if(y != null) x = y; else if(!propio(x)) ok = false; }
        v[c] = x; }
      if(!ok) continue;
      return numera(llena(e.tr.replace(/\{([a-z])\}/g, function(_, c){ return '\u0001' + c + '\u0002'; }), nn).replace(/\u0001([a-z])\u0002/g, function(_, c){ return v[c]; }));
    }
    if((m = /^(Copa|Supercopa) de (.+?)( \(.*\))?$/.exec(s)) && dic.pa[m[2]]){ t = dic.pa[m[2]]; m = [0, m[1], m[3]]; return (l === 'en' ? t + (m[1] === 'Copa' ? ' Cup' : ' Super Cup') : m[1] + ' ' + (/^(Portugal|Israel|Angola|Cuba|Malta|Om|Gana|Uganda|Honduras|Andorra)/.test(t) ? 'de ' : /^(Estados|Emirados)/.test(t) ? 'dos ' : /a$/.test(t) ? 'da ' : 'do ') + t) + (m[2] ? tr(m[2].trim(), p + 1) != null ? ' ' + tr(m[2].trim(), p + 1) : m[2] : ''); }
    if((t = trozos(s, ' \u00B7 ', p, false)) != null) return t;
    if((t = trozos(s, ' vs ', p, false)) != null) return t;
    if(s.length <= 170 && !/(?:[a-z\u00E0-\u00FF]{3,}|[%)])[.!?] [A-Z\u00C1\u00C9\u00CD\u00D3\u00DA\u00BF\u00A1]/.test(s) && (t = palabras(s)) != null) return numera(t);
    /* frase por frase: solo si se saben todas */
    var fr = s.match(/[^.!?\u2026]+(?:[.!?\u2026]+(?![\s]|$)[^.!?\u2026]*)*[.!?\u2026]*["\u00BB\u201D)]*\s*/g);
    if(fr && fr.length > 1){ var o = '', g, z; for(i = 0; i < fr.length; i++){ z = null; for(var n = Math.min(fr.length, i + 8); n > i + 1; n--){ g = fr.slice(i, n).join('').replace(/\s+$/, ''); z = n - i === fr.length ? null : fijo(g); if(z != null) break; } if(z == null){ g = fr[i].replace(/\s+$/, ''); n = i + 1; z = tr(g, p + 1); if(z == null) return null; } o += z + (n < fr.length ? ' ' : ''); i = n - 1; } return o; }
    return null;
  }
  function propio(x){ var w = x.split(/[\s\/-]+/); for(var i = 0; i < w.length; i++){ var c = w[i].replace(/^[("'\u00AB\u201C]+/, ''); if(c.length > 1 && /^[a-z\u00E0-\u024F]/.test(c) && !NOMBRE.test(c) && w.length > 1) return false; } return true; }
  function trozos(s, sep, p, todo){
    if(s.indexOf(sep) < 0) return null;
    var a = s.split(sep), al = false; if(a.length > 40) return null;
    for(var i = 0; i < a.length; i++){ var b = a[i].trim(), x = b === '' ? null : tr(b, p + 1); if(x != null){ if(x !== b || !parece(b)) al = al || x !== b; a[i] = a[i].replace(b, function(){ return x; }); } else if(parece(b) && !propio(b)) return null; }
    return al ? a.join(sep) : null;
  }

  /* ---------- pantalla ---------- */
  var NO = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, CODE: 1 }, ATR = ['aria-label', 'title', 'placeholder', 'alt'];
  function fuera(e){ return !e || NO[e.nodeName] || (e.closest && e.closest('[data-mav-no],[translate=no]')); }
  function uno(orig, donde){
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(orig), s = m[2].replace(/\s+/g, ' ');
    if(!s) return null;
    if(!/[A-Za-z\u00C0-\u024F]/.test(s)){ if(!/\d/.test(s)) return null; var z = numera(s); return z === s ? null : m[1] + z + m[3]; }
    var t = tr(s, 0);
    if(t == null){ var g = memo(s); if(g) t = g; else { if(parece(s) || s.split(' ').length > 6){ faltan[s] = 1; if(donde) pide(s, donde); } return null; } }
    return m[1] + t + m[3];
  }
  /* mientras la página baja, el último texto puede llegar cortado: se traduce cuando ya está entero */
  function amedias(n){ if(D.readyState !== 'loading') return false; for(var x = n; x && x !== D; x = x.parentNode) if(x.nextSibling) return false; return true; }
  function texto(n){
    var p = n.parentNode; if(!p || fuera(p.nodeType === 1 ? p : null) || amedias(n)) return;
    if(n.__tr !== undefined && n.data === n.__tr) n.data === n.__es || (n.__l !== l && (n.data = n.__es)); else { n.__es = n.data; n.__tr = undefined; }
    n.__l = l; if(l === 'es' || !dic) { n.__tr = undefined; return; }
    if(l === 'pt' && /^\s*[AP]M( [+\u2212]1 d\u00EDa)?( aprox\.)?\s*$/.test(n.__es) && ampm(n, p)) return;
    var t = uno(n.__es, n); if(t != null && t !== n.data){ n.__tr = t; n.data = t; } else if(t != null) n.__tr = t;
  }
  /* "8:00" y "PM" van en etiquetas separadas: en portugués se escribe 20:00 */
  function ampm(n, p){
    var a = p.previousSibling; if(a && a.nodeType === 1) a = a.lastChild; if(!a || a.nodeType !== 3) return false;
    var o = a.__es || a.data, m = /^(\s*)(\d{1,2}:\d{2})(\s*)$/.exec(o); if(!m) return false;
    a.__es = o; a.__l = l; a.__tr = m[1] + hora(m[2] + ' ' + n.__es.trim().slice(0, 2)) + m[3]; a.data = a.__tr;
    n.__tr = (otroDia((/ [+\u2212]1 d\u00EDa/.exec(n.__es) || [])[0]) + (/aprox/.test(n.__es) ? ' aprox.' : '')).trim(); n.data = n.__tr; return true;
  }
  function atributos(e){
    if(fuera(e)) return;
    for(var i = 0; i < ATR.length + 1; i++){
      var k = i < ATR.length ? ATR[i] : 'value'; if(k === 'value' && !(e.nodeName === 'INPUT' && /^(submit|button)$/.test(e.type))) continue;
      var v = e.getAttribute(k), g = e.__mav || (e.__mav = {}); if(v == null) continue;
      if(!g[k] || g[k][1] !== v) g[k] = [v, v];
      var t = l === 'es' || !dic ? null : uno(g[k][0], null); if(t == null) t = g[k][0];
      if(t !== v){ g[k][1] = t; e.setAttribute(k, t); }
    }
  }
  function rama(r){
    if(r.nodeType === 3) return texto(r);
    if(r.nodeType !== 1 && r.nodeType !== 9) return;
    if(r.nodeType === 1){ if(NO[r.nodeName]) return; atributos(r); }
    var w = D.createTreeWalker(r, 5, { acceptNode: function(n){ return n.nodeType === 1 && NO[n.nodeName] ? 2 : 1; } }), n, a = [];
    while((n = w.nextNode())) a.push(n);
    for(var i = 0; i < a.length; i++) a[i].nodeType === 3 ? texto(a[i]) : atributos(a[i]);
  }
  function mira(){
    if(obs) return; obs = new MutationObserver(function(ms){
      for(var i = 0; i < ms.length; i++){ var m = ms[i];
        if(m.type === 'childList') for(var j = 0; j < m.addedNodes.length; j++) rama(m.addedNodes[j]);
        else if(m.type === 'characterData'){ if(m.target.nodeType === 3) texto(m.target); }
        else atributos(m.target); }
      obs.takeRecords(); boton();
    });
    obs.observe(H, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATR });
  }
  function pinta(){ H.lang = HTML[l]; H.setAttribute('data-idioma', l); if(l !== 'es' || listo) rama(H); listo = true; mira(); obs.takeRecords(); boton(); muestra(); }
  function muestra(){ H.classList.remove('mav-espera'); }
  function carga(x, cb){
    if(x === 'es'){ dic = null; return cb(true); }
    window.__mavDic = window.__mavDic || {}; if(window.__mavDic[x]){ dic = window.__mavDic[x]; if(!dic.paRe) prepara(dic); return cb(true); }
    var s = D.createElement('script'); s.src = BASE + 'idioma-' + x + '.js?v=' + VER; s.onload = function(){ var d = window.__mavDic[x]; if(d){ if(!d.paRe) prepara(d); dic = d; } cb(!!d); }; s.onerror = function(){ cb(false); };
    (D.head || H).appendChild(s);
  }
  function usa(x, cb){ carga(x, function(ok){ if(!ok) x = 'es'; l = api.l = x; cache = {}; if(x === 'es') dic = null; pinta(); D.dispatchEvent(new CustomEvent('mav-idioma', { detail: x })); if(cb) cb(ok); }); }
  function cambia(x, sinAviso){ if(!NOM[x]) return; pon('mav.idioma', x); if(x !== l) usa(x); if(!sinAviso) avisa(x); }

  /* ---------- la página y la app (que va dentro) hablan el mismo idioma ---------- */
  var CASA = /^https:\/\/((www\.)?mavline\.club|(app\.|www\.)?libratipster\.online)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
  function avisa(x){ var m = { mavline: 'idioma', l: x }; try{ if(window.parent !== window) window.parent.postMessage(m, '*'); }catch(e){} try{ Array.prototype.forEach.call(D.querySelectorAll('iframe'), function(f){ f.contentWindow.postMessage(m, '*'); }); }catch(e){} }
  window.addEventListener('message', function(ev){
    var d = ev.data; if(!d || !CASA.test(ev.origin)) return;
    if(d.mavline === 'idioma' && NOM[d.l]) cambia(d.l, true);
    else if(d.mavline === 'idioma?' && ev.source){ try{ ev.source.postMessage({ mavline: 'idioma', l: l }, ev.origin); }catch(e){} }
  });

  /* ---------- comentarios largos: los traduce el servidor de Mavline, solo a miembros, y se guardan ---------- */
  var cola = {}, reloj = null, guardado = null, pausa = 0, nulo = {};
  function mem(){ if(guardado && guardado.l === l) return guardado.m; var m = {}; try{ m = JSON.parse(lee('mav.tr.' + l) || '{}') || {}; }catch(e){} guardado = { l: l, m: m }; return m; }
  function memo(s){ return APP && s.length > 3 ? mem()[s] : null; }
  function pide(s, n){ if(!APP || !lee('libra.members.s') || s.length > 1800 || nulo[l + s] || Date.now() < pausa) return; (cola[s] = cola[s] || []).push(n); if(!reloj) reloj = setTimeout(manda, 250); }
  function manda(){
    reloj = null; var ks = Object.keys(cola).filter(function(s){ return cola[s].some(function(n){ return n.isConnected; }); }), q = [], c = 0, x = l, mia = cola; cola = {};
    for(var i = 0; i < ks.length; i++){ if(q.length >= 12 || c > 5000){ cola[ks[i]] = mia[ks[i]]; continue; } q.push(ks[i]); c += ks[i].length; }
    if(!q.length) return;
    fetch(IA, { method: 'POST', headers: { authorization: 'Bearer ' + lee('libra.members.s') }, body: JSON.stringify({ l: x, t: q }) }).then(function(r){ if(!r.ok) throw r.status; return r.json(); }).then(function(d){
      if(x !== l) return; var m = mem(), a = d.t || [];
      q.forEach(function(s, i){ if(a[i]) m[s] = a[i]; else nulo[x + s] = 1; });
      var k = Object.keys(m); if(k.length > 700) k.slice(0, k.length - 500).forEach(function(z){ delete m[z]; });
      pon('mav.tr.' + l, JSON.stringify(m));
      q.forEach(function(s, i){ if(a[i]) mia[s].forEach(function(n){ if(n.isConnected) texto(n); }); }); if(obs) obs.takeRecords();
      if(Object.keys(cola).length && !reloj) reloj = setTimeout(manda, 50);
    }).catch(function(){ pausa = Date.now() + 6e4; cola = {}; });
  }

  /* ---------- botón ---------- */
  var MUNDO = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.600 12 3z"/></svg>';
  var menu = null, ancla = null;
  function estilo(){ if(D.getElementById('mav-idi-css')) return; var s = D.createElement('style'); s.id = 'mav-idi-css'; s.textContent = 'html.mav-espera body{visibility:hidden}#mav-idi{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 12px;border:1px solid rgba(250,204,21,.6);border-radius:999px;background:rgba(11,11,13,.92);color:#fff;font:700 13px/1 Urbanist,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;-webkit-tap-highlight-color:transparent}#mav-idi svg{color:#FACC15;flex:none}#mav-idi.mi-f{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));right:14px;z-index:900}#mav-idi.mi-n{position:absolute;top:50%;right:16px;transform:translateY(-50%);z-index:5}#mav-idi.mi-h{margin:0 10px 0 auto}#mav-idi svg{width:16px;height:16px;max-width:none;display:block;filter:none;animation:none}@media(max-width:640px){#mav-idi{height:34px;padding:0 10px;gap:5px;font-size:12px}#mav-idi.mi-n{right:9px}}@media(max-width:374px){#mav-idi svg{display:none}}#mav-idi:focus-visible,.mav-idi-m button:focus-visible{outline:2px solid #FACC15;outline-offset:2px}.mav-idi-m{position:fixed;z-index:2147483000;min-width:178px;padding:6px;border:1px solid rgba(250,204,21,.4);border-radius:16px;background:#121216;box-shadow:0 18px 50px rgba(0,0,0,.5);box-sizing:border-box}.mav-idi-m button{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:11px;background:none;color:#F4F4F6;font:600 15px/1.2 Urbanist,system-ui,sans-serif;text-align:left;cursor:pointer;box-sizing:border-box}.mav-idi-m button b{width:26px;color:#FACC15;font-weight:800;font-size:13px}.mav-idi-m button span{flex:1}.mav-idi-m button svg{color:#FACC15}.mav-idi-m button:hover,.mav-idi-m button[aria-selected=true]{background:rgba(250,204,21,.13)}'; (D.head || H).appendChild(s); }
  function boton(){
    var B2 = D.querySelectorAll('[data-idioma-btn]'), i;
    for(i = 0; i < B2.length; i++){ var c = B2[i].querySelector('.mi-c'); if(c && c.textContent !== l.toUpperCase()) c.textContent = l.toUpperCase(); }
    if(APP || !D.body || D.getElementById('mav-idi') || window !== window.top || window.MAV_SIN_BOTON) return;
    estilo(); var b = D.createElement('button'); b.type = 'button'; b.id = 'mav-idi'; b.setAttribute('data-idioma-btn', '1'); b.setAttribute('data-mav-no', '1'); b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Idioma · Language');
    b.innerHTML = MUNDO + '<span class="mi-c">' + l.toUpperCase() + '</span>';
    var h = D.querySelector('.mav-idi-sitio'); if(h){ b.className = 'mi-h'; h.appendChild(b); } else if((h = D.querySelector('.mv header .ayu'))){ b.className = 'mi-h'; h.parentNode.insertBefore(b, h); } else if((h = D.querySelector('.neon'))){ b.className = 'mi-n'; if(getComputedStyle(h).position === 'static') h.style.position = 'relative'; h.appendChild(b); } else if(D.readyState === 'loading') return; else { b.className = 'mi-f'; D.body.appendChild(b); }
    if(obs) obs.takeRecords();
  }
  function cierra(){ if(!menu) return; menu.remove(); menu = null; if(ancla){ ancla.setAttribute('aria-expanded', 'false'); } }
  function abre(b){
    estilo(); cierra(); ancla = b; menu = D.createElement('div'); menu.className = 'mav-idi-m'; menu.setAttribute('role', 'listbox'); menu.setAttribute('data-mav-no', '1'); menu.setAttribute('aria-label', 'Idioma · Language');
    menu.innerHTML = ORDEN.map(function(x){ return '<button type="button" role="option" lang="' + HTML[x] + '" data-l="' + x + '" aria-selected="' + (x === l) + '"><b>' + x.toUpperCase() + '</b><span>' + NOM[x] + '</span>' + (x === l ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>' : '') + '</button>'; }).join('');
    D.body.appendChild(menu); b.setAttribute('aria-expanded', 'true');
    var r = b.getBoundingClientRect(), W = H.clientWidth, w = menu.offsetWidth, h = menu.offsetHeight, y = r.bottom + 8;
    if(y + h > window.innerHeight - 8) y = Math.max(8, r.top - h - 8);
    menu.style.left = Math.round(Math.max(8, Math.min(W - w - 8, r.right - w))) + 'px'; menu.style.top = Math.round(y) + 'px';
    try{ menu.querySelector('[aria-selected=true]').focus({ preventScroll: true }); }catch(e){}
  }
  D.addEventListener('click', function(ev){
    var t = ev.target; if(!t || !t.closest) return; var b = t.closest('[data-idioma-btn]'), o = t.closest('.mav-idi-m [data-l]');
    if(o){ ev.preventDefault(); ev.stopPropagation(); var x = o.getAttribute('data-l'); cierra(); cambia(x); return; }
    if(b){ ev.preventDefault(); ev.stopPropagation(); if(menu) cierra(); else abre(b); return; }
    if(menu) cierra();
  }, true);
  D.addEventListener('keydown', function(ev){ if(!menu) return; if(ev.key === 'Escape'){ cierra(); if(ancla && ancla.isConnected) ancla.focus(); }
    else if(ev.key === 'ArrowDown' || ev.key === 'ArrowUp'){ ev.preventDefault(); var a = menu.querySelectorAll('button'), i = Array.prototype.indexOf.call(a, D.activeElement); a[(i + (ev.key === 'ArrowDown' ? 1 : a.length - 1)) % a.length].focus(); } }, true);
  window.addEventListener('scroll', function(){ cierra(); }, { passive: true }); window.addEventListener('resize', cierra);

  /* avisos del navegador (confirmar) también traducidos */
  ['confirm', 'alert'].forEach(function(k){ var f = window[k]; if(!f) return; window[k] = function(m){ var t = l !== 'es' && dic && typeof m === 'string' ? uno(m, null) : null; return f.call(window, t == null ? m : t); }; });

  var api = window.mavIdioma = { l: 'es', cambia: cambia, t: function(s){ return l === 'es' || !dic ? s : (uno(String(s), null) || s); }, faltan: faltan, nombres: NOM, original: function(e, k){ return e && e.__mav && e.__mav[k] ? e.__mav[k][0] : e && e.getAttribute(k); } };
  /* los correos de la cuenta (cambiar contraseña) llegan en el idioma elegido */
  ['submit', 'click'].forEach(function(k){ D.addEventListener(k, function(){ try{ if(window.firebase && firebase.apps.length && firebase.auth) firebase.auth().languageCode = l === 'pt' ? 'pt_br' : l; }catch(e){} }, true); });

  function arranca(){ elige(function(x){ usa(x); if(APP && window.parent !== window) try{ window.parent.postMessage({ mavline: 'idioma?' }, '*'); }catch(e){} }); }
  arranca();
  if(D.readyState === 'loading') D.addEventListener('DOMContentLoaded', function(){ if(listo){ rama(H); if(obs) obs.takeRecords(); boton(); } });
})();
