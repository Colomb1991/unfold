/* Unfold: la visita 3D leggera. La casa arriva gia' costruita (entra.json + entra.bin, scritti da
   strumenti/visita-leggera.js): qui ci sono solo il disegno e i comandi.
   Dall'alto: un dito ruota, due dita avvicinano e spostano, due tocchi avvicinano a un punto; gli stessi
   movimenti hanno i pulsanti in basso, e una guida con le mani disegnate li spiega la prima volta.
   Dentro, chi tocca lo schermo usa solo le due leve: a sinistra si cammina, a destra ci si gira e si guarda in alto e in
   basso; il dito sull'ambiente non muove niente. Col mouse le leve non ci sono: si trascina per guardarsi intorno, e si
   cammina con un clic sul pavimento o con le frecce. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var attesa = $('attesa'), stato = $('stato'), avanza = $('avanza');

  function fallito(testo) {
    stato.innerHTML = '';
    stato.appendChild(document.createTextNode(testo + ' '));
    var a = document.createElement('a'); a.href = './'; a.textContent = 'Torna alla pagina della casa';
    stato.appendChild(a);
    avanza.parentNode.style.display = 'none';
    attesa.classList.remove('via');
  }
  window.addEventListener('error', function (e) { if (!pronto) fallito('La visita non si è aperta (' + (e.message || 'errore') + ').'); });
  window.addEventListener('unhandledrejection', function (e) { if (!pronto) fallito('La visita non si è aperta (' + ((e.reason && e.reason.message) || 'errore') + ').'); });
  var pronto = false;
  if (!window.THREE) return fallito('La visita non si è caricata.');
  var T = window.THREE;

  /* ---------- scaricare ---------- */
  function scarica(url, da, a) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('manca ' + url);
      var totale = +r.headers.get('content-length') || 0;
      if (!r.body || !r.body.getReader || !totale) return r.arrayBuffer();
      var lettore = r.body.getReader(), pezzi = [], letti = 0;
      function avanti() {
        return lettore.read().then(function (x) {
          if (x.done) { var tutto = new Uint8Array(letti), o = 0; pezzi.forEach(function (p) { tutto.set(p, o); o += p.length; }); return tutto.buffer; }
          pezzi.push(x.value); letti += x.value.length;
          avanza.style.width = Math.round(da + (a - da) * Math.min(1, letti / totale)) + '%';
          return avanti();
        });
      }
      return avanti();
    });
  }

  /* ---------- texture dei pavimenti, ridisegnate dalla finitura ---------- */
  function rgb(hex) { var n = parseInt(String(hex).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function caso(seme) { var s = seme >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var texFatte = {};
  function texFinitura(f, anis) {
    var chiave = JSON.stringify(f);
    if (texFatte[chiave]) return texFatte[chiave];
    var S = 512, N = 8, c = document.createElement('canvas'); c.width = c.height = S;
    var x = c.getContext('2d'), a = rgb(f.chiaro), b = rgb(f.scuro), r = caso(chiave.length * 7919 + a[0] * 31 + b[2]);
    var mix = function (t, k) { k = k || 1; return 'rgb(' + Math.round((a[0] + (b[0] - a[0]) * t) * k) + ',' + Math.round((a[1] + (b[1] - a[1]) * t) * k) + ',' + Math.round((a[2] + (b[2] - a[2]) * t) * k) + ')'; };
    var p = S / N, i, j;
    if (f.tipo === 'legno') {
      // Otto doghe affiancate, due per ripetizione nel senso della lunghezza, giunti sfalsati.
      for (i = 0; i < N; i++) {
        var sfalso = Math.floor(r() * S / 2);
        for (j = -1; j < 2; j++) { x.fillStyle = mix(r()); x.fillRect(i * p, j * S / 2 + sfalso, p, S / 2); x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(i * p, j * S / 2 + sfalso, p, 1.2); }
        for (j = 0; j < 26; j++) { x.fillStyle = 'rgba(' + (r() < .5 ? '0,0,0' : '255,255,255') + ',' + (0.02 + r() * 0.035) + ')'; x.fillRect(i * p + r() * p, 0, 0.6 + r() * 1.4, S); }
        x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(i * p, 0, 1, S);
      }
    } else {
      var graniglia = /graniglia/.test(f.finitura || '');
      for (i = 0; i < N; i++) for (j = 0; j < N; j++) {
        // Due toni: una scacchiera appena mossa per le piastrelle, toni vicini per la graniglia.
        var t = graniglia ? 0.35 + r() * 0.3 : ((i + j) % 2 ? 0.7 : 0.26) + (r() - 0.5) * 0.24;
        x.fillStyle = mix(Math.max(0, Math.min(1, t))); x.fillRect(i * p, j * p, p, p);
      }
      if (graniglia) {
        for (i = 0; i < 9000; i++) {
          var q = r(), d = 0.6 + r() * 1.9;
          x.fillStyle = q < 0.4 ? 'rgba(255,250,242,' + (0.18 + r() * 0.3) + ')' : q < 0.75 ? 'rgba(40,32,26,' + (0.12 + r() * 0.22) + ')' : 'rgba(150,96,70,' + (0.15 + r() * 0.25) + ')';
          x.beginPath(); x.arc(r() * S, r() * S, d, 0, 6.2832); x.fill();
        }
      }
      x.fillStyle = graniglia ? 'rgba(60,50,42,.20)' : 'rgba(70,58,48,.30)';
      for (i = 0; i < N; i++) { x.fillRect(i * p, 0, 1.3, S); x.fillRect(0, i * p, S, 1.3); }
    }
    var tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.encoding = T.sRGBEncoding; tex.anisotropy = anis;
    texFatte[chiave] = tex;
    return tex;
  }
  /** Il quadro astratto del catalogo ("Forma"): lo stesso disegno del motore, che in Node non ha una tela su cui farlo. */
  function telaForma() {
    var cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = 512; cv.height = 768;
    c.fillStyle = '#e9e2d3'; c.fillRect(0, 0, 512, 768);
    c.fillStyle = '#77816f'; c.beginPath(); c.ellipse(230, 270, 135, 210, -0.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#b59879'; c.beginPath(); c.ellipse(350, 490, 130, 160, 0.65, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3a4238'; c.lineWidth = 5; c.beginPath(); c.moveTo(80, 680); c.bezierCurveTo(470, 320, 120, 450, 170, 100); c.stroke();
    return cv;
  }
  function texImmagine(d, anis, ridisegna) {
    var tex = d.disegno === 'forma' ? new T.CanvasTexture(telaForma()) : new T.Texture(), img = new Image();
    img.onload = function () { tex.image = img; tex.needsUpdate = true; ridisegna(); };
    // "uri": un'immagine gia' pronta, la fotografia di un pavimento (dentro il file) o di un quadro (un file accanto)
    if (!d.disegno) img.src = d.uri || 'data:image/png;base64,' + d.png;
    tex.wrapS = d.avvolgi[0] ? T.RepeatWrapping : T.ClampToEdgeWrapping; tex.wrapT = d.avvolgi[1] ? T.RepeatWrapping : T.ClampToEdgeWrapping;
    tex.repeat.set(d.ripeti[0], d.ripeti[1]); tex.offset.set(d.sposta[0], d.sposta[1]); tex.flipY = d.gira; tex.anisotropy = anis;
    if (d.srgb) tex.encoding = T.sRGBEncoding;
    return tex;
  }

  /* ---------- avvio ---------- */
  var dati, renderer, scena, cam, taglio, sole, lume, cielo;
  var soffitti = [], tappi = [], pavimenti = [];
  var modo = 'alto', sporco = true, inMoto = false;
  var orbita = { yaw: 0.6, pitch: 0.95, dist: 20, bersaglio: null, toccata: false };
  var passo = { x: 0, z: 0, yaw: 0, pitch: -0.14, meta: null, fermoDa: 0, stanza: '' };
  var tasti = {}, leva = { x: 0, y: 0, id: null }, segno;
  var anim = null, riparti = null, barraAlto = null, guida = null;
  var levaGiro = { x: 0, y: 0, id: null }, levaDestra = null; // la leva a destra: ci si gira (e si guarda in alto e in basso)

  // I dati della casa: entra.json ed entra.bin. Una casa con due varianti ne ha due coppie, e la pagina
  // dell'altra (entra-vuota.html) dice quale aprire con data-dati.
  var base = /^entra(-[a-z]+)?$/.test($('scena').getAttribute('data-dati') || '') ? $('scena').getAttribute('data-dati') : 'entra';
  Promise.all([fetch(base + '.json').then(function (r) { if (!r.ok) throw new Error('manca ' + base + '.json'); return r.json(); }), scarica(base + '.bin', 6, 88)])
    .then(function (v) { dati = v[0]; stato.textContent = 'Preparo le stanze…'; avanza.style.width = '92%'; return new Promise(function (ok) { setTimeout(function () { ok(v[1]); }, 30); }); })
    .then(costruisci)
    .catch(function (e) { fallito('La visita non si è aperta (' + (e && e.message ? e.message : 'errore') + ').'); });

  function costruisci(buf) {
    try { renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
    catch (e) { return fallito('Questo dispositivo non riesce a mostrare il 3D.'); }
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    renderer.localClippingEnabled = true;
    $('scena').appendChild(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); pronto = false; fallito('La visita si è interrotta: ricarica la pagina.'); });
    // Il telefono puo' togliere la grafica a una pagina che non si vede (si passa a WhatsApp) e poi ridargliela:
    // three rifa' da se' il suo stato, qui si toglie l'avviso e si ridisegna da dove si era.
    renderer.domElement.addEventListener('webglcontextrestored', function () { pronto = true; avanza.parentNode.style.display = ''; attesa.classList.add('via'); renderer.shadowMap.needsUpdate = true; ridisegna(); });
    var anis = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    scena = new T.Scene(); scena.background = new T.Color(0x0d151b);
    taglio = new T.Plane(new T.Vector3(0, -1, 0), 1.3);
    var mn = dati.ingombro.min, mx = dati.ingombro.max;
    var centro = new T.Vector3((mn[0] + mx[0]) / 2, 0, (mn[2] + mx[2]) / 2), raggio = Math.hypot(mx[0] - mn[0], mx[2] - mn[2]) / 2;
    orbita.bersaglio = centro.clone(); orbita.bersaglio.y = 0.5;

    var mats = dati.materiali.map(function (d) {
      var m = new T.MeshStandardMaterial({ roughness: d.r, metalness: d.m });
      m.color.setRGB(d.c[0], d.c[1], d.c[2]);
      if (d.m > 0.5) { m.metalness = 0.15; m.roughness = Math.min(d.r, 0.4); m.color.lerp(new T.Color(0.8, 0.8, 0.8), 0.55); } // senza un ambiente riflesso il metallo verrebbe nero
      if (d.t) { m.transparent = true; m.opacity = d.o; m.depthWrite = false; }
      m.side = d.s === 2 ? T.DoubleSide : d.s === 1 ? T.BackSide : T.FrontSide;
      if (d.e) { m.emissive.setRGB(d.e[0], d.e[1], d.e[2]); m.emissiveIntensity = Math.min(d.e[3], 1.2); }
      if (d.p) { m.polygonOffset = true; m.polygonOffsetFactor = d.p[0]; m.polygonOffsetUnits = d.p[1]; }
      if (d.f) { m.map = texFinitura(d.f, anis); m.color.setRGB(1, 1, 1); m.roughness = Math.max(d.r, 0.55); }
      else if (d.x >= 0 && dati.texture[d.x]) m.map = texImmagine(dati.texture[d.x], anis, ridisegna);
      m.clippingPlanes = [taglio]; m.clipShadows = true;
      return m;
    });
    var matTappo = new T.MeshBasicMaterial({ color: 0x5d5852, side: T.BackSide, clippingPlanes: [taglio], polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

    dati.gruppi.forEach(function (g) {
      var q = new Uint16Array(buf, g.p, g.nv * 3), pos = new Float32Array(g.nv * 3), i;
      for (i = 0; i < pos.length; i++) pos[i] = g.min[i % 3] + q[i] * g.sc[i % 3];
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new T.BufferAttribute(new Int8Array(buf, g.n, g.nv * 3), 3, true));
      if (g.u >= 0) geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(buf, g.u, g.nv * 2), 2));
      geo.setIndex(new T.BufferAttribute(g.i32 ? new Uint32Array(buf, g.i, g.ni) : new Uint16Array(buf, g.i, g.ni), 1));
      var mat = mats[g.m], mesh = new T.Mesh(geo, mat);
      mesh.matrixAutoUpdate = false;
      mesh.castShadow = !mat.transparent && g.c !== 'pavimento' && g.c !== 'lampada' && g.c !== 'dispositivo';
      mesh.receiveShadow = !mat.transparent;
      if (g.c === 'soffitto' || g.c === 'lampada') soffitti.push(mesh);
      if (g.c === 'pavimento') pavimenti.push(mesh);
      if (mat.transparent) mesh.renderOrder = 2;
      scena.add(mesh);
      if (g.c === 'muro') { var tappo = new T.Mesh(geo, matTappo); tappo.matrixAutoUpdate = false; tappi.push(tappo); scena.add(tappo); }
    });

    // Luce: cielo morbido ovunque, sole da sud-ovest con una sola mappa d'ombra, e un lume che
    // segue chi cammina per dare rilievo alle pareti vicine.
    cielo = new T.HemisphereLight(0xfff6ea, 0x857a70, 0.62); scena.add(cielo);
    sole = new T.DirectionalLight(0xfff0dc, 1.35);
    sole.position.set(centro.x - raggio * 0.55, raggio * 1.25, centro.z + raggio * 0.75); sole.target.position.copy(centro);
    sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048); sole.shadow.bias = -0.0004; sole.shadow.normalBias = 0.03;
    var oc = sole.shadow.camera; oc.left = -raggio * 1.05; oc.right = raggio * 1.05; oc.top = raggio * 1.05; oc.bottom = -raggio * 1.05; oc.near = 0.5; oc.far = raggio * 4; oc.updateProjectionMatrix();
    scena.add(sole); scena.add(sole.target);
    lume = new T.PointLight(0xffe9d2, 0, 13, 1.25); scena.add(lume);
    // Due luci deboli di taglio, senza ombra: senza di loro tutte le pareti avrebbero lo stesso
    // tono e gli angoli delle stanze non si leggerebbero.
    var lato1 = new T.DirectionalLight(0xdfe9ff, 0.42); lato1.position.set(1, 0.35, -0.6); scena.add(lato1);
    var lato2 = new T.DirectionalLight(0xffe2c4, 0.22); lato2.position.set(-0.7, 0.25, -1); scena.add(lato2);

    segno = new T.Mesh(new T.RingGeometry(0.16, 0.22, 32), new T.MeshBasicMaterial({ color: 0xF0763C, transparent: true, opacity: 0.9, depthTest: false }));
    segno.rotation.x = -Math.PI / 2; segno.visible = false; segno.renderOrder = 5; scena.add(segno);

    cam = new T.PerspectiveCamera(38, 1, 0.08, 200); cam.rotation.order = 'YXZ';
    var ing = dati.stanze.filter(function (s) { return s.id === dati.ingresso; })[0] || dati.stanze[0];
    if (dati.partenza) { passo.x = dati.partenza.x; passo.z = dati.partenza.z; passo.yaw = dati.partenza.yaw; }
    else { passo.x = ing.centro[0]; passo.z = ing.centro[1]; passo.yaw = libero(passo.x, passo.z, Math.atan2(-(centro.x - passo.x), -(centro.z - passo.z))); }

    // Sui telefoni in piedi la casa si mette per il lungo.
    orbita.yaw = (mx[2] - mn[2] > mx[0] - mn[0]) === (window.innerHeight > window.innerWidth) ? 0.5 : 0.5 + Math.PI / 2;

    var nav = $('stanze');
    dati.stanze.forEach(function (s) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = s.nome; b.dataset.id = s.id;
      b.onclick = function () { vaiIn(s); };
      nav.appendChild(b);
    });

    window.__visita = { passo: passo, orbita: orbita, cam: cam, dati: dati, scena: scena, ridisegna: ridisegna, libero: libero };
    comandi();
    misura(); inquadra();
    riparti = { yaw: orbita.yaw, pitch: orbita.pitch, x: orbita.bersaglio.x, z: orbita.bersaglio.z };
    var chiesto = new URLSearchParams(location.search), stanzaChiesta = dati.stanze.filter(function (s) { return s.id === chiesto.get('stanza'); })[0];
    metti(chiesto.get('vista') === 'dentro' || stanzaChiesta ? 'dentro' : 'alto');
    if (stanzaChiesta) vaiIn(stanzaChiesta);
    // ?da=x,z,gradi apre la visita in un punto preciso (metri, gradi dal nord del modello): per mandare una vista
    var da = (chiesto.get('da') || '').split(',').map(Number);
    if (da.length >= 2 && isFinite(da[0]) && isFinite(da[1])) { metti('dentro'); passo.x = da[0]; passo.z = da[1]; urti(passo); if (isFinite(da[2])) passo.yaw = da[2] * Math.PI / 180; passo.pitch = -0.06; dove(); }
    else if (chiesto.get('guarda') && isFinite(chiesto.get('guarda'))) { passo.yaw = Number(chiesto.get('guarda')) * Math.PI / 180; }
    renderer.shadowMap.needsUpdate = true;
    disegna();
    pronto = true;
    avanza.style.width = '100%';
    setTimeout(function () { attesa.classList.add('via'); }, 150);
    // La prima volta dall'alto si spiega come si muove la casa (?guida=1 la apre sempre, ?guida=0 mai).
    var g = chiesto.get('guida');
    if (modo === 'alto' && g !== '0' && (g === '1' || !guidaVista())) setTimeout(apriGuida, 600);
    window.addEventListener('resize', ridimensiona);
    window.addEventListener('orientationchange', function () { setTimeout(ridimensiona, 250); });
  }

  /* ---------- viste ---------- */
  function misura() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; if (modo === 'dentro') cam.fov = fovDentro(); cam.updateProjectionMatrix();
  }
  /** Lo schermo ha cambiato misura (telefono girato, barra del browser che sparisce): dentro casa la visuale resta quella. */
  function ridimensiona() { misura(); if (modo === 'alto' && !orbita.toccata) inquadra(); ridisegna(); }
  function posaOrbita() {
    var o = orbita, c = Math.cos(o.pitch);
    cam.position.set(o.bersaglio.x + Math.sin(o.yaw) * c * o.dist, o.bersaglio.y + Math.sin(o.pitch) * o.dist, o.bersaglio.z + Math.cos(o.yaw) * c * o.dist);
    cam.rotation.order = 'YXZ'; cam.lookAt(o.bersaglio);
  }
  /** Avvicina o allontana finche' la casa riempie lo schermo, lasciando posto ai comandi. */
  function inquadra() {
    var v = new T.Vector3(), k, i, sagoma = [];
    dati.muri.forEach(function (m) {
      var dx = m[2] - m[0], dz = m[3] - m[1], l = Math.hypot(dx, dz) || 1, ux = dx / l * m[4], uz = dz / l * m[4];
      [[m[0] - ux - uz, m[1] - uz + ux], [m[0] - ux + uz, m[1] - uz - ux], [m[2] + ux - uz, m[3] + uz + ux], [m[2] + ux + uz, m[3] + uz - ux]].forEach(function (q) { sagoma.push([q[0], 0, q[1]], [q[0], 1.3, q[1]]); });
    });
    cam.fov = 38; cam.updateProjectionMatrix();
    var basso = window.innerHeight > 500;
    for (k = 0; k < 6; k++) {
      posaOrbita(); cam.updateMatrixWorld(true);
      var mass = 0;
      for (i = 0; i < sagoma.length; i++) {
        v.set(sagoma[i][0], sagoma[i][1], sagoma[i][2]).project(cam);
        mass = Math.max(mass, Math.abs(v.x) / (basso ? 0.93 : 0.8), Math.abs(v.y - (basso ? 0.07 : 0.08)) / (basso ? 0.7 : 0.66));
      }
      orbita.dist *= mass;
    }
  }
  /** Leve lasciate: niente movimento e pomelli al centro, anche se il dito non si e' alzato sulla leva. */
  function lasciaLeve() {
    leva.id = levaGiro.id = null; leva.x = leva.y = levaGiro.x = levaGiro.y = 0;
    [$('leva'), levaDestra].forEach(function (el) { if (el && el.firstElementChild) el.firstElementChild.style.transform = ''; });
  }
  function metti(nuovo) {
    modo = nuovo;
    var alto = modo === 'alto';
    taglio.constant = alto ? 1.3 : 1000;
    soffitti.forEach(function (m) { m.visible = !alto; });
    tappi.forEach(function (m) { m.visible = alto; });
    cielo.intensity = alto ? 0.62 : 0.34; sole.intensity = alto ? 1.35 : 2.4; lume.intensity = alto ? 0 : 1.25;
    if (alto && !orbita.toccata) inquadra();
    cam.fov = alto ? 38 : fovDentro(); cam.near = alto ? 0.3 : 0.06; cam.updateProjectionMatrix();
    $('alto').setAttribute('aria-pressed', alto); $('dentro').setAttribute('aria-pressed', !alto);
    $('stanze').hidden = alto; $('leva').hidden = alto; if (levaDestra) levaDestra.hidden = alto; if (barraAlto) barraAlto.hidden = !alto;
    if (alto) lasciaLeve(); // nascoste con un dito sopra: rientrando non si cammina da soli
    if (!alto) anim = null;
    segno.visible = false; passo.meta = null;
    var a = $('aiuto'), tocco = matchMedia('(pointer: coarse)').matches;
    a.textContent = alto ? (tocco ? 'Un dito gira la casa · due dita la avvicinano e la spostano' : 'Trascina per girare · rotella per avvicinare · tasto destro per spostare')
      : (tocco ? 'Usa le due leve: a sinistra cammini, a destra ti giri' : 'Trascina per guardarti intorno · clic sul pavimento o frecce per camminare');
    a.classList.toggle('su', !alto); a.classList.toggle('alto', alto); a.classList.remove('via'); clearTimeout(metti.t); metti.t = setTimeout(function () { a.classList.add('via'); }, 6500);
    if (guida && !guida.hidden) a.classList.add('via');
    if (alto) $('dove').textContent = 'Vista dall\'alto'; else dove();
    renderer.shadowMap.needsUpdate = true;
    ridisegna();
  }
  /** Dentro casa: in orizzontale si devono vedere circa 60 gradi, anche col telefono in piedi. */
  function fovDentro() {
    var v = 2 * Math.atan(Math.tan(31 * Math.PI / 180) / cam.aspect) * 180 / Math.PI;
    return Math.max(62, Math.min(98, v));
  }
  function stanzaDi(x, z) {
    for (var k = 0; k < dati.stanze.length; k++) {
      var p = dati.stanze[k].poligono, dentro = false;
      for (var i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) dentro = !dentro;
      if (dentro) return dati.stanze[k];
    }
    return null;
  }
  function dove() {
    var s = stanzaDi(passo.x, passo.z), id = s ? s.id : '';
    if (id === passo.stanza && $('dove').textContent !== 'Vista dall\'alto') return;
    passo.stanza = id;
    $('dove').textContent = s ? s.nome : 'In casa';
    var b = $('stanze').children;
    for (var i = 0; i < b.length; i++) { var qui = b[i].dataset.id === id; b[i].setAttribute('aria-current', qui); if (qui && b[i].scrollIntoView) b[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: pronto ? 'smooth' : 'auto' }); }
  }
  function vaiIn(s) {
    var da = [passo.x, passo.z];
    var v = vistaStanza(s);
    passo.x = v.x; passo.z = v.z; passo.yaw = v.yaw; passo.meta = null; segno.visible = false;
    urti(passo);
    passo.pitch = -0.1;
    dove(); ridisegna();
  }

  /** Il punto da cui una stanza si vede meglio: quello da cui si vede l'angolo libero piu' lontano, come si fotografa
      una stanza (da un angolo verso l'altro; un bagno stretto dalla porta, per il lungo). Lontano da sanitari e da ante
      aperte che coprirebbero la vista. */
  function vistaStanza(s) {
    var c = s.centro, p = s.poligono, meglio = null, i, j, k, x, z, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (i = 0; i < p.length; i++) { x0 = Math.min(x0, p[i][0]); x1 = Math.max(x1, p[i][0]); z0 = Math.min(z0, p[i][1]); z1 = Math.max(z1, p[i][1]); }
    var vicini = dati.muri.filter(function (m) { return Math.max(m[0], m[2]) > x0 - 0.6 && Math.min(m[0], m[2]) < x1 + 0.6 && Math.max(m[1], m[3]) > z0 - 0.6 && Math.min(m[1], m[3]) < z1 + 0.6; });
    var ante = dati.ante || [], cose = dati.ingombri || [];
    var rett = function (r, x, z) { return Math.hypot(Math.max(r[0] - x, 0, x - r[2]), Math.max(r[1] - z, 0, z - r[3])); };
    // gli angoli della stanza, tirati di 60 cm verso il centro: sono i punti da vedere
    var mete = p.map(function (q) { var l = Math.hypot(c[0] - q[0], c[1] - q[1]) || 1, t = Math.min(0.6, l) / l; return [q[0] + (c[0] - q[0]) * t, q[1] + (c[1] - q[1]) * t]; });
    for (x = x0 + 0.05; x < x1; x += 0.15) {
      for (z = z0 + 0.05; z < z1; z += 0.15) {
        var qui = stanzaDi(x, z);
        if (!qui || qui.id !== s.id || aiMuri(x, z, vicini) < 0.22) continue;
        for (j = 0; j < cose.length && rett(cose[j], x, z) >= 0.22; j++);
        if (j < cose.length) continue;
        for (j = 0; j < ante.length && rett(ante[j], x, z) >= 0.3; j++); // ne' dentro ne' a ridosso di un'anta aperta
        if (j < ante.length) continue;
        var lontano = 0, verso = null;
        for (k = 0; k < mete.length; k++) {
          var L = Math.hypot(mete[k][0] - x, mete[k][1] - z), dir = Math.atan2(-(mete[k][0] - x), -(mete[k][1] - z));
          if (L > lontano && strada(x, z, dir, vicini, L) >= L - 0.1) { lontano = L; verso = dir; }
        }
        if (verso === null) continue;
        var yaw = verso, dc = Math.hypot(c[0] - x, c[1] - z);
        if (dc > 0.3) yaw = verso + angolo(Math.atan2(-(c[0] - x), -(c[1] - z)) - verso) / 2; // un po' verso il centro: si vede piu' stanza
        var punti = lontano;
        for (j = 0; j < ante.length; j++) {
          var r = ante[j], vx = (r[0] + r[2]) / 2 - x, vz = (r[1] + r[3]) / 2 - z;
          if (rett(r, x, z) < 1 && Math.abs(angolo(Math.atan2(-vx, -vz) - yaw)) < 0.6) { punti -= 5; break; } // anta davanti al naso
        }
        // Un mobile alto (armadio, scaffale, frigo) vicino e davanti copre la stanza; uno basso proprio sotto il naso la riempie.
        // Vale per le case salvate con l'altezza degli ingombri (il quinto numero): le altre restano com'erano.
        for (j = 0; j < cose.length; j++) {
          var o = cose[j]; if (o[4] === undefined) continue;
          var grande = o[4] >= 1.2, dq = rett(o, x, z), fino = grande ? 1.4 : 0.6;
          if (dq >= fino) continue;
          // Quanto e' davanti: si guardano il suo punto piu' vicino, gli spigoli e i mezzi lati.
          // Un punto pesa di piu' quanto piu' e' vicino e in mezzo alla vista; di lato, al bordo, quasi niente.
          var ax = (o[0] + o[2]) / 2, az = (o[1] + o[3]) / 2, peso = 0;
          var pp = [[Math.max(o[0], Math.min(o[2], x)), Math.max(o[1], Math.min(o[3], z))], [o[0], o[1]], [o[2], o[1]], [o[0], o[3]], [o[2], o[3]], [ax, o[1]], [ax, o[3]], [o[0], az], [o[2], az]];
          for (k = 0; k < pp.length; k++) {
            var ox = pp[k][0] - x, oz = pp[k][1] - z, dp = Math.hypot(ox, oz), fuori = Math.abs(angolo(Math.atan2(-ox, -oz) - yaw));
            if (dp < fino && fuori < 0.8) peso = Math.max(peso, (1 - dp / fino) * (1 - fuori / 0.8));
          }
          punti -= (grande ? 5 : 2) * peso;
        }
        if (!meglio || punti > meglio.punti) meglio = { x: x, z: z, yaw: yaw, punti: punti };
      }
    }
    return meglio || { x: c[0], z: c[1], yaw: libero(c[0], c[1]) };
  }
  function angolo(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  /** Il muro e' un rettangolo pieno lungo il suo asse, con le teste dritte come gli stipiti veri:
      s corre lungo il muro, t di traverso. Restituisce il punto del muro piu' vicino a (x, z).
      (Prima era una capsula: le teste tonde, larghe quanto mezzo muro, chiudevano i passaggi
      da 80 cm nei muri da 43, come le due entrate della cucina.) */
  function vicinoMuro(m, x, z) {
    var dx = m[2] - m[0], dz = m[3] - m[1], L = Math.hypot(dx, dz) || 1e-9, ux = dx / L, uz = dz / L;
    var s = (x - m[0]) * ux + (z - m[1]) * uz, t = (z - m[1]) * ux - (x - m[0]) * uz;
    var sc = Math.max(0, Math.min(L, s)), tc = Math.max(-m[4], Math.min(m[4], t));
    return { x: m[0] + ux * sc - uz * tc, z: m[1] + uz * sc + ux * tc, s: s, t: t, L: L, ux: ux, uz: uz };
  }
  /** Quanto manca alla faccia del muro piu' vicino (negativo se il punto e' dentro un muro). */
  function aiMuri(x, z, lista) {
    var meno = 1e9, i, m, q;
    lista = lista || dati.muri;
    for (i = 0; i < lista.length; i++) {
      m = lista[i]; q = vicinoMuro(m, x, z);
      if (Math.abs(q.t) <= m[4] && q.s >= 0 && q.s <= q.L) meno = Math.min(meno, -Math.min(m[4] - Math.abs(q.t), q.s, q.L - q.s));
      else meno = Math.min(meno, Math.hypot(x - q.x, z - q.z));
    }
    return meno;
  }
  /** Quanta strada libera c'e' guardando nella direzione a (fino a fin metri). */
  function strada(x, z, a, lista, fin) {
    fin = fin || 14;
    for (var d = 0.06; d < fin; d += 0.06) if (aiMuri(x - Math.sin(a) * d, z - Math.cos(a) * d, lista) < 0.02) return d;
    return fin;
  }

  /** La direzione con piu' strada libera davanti: si parte e si arriva guardando la casa, non un muro. */
  function libero(x, z, preferita) {
    var meglio = 0, quale = preferita || 0, k, a, d;
    for (k = 0; k < 24; k++) {
      a = k * Math.PI / 12;
      d = strada(x, z, a) + (preferita === undefined ? 0 : Math.cos(a - preferita) * 0.4); // a parita' vince la direzione gia' scelta
      if (d > meglio) { meglio = d; quale = a; }
    }
    return quale;
  }

  /* ---------- camminare ---------- */
  var RAGGIO = 0.2, RAGGIO_ANTA = 0.1;
  /** Spinge fuori dal rettangolo m = [x0, z0, x1, z1] chi gli sta a meno di r; chi e' dentro esce dal lato piu' vicino. */
  function scosta(p, m, r) {
    var cx = Math.max(m[0], Math.min(m[2], p.x)), cz = Math.max(m[1], Math.min(m[3], p.z)), d = Math.hypot(p.x - cx, p.z - cz);
    if (d < r && d > 1e-5) { p.x += (p.x - cx) / d * (r - d); p.z += (p.z - cz) / d * (r - d); return; }
    if (d > 1e-5) return;
    var e = [p.x - m[0], m[2] - p.x, p.z - m[1], m[3] - p.z], k = e.indexOf(Math.min.apply(null, e));
    if (k === 0) p.x = m[0] - r; else if (k === 1) p.x = m[2] + r; else if (k === 2) p.z = m[1] - r; else p.z = m[3] + r;
  }
  /** (x, z) cade dentro uno dei rettangoli [x0, z0, x1, z1] della lista? */
  function dentro(lista, x, z) {
    for (var i = 0; i < lista.length; i++) if (x > lista[i][0] && x < lista[i][2] && z > lista[i][1] && z < lista[i][3]) return true;
    return false;
  }
  function urti(p) {
    var giro, i, m, q, e, k, lato, spinta, d, ante = dati.ante || [];
    for (giro = 0; giro < 3; giro++) {
      for (i = 0; i < dati.muri.length; i++) {
        m = dati.muri[i]; q = vicinoMuro(m, p.x, p.z); d = Math.hypot(p.x - q.x, p.z - q.z);
        if (d > 1e-5) { if (d < RAGGIO) { p.x += (p.x - q.x) / d * (RAGGIO - d); p.z += (p.z - q.z) / d * (RAGGIO - d); } continue; }
        // Dentro il muro (o sul bordo): si esce dalla faccia piu' vicina, di lato o dalla testa.
        e = [m[4] - Math.abs(q.t), q.s, q.L - q.s]; k = e.indexOf(Math.min.apply(null, e)); spinta = e[k] + RAGGIO;
        if (k === 0) { lato = q.t >= 0 ? 1 : -1; p.x -= q.uz * lato * spinta; p.z += q.ux * lato * spinta; }
        else if (k === 1) { p.x -= q.ux * spinta; p.z -= q.uz * spinta; }
        else { p.x += q.ux * spinta; p.z += q.uz * spinta; }
      }
      for (i = 0; i < dati.ingombri.length; i++) scosta(p, dati.ingombri[i], RAGGIO);
      // Le ante aperte non si attraversano. Raggio piu' piccolo: l'anta sta di fianco al passaggio e la porta resta comoda.
      for (i = 0; i < ante.length; i++) scosta(p, ante[i], RAGGIO_ANTA);
    }
  }
  function cammina(dt) {
    var avanti = (tasti.ArrowUp || tasti.KeyW ? 1 : 0) - (tasti.ArrowDown || tasti.KeyS ? 1 : 0) - leva.y;
    var lato = (tasti.KeyD ? 1 : 0) - (tasti.KeyA ? 1 : 0) + leva.x;
    var gira = ((tasti.ArrowLeft || tasti.KeyQ ? 1 : 0) - (tasti.ArrowRight || tasti.KeyE ? 1 : 0)) * 1.6 - curvaLeva(levaGiro.x, 0.12) * 1.9;
    var su = -curvaLeva(levaGiro.y, 0.3) * 1.1; // leva a destra in su: si guarda in alto; soglia piu' alta, cosi' girandosi l'orizzonte resta fermo
    var mosso = false, vel = 1.7, px = passo.x, pz = passo.z;
    if (gira) { passo.yaw += gira * dt; mosso = true; }
    if (su) { passo.pitch = Math.max(-1.15, Math.min(1.15, passo.pitch + su * dt)); mosso = true; }
    if (avanti || lato) {
      passo.meta = null; segno.visible = false;
      var n = Math.max(1, Math.hypot(avanti, lato)), s = Math.sin(passo.yaw), c = Math.cos(passo.yaw);
      passo.x += (-s * avanti + c * lato) / n * vel * dt; passo.z += (-c * avanti - s * lato) / n * vel * dt;
      mosso = true;
    } else if (passo.meta) {
      var dx = passo.meta.x - passo.x, dz = passo.meta.z - passo.z, d = Math.hypot(dx, dz);
      if (d < 0.12) { passo.meta = null; segno.visible = false; }
      else { var st = Math.min(d, vel * 1.15 * dt); passo.x += dx / d * st; passo.z += dz / d * st; mosso = true; }
    }
    if (mosso) {
      urti(passo);
      if (passo.meta) { // contro un muro non si insiste
        if (Math.hypot(passo.x - px, passo.z - pz) < vel * dt * 0.15) { passo.fermoDa += dt; if (passo.fermoDa > 0.35) { passo.meta = null; segno.visible = false; } } else passo.fermoDa = 0;
      }
      dove();
    }
    return mosso || !!passo.meta;
  }
  /** Leva: niente sotto la soglia (il pollice non sta mai fermo al centro), poi piano vicino al centro e svelto in fondo. */
  function curvaLeva(v, soglia) { var a = Math.abs(v); return a <= soglia ? 0 : (v < 0 ? -1 : 1) * Math.pow((a - soglia) / (1 - soglia), 1.6); }

  /* ---------- disegno ---------- */
  var ultimo = 0;
  function ridisegna() { sporco = true; if (!inMoto) { inMoto = true; requestAnimationFrame(giro); } }
  function giro(ora) {
    var dt = Math.min(0.05, ultimo ? (ora - ultimo) / 1000 : 0.016); ultimo = ora;
    var ancora = false;
    if (anim) ancora = anima(ora);
    if (modo === 'dentro') ancora = cammina(dt) || ancora;
    if (sporco || ancora) { sporco = false; disegna(); }
    if (ancora) requestAnimationFrame(giro); else { inMoto = false; ultimo = 0; }
  }
  function disegna() {
    if (modo === 'alto') posaOrbita();
    else { cam.position.set(passo.x, 1.58, passo.z); cam.rotation.set(passo.pitch, passo.yaw, 0, 'YXZ'); lume.position.set(passo.x, 1.9, passo.z); }
    renderer.render(scena, cam);
  }

  /* ---------- dall'alto: pulsanti, due tocchi e guida ---------- */
  function statoOrbita() { return { yaw: orbita.yaw, pitch: orbita.pitch, dist: orbita.dist, x: orbita.bersaglio.x, z: orbita.bersaglio.z }; }
  /** Porta la vista dall'alto verso un'altra posa, senza scatti. */
  function vai(verso, ms) {
    var da = statoOrbita(), a = {}, k;
    for (k in da) a[k] = verso[k] === undefined ? da[k] : verso[k];
    a.dist = Math.max(2.5, Math.min(90, a.dist));
    anim = { da: da, a: a, t0: 0, dur: ms || 480 };
    ridisegna();
  }
  function anima(ora) {
    var A = anim, t, e;
    if (!A.t0) A.t0 = ora;
    t = Math.min(1, (ora - A.t0) / A.dur); e = t < 0.5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2;
    orbita.yaw = A.da.yaw + (A.a.yaw - A.da.yaw) * e;
    orbita.pitch = A.da.pitch + (A.a.pitch - A.da.pitch) * e;
    orbita.dist = A.da.dist * Math.pow(A.a.dist / A.da.dist, e);
    orbita.bersaglio.x = A.da.x + (A.a.x - A.da.x) * e; orbita.bersaglio.z = A.da.z + (A.a.z - A.da.z) * e;
    sporco = true;
    if (t >= 1) { anim = null; return false; }
    return true;
  }
  /** Mentre la casa si muove, il tocco successivo parte da dove arrivera': tre tocchi su + avvicinano tre volte. */
  function arrivo() { return anim ? anim.a : statoOrbita(); }
  function avvicina(k) { vai({ dist: arrivo().dist * k }); orbita.toccata = true; }
  /** Un ottavo di giro; verso -1 come trascinare verso destra (la casa gira in senso antiorario), +1 il contrario. */
  function gira(verso) { vai({ yaw: arrivo().yaw + verso * Math.PI / 4 }); orbita.toccata = true; }
  /** Torna alla vista di partenza: la casa intera, al centro, per il lungo. */
  function rimetti() {
    var ora = statoOrbita(), verso;
    anim = null;
    orbita.yaw = riparti.yaw; orbita.pitch = riparti.pitch; orbita.bersaglio.x = riparti.x; orbita.bersaglio.z = riparti.z;
    inquadra(); verso = statoOrbita();
    orbita.yaw = ora.yaw; orbita.pitch = ora.pitch; orbita.dist = ora.dist; orbita.bersaglio.x = ora.x; orbita.bersaglio.z = ora.z;
    verso.yaw += Math.round((ora.yaw - verso.yaw) / (2 * Math.PI)) * 2 * Math.PI; // la rotazione piu' corta
    vai(verso, 650); orbita.toccata = false;
  }
  /** Due tocchi su un punto della casa: ci si avvicina li'. */
  function avvicinaA(x, y) {
    var r = new T.Raycaster(), c, p, mn = dati.ingombro.min, mx = dati.ingombro.max;
    r.setFromCamera(new T.Vector2(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1), cam);
    c = r.intersectObjects(pavimenti, false); if (!c.length) return;
    p = c[0].point;
    vai({ x: Math.max(mn[0], Math.min(mx[0], p.x)), z: Math.max(mn[2], Math.min(mx[2], p.z)), dist: Math.max(5, arrivo().dist * 0.5) }, 600);
    orbita.toccata = true;
  }
  function guidaVista() { try { return localStorage.getItem('unfold-guida-alto') === '1'; } catch (x) { return false; } }
  function apriGuida() {
    if (!guida || modo !== 'alto') return;
    guida.hidden = false; $('aiuto').classList.add('via');
    var b = guida.querySelector('.guida__ok'); if (b && b.focus) { try { b.focus({ preventScroll: true }); } catch (x) {} }
  }
  function chiudiGuida() { guida.hidden = true; try { localStorage.setItem('unfold-guida-alto', '1'); } catch (x) {} }

  /** I disegni della guida (92 x 62): una mano vista dal dorso, il punto toccato in rame, le frecce del movimento.
      Col mouse: il mouse col tasto da usare acceso. */
  var MANI = {
    indice: [[24.5, 6.5], '<rect x="19" y="2" width="11" height="42" rx="5.5"/><rect x="29.5" y="30" width="10.5" height="18" rx="5.25"/><rect x="39" y="33" width="9.5" height="16" rx="4.75"/><rect x="47" y="37" width="8.5" height="14" rx="4.25"/><rect x="17" y="40" width="39" height="32" rx="12"/><rect x="-5.5" y="-28" width="11" height="28" rx="5.5" transform="translate(21 64) rotate(-50)"/><rect x="23" y="62" width="30" height="20" rx="6"/>'],
    due: [[22, 8.5, 33.5, 5.5], '<rect x="16.5" y="4" width="11" height="42" rx="5.5"/><rect x="28" y="1" width="11" height="44" rx="5.5"/><rect x="39" y="33" width="9.5" height="16" rx="4.75"/><rect x="47" y="37" width="8.5" height="14" rx="4.25"/><rect x="15" y="40" width="41" height="32" rx="12"/><rect x="-5.5" y="-28" width="11" height="28" rx="5.5" transform="translate(19 64) rotate(-50)"/><rect x="23" y="62" width="30" height="20" rx="6"/>'],
    pinza: [[57.9, 9.7, 10.2, 41.4], '<rect x="-5.5" y="-40" width="11" height="40" rx="5.5" transform="translate(44 44) rotate(22)"/><rect x="-5.5" y="-32" width="11" height="32" rx="5.5" transform="translate(34 58) rotate(-55)"/><rect x="47" y="33" width="10" height="17" rx="5"/><rect x="55.5" y="36" width="9" height="15" rx="4.5"/><rect x="63" y="40" width="8" height="13" rx="4"/><rect x="28" y="40" width="40" height="30" rx="12"/><rect x="35" y="62" width="28" height="20" rx="6"/>']
  };
  function punta(x, y, dx, dy) {
    var l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, s = '', k, a, c, q;
    for (k = -1; k <= 1; k += 2) { a = 0.5 * k; c = Math.cos(a); q = Math.sin(a); s += 'M' + (x - 5.5 * (ux * c - uy * q)).toFixed(1) + ' ' + (y - 5.5 * (uy * c + ux * q)).toFixed(1) + 'L' + x.toFixed(1) + ' ' + y.toFixed(1); }
    return s;
  }
  function retta(x1, y1, x2, y2, due) { return 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + punta(x2, y2, x2 - x1, y2 - y1) + (due ? punta(x1, y1, x1 - x2, y1 - y2) : ''); }
  function disegno(tipo) {
    var s = '', m, k, tx, ty, pt = function (x, y) { return '<circle class="alone" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7"/><circle class="pt" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.4"/>'; };
    var mano = function (nome, x, y, sc) { m = MANI[nome]; k = sc || 0.62; tx = x - m[0][0] * k; ty = y - m[0][1] * k; s += '<g class="mano" transform="translate(' + tx.toFixed(1) + ' ' + ty.toFixed(1) + ') scale(' + k + ')">' + m[1] + '</g>'; };
    var dito = function (i) { return [tx + m[0][i] * k, ty + m[0][i + 1] * k]; };
    var topo = function (acceso) {
      s += '<rect class="topo" x="34" y="7" width="24" height="40" rx="12"/><path class="topo" d="M46 7v14M34 21h24"/>';
      if (acceso === 'sinistro') s += '<path class="acceso" d="M45 8.2A11 11 0 0 0 35.2 19V20H45Z"/>';
      if (acceso === 'destro') s += '<path class="acceso" d="M47 8.2A11 11 0 0 1 56.8 19V20H47Z"/>';
      s += '<rect class="' + (acceso === 'rotella' ? 'acceso' : 'topo') + '" x="44" y="10.5" width="4" height="7.5" rx="2"/>';
    };
    if (tipo === 'gira') { mano('indice', 46, 24); s += pt(46, 24) + '<path class="fr" d="M26 24Q46 2 66 24' + punta(66, 24, 66 - 46, 24 - 2) + punta(26, 24, 26 - 46, 24 - 2) + '"/>'; }
    else if (tipo === 'pizzica') {
      mano('pinza', 60, 13); var a = dito(0), b = dito(2), dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
      s += pt(a[0], a[1]) + pt(b[0], b[1]) + '<path class="fr" d="' + retta((a[0] + ux * 7).toFixed(1), (a[1] + uy * 7).toFixed(1), +(a[0] + ux * 17).toFixed(1), +(a[1] + uy * 17).toFixed(1)) + retta((b[0] - ux * 7).toFixed(1), (b[1] - uy * 7).toFixed(1), +(b[0] - ux * 17).toFixed(1), +(b[1] - uy * 17).toFixed(1)) + '"/>';
    }
    else if (tipo === 'sposta') { mano('due', 41, 25); var p = dito(0), q = dito(2); s += pt(p[0], p[1]) + pt(q[0], q[1]) + '<path class="fr" d="' + retta(16, 12, 76, 12, true) + '"/>'; }
    else if (tipo === 'tocchi') { mano('indice', 46, 24); s += '<circle class="onda" cx="46" cy="24" r="11"/><circle class="onda" cx="46" cy="24" r="16.5" style="opacity:.5"/>' + pt(46, 24) + '<text class="due" x="66" y="12">2×</text>'; }
    else if (tipo === 'mouse-gira') { topo('sinistro'); s += '<path class="fr" d="' + retta(22, 55, 70, 55, true) + '"/>'; }
    else if (tipo === 'mouse-rotella') { topo('rotella'); s += '<path class="fr" d="' + retta(70, 12, 70, 42, true) + '"/>'; }
    else if (tipo === 'mouse-destro') { topo('destro'); s += '<path class="fr" d="' + retta(22, 55, 70, 55, true) + '"/>'; }
    else if (tipo === 'mouse-doppio') { topo('sinistro'); s += '<text class="due" x="64" y="16">2×</text>'; }
    return '<svg viewBox="0 0 92 62" aria-hidden="true">' + s + '</svg>';
  }
  var ICONE = {
    meno: 'M6 12h12', piu: 'M6 12h12M12 6v12',
    sinistra: 'M12 20A8 8 0 1 0 6.34 6.34M11.26 5.47L6.34 6.34L7.21 1.42',
    destra: 'M12 20A8 8 0 1 1 17.66 6.34M12.74 5.47L17.66 6.34L16.79 1.42',
    tutta: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'
  };
  function icona(nome, cl) { return '<svg' + (cl ? ' class="' + cl + '"' : '') + ' viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICONE[nome] + '"/></svg>'; }
  /** I pulsanti della vista dall'alto e la guida: tutto quello che si fa con le dita si fa anche coi pulsanti. */
  function pulsantiAlto() {
    var voci = [
      ['meno', 'Allontana', function () { avvicina(1 / 0.7); }], ['piu', 'Avvicina', function () { avvicina(0.7); }], null,
      ['sinistra', 'Gira a sinistra', function () { gira(-1); }], ['destra', 'Gira a destra', function () { gira(1); }], null,
      ['tutta', 'Tutta la casa', rimetti], ['guida', 'Come si usa', apriGuida]
    ];
    barraAlto = document.createElement('div'); barraAlto.className = 'comandi-alto'; barraAlto.id = 'comandi-alto';
    barraAlto.setAttribute('role', 'group'); barraAlto.setAttribute('aria-label', 'Muovi la casa');
    voci.forEach(function (v) {
      if (!v) { barraAlto.appendChild(document.createElement('i')); return; }
      var b = document.createElement('button'); b.type = 'button'; b.dataset.azione = v[0]; b.title = v[1]; b.setAttribute('aria-label', v[1]);
      b.innerHTML = ICONE[v[0]] ? icona(v[0]) : '<b aria-hidden="true">?</b>';
      b.addEventListener('click', v[2]);
      barraAlto.appendChild(b);
    });
    barraAlto.hidden = modo !== 'alto';
    document.body.appendChild(barraAlto);

    var tocco = matchMedia('(pointer: coarse)').matches;
    var righe = tocco
      ? [['gira', '<b>Un dito</b>: gira la casa'], ['pizzica', '<b>Due dita</b>, allargando o stringendo: avvicina e allontana'], ['sposta', '<b>Due dita insieme</b>: sposta la casa'], ['tocchi', '<b>Due tocchi</b> su una stanza: ti avvicini lì']]
      : [['mouse-gira', '<b>Trascina</b>: gira la casa'], ['mouse-rotella', '<b>Rotella</b>: avvicina e allontana'], ['mouse-destro', '<b>Tasto destro</b> e trascina: sposta la casa'], ['mouse-doppio', '<b>Doppio clic</b> su una stanza: ti avvicini lì']];
    guida = document.createElement('div'); guida.className = 'guida'; guida.id = 'guida'; guida.hidden = true;
    guida.setAttribute('role', 'dialog'); guida.setAttribute('aria-modal', 'true'); guida.setAttribute('aria-labelledby', 'guida-titolo');
    guida.innerHTML = '<div class="guida__carta"><h2 id="guida-titolo">Come si guarda la casa</h2><ul>'
      + righe.map(function (r) { return '<li>' + disegno(r[0]) + '<span>' + r[1] + '</span></li>'; }).join('')
      + '</ul><p class="guida__o">Oppure i pulsanti: <span>' + icona('meno', 'mini') + icona('piu', 'mini') + '</span> avvicina, <span>'
      + icona('sinistra', 'mini') + icona('destra', 'mini') + '</span> gira, <span>' + icona('tutta', 'mini') + '</span> tutta la casa.</p>'
      + '<button type="button" class="guida__ok">Ho capito</button></div>';
    guida.addEventListener('click', function (e) { if (e.target === guida || e.target.classList.contains('guida__ok')) chiudiGuida(); });
    document.body.appendChild(guida);
  }

  /* ---------- comandi ---------- */
  function comandi() {
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    var el = renderer.domElement, dita = {}, quante = 0, inizio = null, prima = null, raggioMira = new T.Raycaster(), v2 = new T.Vector2(), primoTocco = null;
    pulsantiAlto();
    $('alto').onclick = function () { metti('alto'); };
    $('dentro').onclick = function () { metti('dentro'); };
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    // Dentro casa, chi tocca lo schermo usa solo le due leve: il dito sull'ambiente non gira e non fa camminare. Prima girava
    // al contrario della leva, e bastava che il pollice partisse appena fuori dal cerchio per trovarsi girati dall'altra parte.
    // Vale solo dove le leve si vedono: col mouse (e dall'alto) resta tutto com'era.
    function soloLeve(e) { return modo === 'dentro' && e.pointerType !== 'mouse' && $('leva').offsetWidth > 0; }
    el.addEventListener('pointerdown', function (e) {
      if (soloLeve(e)) return;
      if (el.setPointerCapture) { try { el.setPointerCapture(e.pointerId); } catch (x) {} }
      dita[e.pointerId] = { x: e.clientX, y: e.clientY }; quante = Object.keys(dita).length;
      inizio = quante === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), mosso: 0, destro: e.button === 2 } : null; prima = null;
      if (modo === 'alto') anim = null; // chi tocca la casa la ferma dov'e'
    });
    el.addEventListener('pointermove', function (e) {
      var d = dita[e.pointerId]; if (!d) return;
      var dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY;
      if (inizio) inizio.mosso += Math.abs(dx) + Math.abs(dy);
      if (quante === 1) {
        if (modo === 'alto') {
          if (inizio && inizio.destro) sposta(dx, dy);
          else { orbita.yaw -= dx * 0.0065; orbita.pitch = Math.max(0.3, Math.min(1.5, orbita.pitch + dy * 0.005)); }
          orbita.toccata = true;
        } else if (soloLeve(e)) return; // dito rimasto giu' da prima di entrare
        else { passo.yaw += dx * 0.0052; passo.pitch = Math.max(-1.15, Math.min(1.15, passo.pitch + dy * 0.0042)); }
        ridisegna();
      } else if (quante === 2 && modo === 'alto') {
        var k = Object.keys(dita), a = dita[k[0]], b = dita[k[1]], dist = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (prima) { orbita.dist = Math.max(2.5, Math.min(90, orbita.dist * prima.dist / Math.max(dist, 1))); sposta(mx - prima.mx, my - prima.my); orbita.toccata = true; ridisegna(); }
        prima = { dist: dist, mx: mx, my: my };
      }
    });
    function su(e) {
      if (!dita[e.pointerId]) return;
      delete dita[e.pointerId]; quante = Object.keys(dita).length; prima = null;
      if (inizio && modo === 'dentro' && !soloLeve(e) && inizio.mosso < 9 && performance.now() - inizio.t < 450) tocco(e.clientX, e.clientY);
      if (inizio && modo === 'alto' && !inizio.destro && inizio.mosso < 9 && performance.now() - inizio.t < 320) { // due tocchi: ci si avvicina li'
        var ora = performance.now();
        if (primoTocco && ora - primoTocco.t < 400 && Math.hypot(e.clientX - primoTocco.x, e.clientY - primoTocco.y) < 40) { primoTocco = null; avvicinaA(e.clientX, e.clientY); }
        else primoTocco = { t: ora, x: e.clientX, y: e.clientY };
      }
      inizio = null;
    }
    el.addEventListener('pointerup', su); el.addEventListener('pointercancel', su);
    el.addEventListener('wheel', function (e) {
      e.preventDefault();
      if (modo === 'alto') { anim = null; orbita.dist = Math.max(2.5, Math.min(90, orbita.dist * Math.exp(e.deltaY * 0.0012))); orbita.toccata = true; }
      else { cam.fov = Math.max(40, Math.min(98, cam.fov + e.deltaY * 0.02)); cam.updateProjectionMatrix(); }
      ridisegna();
    }, { passive: false });
    function sposta(dx, dy) {
      var k = orbita.dist * 0.0016, s = Math.sin(orbita.yaw), c = Math.cos(orbita.yaw), mn = dati.ingombro.min, mx = dati.ingombro.max;
      orbita.bersaglio.x = Math.max(mn[0], Math.min(mx[0], orbita.bersaglio.x - (c * dx + s * dy) * k));
      orbita.bersaglio.z = Math.max(mn[2], Math.min(mx[2], orbita.bersaglio.z - (-s * dx + c * dy) * k));
    }
    function tocco(x, y) {
      v2.set(x / window.innerWidth * 2 - 1, -(y / window.innerHeight) * 2 + 1);
      raggioMira.setFromCamera(v2, cam);
      var colpi = raggioMira.intersectObjects(pavimenti, false);
      if (!colpi.length) return;
      var mx = colpi[0].point.x, mz = colpi[0].point.z, L = Math.hypot(mx - passo.x, mz - passo.z), ux = (mx - passo.x) / (L || 1), uz = (mz - passo.z) / (L || 1), d;
      // Il pavimento toccato puo' stare oltre un muro, un'anta aperta o un sanitario: il raggio li attraversa e trova
      // il pavimento dietro. Allora si va fin davanti all'ostacolo, e il segno sta li', non disegnato sopra.
      for (d = 0.05; d < L; d += 0.04) if (aiMuri(passo.x + ux * d, passo.z + uz * d) < -0.005 || dentro(dati.ante || [], passo.x + ux * d, passo.z + uz * d) || dentro(dati.ingombri, passo.x + ux * d, passo.z + uz * d)) break;
      if (d < L) { d -= RAGGIO + 0.05; if (d < 0.25) return; mx = passo.x + ux * d; mz = passo.z + uz * d; }
      passo.meta = { x: mx, z: mz }; passo.fermoDa = 0;
      urti(passo.meta); // la meta dove ci si puo' stare davvero: a un passo dal muro, non attaccata
      segno.position.set(passo.meta.x, 0.02, passo.meta.z); segno.visible = true;
      ridisegna();
    }
    window.addEventListener('keydown', function (e) {
      if (guida && !guida.hidden) { if (e.key === 'Escape' || e.key === 'Enter') { chiudiGuida(); e.preventDefault(); } return; }
      if (modo === 'alto') { // dall'alto: + e - avvicinano, le frecce girano
        if (e.key === '+' || e.key === '=') avvicina(0.7); else if (e.key === '-') avvicina(1 / 0.7);
        else if (e.code === 'ArrowLeft') gira(1); else if (e.code === 'ArrowRight') gira(-1); else return;
        e.preventDefault(); return;
      }
      if (modo !== 'dentro') return; if (/^(Arrow|Key[WASDQE])/.test(e.code)) { tasti[e.code] = true; e.preventDefault(); ridisegna(); } });
    window.addEventListener('keyup', function (e) { delete tasti[e.code]; });
    window.addEventListener('blur', function () { tasti = {}; lasciaLeve(); });

    // Due leve, come nei giochi: a sinistra si cammina, a destra ci si gira. Ognuna segue il suo dito, anche tutte e due insieme.
    var lv = $('leva');
    levaDestra = lv.cloneNode(true); levaDestra.id = 'leva-destra'; levaDestra.classList.add('leva--destra'); levaDestra.hidden = lv.hidden;
    document.body.appendChild(levaDestra);
    function attaccaLeva(el, stato) {
      var pomo = el.firstElementChild;
      function muovi(e) {
        var r = el.getBoundingClientRect(); if (!r.width) return; // leva nascosta
        var R = r.width / 2, dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R), d = Math.hypot(dx, dy), m = Math.min(d, R - 14);
        if (d > 0) { dx = dx / d * m; dy = dy / d * m; }
        pomo.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        stato.x = dx / (R - 14); stato.y = dy / (R - 14);
        ridisegna();
      }
      el.addEventListener('pointerdown', function (e) { stato.id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch (x) {} muovi(e); e.preventDefault(); });
      el.addEventListener('pointermove', function (e) { if (stato.id === e.pointerId) muovi(e); });
      function lascia(e) { if (stato.id !== e.pointerId) return; stato.id = null; stato.x = stato.y = 0; pomo.style.transform = ''; }
      el.addEventListener('pointerup', lascia); el.addEventListener('pointercancel', lascia); el.addEventListener('lostpointercapture', lascia);
    }
    attaccaLeva(lv, leva); attaccaLeva(levaDestra, levaGiro);

    // Con un pollice su una leva, il tocco di un altro dito su un pulsante non diventa un clic: per il
    // telefono e' un gesto a due dita. Allora il pulsante scatta al rilascio, se il dito non si e' spostato.
    var secondo = null, giaFatto = null;
    document.addEventListener('pointerdown', function (e) {
      var b = e.pointerType === 'touch' && !e.isPrimary && e.target.closest ? e.target.closest('button, a[href]') : null;
      secondo = b ? { id: e.pointerId, b: b, x: e.clientX, y: e.clientY } : null;
    }, true);
    document.addEventListener('pointerup', function (e) {
      var s = secondo; secondo = null;
      if (!s || s.id !== e.pointerId || s.b.disabled || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 12) return;
      var sotto = document.elementFromPoint(e.clientX, e.clientY);
      if (!sotto || !s.b.contains(sotto)) return;
      giaFatto = { b: s.b, t: performance.now() }; s.b.click();
    }, true);
    document.addEventListener('pointercancel', function (e) { if (secondo && secondo.id === e.pointerId) secondo = null; }, true);
    // Se il telefono il clic lo manda lo stesso, il pulsante non scatta due volte.
    document.addEventListener('click', function (e) {
      if (giaFatto && e.isTrusted && giaFatto.b.contains(e.target) && performance.now() - giaFatto.t < 700) { giaFatto = null; e.preventDefault(); e.stopPropagation(); }
    }, true);
  }
})();
