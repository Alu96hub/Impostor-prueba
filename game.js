'use strict';
/* ===================== CONFIGURACIÓN ===================== */
const INSTAGRAM = 'tu_usuario';          // ← pon tu usuario de Instagram (sin @)
const K_OPC = 'impostor_opciones';       // clave localStorage: opciones
const K_PARTIDA = 'impostor_partida';    // clave localStorage: partida en curso

/* ===================== UTILIDADES ===================== */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rnd = a => a[Math.floor(Math.random() * a.length)];
// Normaliza texto (minúsculas, sin tildes) para comparar palabras escritas a mano
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ===================== ESTADO ===================== */
// O = opciones guardadas; S = partida en curso (también se guarda); el resto es estado de pantalla
let O = Object.assign({ n: 4, bot: false, imp: 1, verRol: false, nombres: [], sets: [] }, leer(K_OPC, {}));
if (!O.sets.length) O.sets = SETS.map(s => s.id);
let S = leer(K_PARTIDA, null);
let vista = 'menu', modo = 'opciones', visto = false, verLista = false, sel = null, P = [];

const setActual = () => SETS.find(s => s.id === S.set);
const buscar = (set, t) => set.palabras.find(w => norm(w.p) === norm(t));
// Afinidad = cantidad de etiquetas compartidas entre dos palabras
const afin = (a, b) => (a && b) ? a.etiquetas.filter(t => b.etiquetas.includes(t)).length : 0;
const vivos = () => S.js.map((j, i) => i).filter(i => S.js[i].vivo);
const persistir = () => { if (S && S.fase !== 'fin') guardar(K_PARTIDA, S); else localStorage.removeItem(K_PARTIDA); };

/* ===================== LÓGICA DEL JUEGO ===================== */
function nueva() {
  const sets = SETS.filter(s => O.sets.includes(s.id) && s.palabras.length >= 2);
  if (!sets.length) { alert('Elegí al menos un set de palabras.'); return; }
  const nh = O.n - (O.bot ? 1 : 0), js = [];
  for (let i = 0; i < nh; i++) js.push({ n: (O.nombres[i] || '').trim() || 'Jugador ' + (i + 1), bot: false, vivo: true });
  if (O.bot) js.push({ n: 'Bot', bot: true, vivo: true });      // el bot siempre juega último
  const set = rnd(sets), w = rnd(set.palabras);
  // Palabra del impostor: una de las 3 más parecidas por etiquetas en común
  const sim = rnd(set.palabras.filter(x => x.p !== w.p).sort((a, b) => afin(w, b) - afin(w, a)).slice(0, 3));
  const imps = js.map((_, i) => i).sort(() => Math.random() - .5).slice(0, O.imp);
  js.forEach((j, i) => { j.imp = imps.includes(i); j.palabra = j.imp ? sim.p : w.p; });
  S = { fase: 'reveal', js, set: set.id, real: w.p, sim: sim.p, i: 0, ronda: 1, turno: 0, orden: [], dichas: [], votantes: [], vi: 0, votos: [] };
  visto = false; sel = null; vista = 'juego'; persistir();
}

function iniciarRonda() { S.orden = vivos(); S.turno = 0; S.fase = 'turnos'; avanzarBot(); }

// Si le toca al bot, dice su palabra solo; si ya jugaron todos, termina la ronda
function avanzarBot() {
  while (S.turno < S.orden.length && S.js[S.orden[S.turno]].bot) {
    S.dichas.push({ j: S.orden[S.turno], p: botPalabra(S.orden[S.turno]), r: S.ronda }); S.turno++;
  }
  if (S.turno >= S.orden.length) S.fase = 'finRonda';
}

// El bot elige una palabra relacionada con la suya (por etiquetas), sin repetir ni delatar las palabras clave
function botPalabra(b) {
  const set = setActual(), mia = buscar(set, S.js[b].palabra), dichas = S.dichas.map(d => norm(d.p));
  const c = set.palabras.filter(w => ![S.real, S.sim].includes(w.p) && !dichas.includes(norm(w.p)))
    .sort((x, y) => afin(mia, y) - afin(mia, x));
  return (rnd(c.slice(0, 3)) || { p: '...' }).p;
}

// El bot vota al jugador cuyas palabras menos se parecen a la suya; desempata por más votado y luego al azar
function botVota(b) {
  const set = setActual(), mia = buscar(set, S.js[b].palabra), cont = {};
  S.votos.forEach(x => cont[x.t] = (cont[x.t] || 0) + 1);
  const pun = i => { const d = S.dichas.filter(x => x.j === i); return d.length ? d.reduce((s, x) => s + afin(mia, buscar(set, x.p)), 0) / d.length : 0; };
  const cand = vivos().filter(i => i !== b), min = Math.min(...cand.map(pun));
  const sosp = cand.filter(i => pun(i) === min), may = Math.max(...sosp.map(i => cont[i] || 0));
  return rnd(sosp.filter(i => (cont[i] || 0) === may));
}

function iniciarVoto() { S.votantes = vivos().filter(i => !S.js[i].bot); S.vi = 0; S.votos = []; sel = null; S.fase = 'votar'; }

function cerrarVotacion() {
  const b = vivos().find(i => S.js[i].bot);
  if (b !== undefined) S.votos.push({ v: b, t: botVota(b) });   // el bot vota al final
  const c = {}; S.votos.forEach(x => c[x.t] = (c[x.t] || 0) + 1);
  const m = Math.max(...Object.values(c));
  S.elim = rnd(Object.keys(c).filter(k => c[k] === m).map(Number));   // empate: al azar
  S.js[S.elim].vivo = false; S.fase = 'resultado';
}

// Fin: inocentes ganan al descubrir a todos los impostores; impostores ganan si quedan 2 jugadores
function continuar() {
  const imp = vivos().filter(i => S.js[i].imp).length;
  if (imp === 0) { S.ganan = 'Inocentes'; S.fase = 'fin'; }
  else if (vivos().length <= 2) { S.ganan = imp > 1 ? 'Impostores' : 'Impostor'; S.fase = 'fin'; }
  else { S.ronda++; iniciarRonda(); }
}

/* ===================== VISTAS ===================== */
const vMenu = () => `<button data-act="jugar">Jugar</button><button class="sec" data-act="opc">Opciones</button><button class="sec" data-act="contacto">Contacto</button>`;

const vJugar = () => `<h2>Jugar</h2>
  ${S && S.fase !== 'fin' ? '<button data-act="continuar">Continuar partida anterior</button>' : ''}
  <button class="${S && S.fase !== 'fin' ? 'sec' : ''}" data-act="nuevaCfg">Nueva partida</button>
  <button class="sec" data-act="menu">Volver</button>`;

const vContacto = () => `<h2>Contacto</h2><p class="nota">Escribime por mensaje de Instagram con tus comentarios o ideas de mejora.</p>
  <a class="btn" href="https://ig.me/m/${esc(INSTAGRAM)}" target="_blank" rel="noopener">Enviar mensaje en Instagram</a>
  <button class="sec" data-act="menu">Volver</button>`;

function vConfig() {
  const nh = O.n - (O.bot ? 1 : 0), mx = Math.max(1, Math.floor((O.n - 1) / 2));
  O.imp = Math.min(O.imp, mx);
  let nom = ''; for (let i = 0; i < nh; i++) nom += `<input data-nom="${i}" maxlength="14" value="${esc(O.nombres[i] || '')}" placeholder="Jugador ${i + 1}">`;
  const sets = SETS.map(s => `<label class="chk"><input type="checkbox" data-set="${esc(s.id)}" ${O.sets.includes(s.id) ? 'checked' : ''}>${esc(s.nombre)} (${s.palabras.length})</label>`).join('');
  return `<h2>${modo === 'nueva' ? 'Nueva partida' : 'Opciones'}</h2>
  <div class="panel">
    <div class="fila"><span>Jugadores</span><div class="step"><button data-act="n-">−</button><b>${O.n}</b><button data-act="n+">+</button></div></div>
    <div class="fila"><span>Impostores (máx. ${mx})</span><div class="step"><button data-act="i-">−</button><b>${O.imp}</b><button data-act="i+">+</button></div></div>
    <label class="chk"><input type="checkbox" data-bot ${O.bot ? 'checked' : ''}>Jugar con bot (alguien anota las palabras en el celular)</label>
    <label class="chk"><input type="checkbox" data-ver ${O.verRol ? 'checked' : ''}>Avisar al impostor que lo es</label>
  </div>
  <div class="panel"><b>Nombres</b>${nom}${O.bot ? '<small>El bot se suma como último jugador.</small>' : ''}</div>
  <div class="panel"><b>Conjuntos de palabras</b>${sets || '<small>No hay sets cargados.</small>'}</div>
  ${modo === 'nueva' ? '<button data-act="comenzar">Comenzar</button><button class="sec" data-act="jugar">Volver</button>' : '<button data-act="menu">Guardar y volver</button>'}`;
}

// Lista de palabras dichas, con botón para mostrar/ocultar
function lista() {
  const bt = `<button class="sec" data-act="lista">${verLista ? 'Ocultar palabras' : 'Ver palabras dichas'}</button>`;
  if (!verLista) return bt;
  const li = S.dichas.map(d => `<li><b>${esc(S.js[d.j].n)}</b>: ${esc(d.p)} <small>(ronda ${d.r})</small></li>`).join('');
  return bt + `<div class="panel"><ul>${li || '<li>Todavía no hay palabras.</li>'}</ul></div>`;
}
const salir = '<button class="sec" data-act="menu">Salir al menú (se guarda)</button>';

function vJuego() {
  const hayBot = S.js.some(j => j.bot);
  if (S.fase === 'reveal') {
    const j = S.js[S.i], ult = !S.js.slice(S.i + 1).some(x => !x.bot);
    const cont = visto ? `<small>${j.imp && O.verRol ? 'Sos el IMPOSTOR · tu palabra' : 'Tu palabra'}</small><b>${esc(j.palabra)}</b>` : 'Tocá para ver tu palabra';
    return `<h2>${esc(j.n)}</h2><p class="nota">Pasale el celular a ${esc(j.n)}. Que nadie más mire.</p>
      <div class="carta ${visto ? 'abierta' : ''}" data-act="flip">${cont}</div>
      <button data-act="sigReveal">${ult ? 'Ocultar y empezar' : 'Ocultar y pasar al siguiente'}</button>${salir}`;
  }
  if (S.fase === 'turnos') {
    const j = S.js[S.orden[S.turno]];
    return `<h2>Ronda ${S.ronda}</h2><p>Turno de <b>${esc(j.n)}</b> (${S.turno + 1}/${S.orden.length})</p>
      ${hayBot ? `<input id="pal" maxlength="24" autocomplete="off" placeholder="Palabra que dijo ${esc(j.n)}">` : ''}
      <button data-act="dijo">${hayBot ? 'Anotar y seguir' : 'Ya dijo su palabra'}</button>${lista()}${salir}`;
  }
  if (S.fase === 'finRonda')
    return `<h2>Fin de la ronda ${S.ronda}</h2><p>¿Votan ahora o dan otra ronda?</p>
      <button data-act="votar">Votar</button><button class="sec" data-act="otra">Otra ronda</button>${lista()}${salir}`;
  if (S.fase === 'votar')
    return `<h2>Vota ${esc(S.js[S.votantes[S.vi]].n)}</h2><p class="nota">Tocá en la mesa al jugador que sospechás.</p>
      <p>${sel === null ? 'Sin selección' : 'Tu voto: <b>' + esc(S.js[sel].n) + '</b>'}</p>
      <button data-act="confirmar" ${sel === null ? 'disabled' : ''}>Confirmar voto</button>${lista()}${salir}`;
  if (S.fase === 'resultado') {
    const j = S.js[S.elim];
    return `<h2>${esc(j.n)} fue eliminado</h2><p>${j.imp ? '¡Era impostor!' : 'Era inocente.'}</p>
      <small>Votos: ${S.votos.map(x => esc(S.js[x.v].n) + ' → ' + esc(S.js[x.t].n)).join(' · ')}</small>
      <button data-act="continuar2">Continuar</button>`;
  }
  // fin
  return `<h2>Ganan: ${S.ganan}</h2>
    <div class="panel"><p>Palabra: <b>${esc(S.real)}</b></p><p>Palabra del impostor: <b>${esc(S.sim)}</b></p></div>
    <div class="panel"><ul>${S.js.map(j => `<li><b>${esc(j.n)}</b> — ${j.imp ? 'impostor' : 'inocente'} · ${esc(j.palabra)}</li>`).join('')}</ul></div>
    ${lista()}<button data-act="nueva2">Jugar de nuevo</button><button class="sec" data-act="menu">Volver al menú</button>`;
}

/* ===================== CANVAS: MESA DE JUGADORES ===================== */
// Dibuja a los jugadores en círculo (sentido horario = turno "hacia la derecha")
function mesa() {
  const c = $('#mesa');
  const ver = vista === 'juego' && S && ['turnos', 'finRonda', 'votar', 'resultado'].includes(S.fase);
  c.style.display = ver ? 'block' : 'none';
  if (!ver) return;
  const w = c.clientWidth, h = Math.min(w, 320), d = window.devicePixelRatio || 1;
  c.style.height = h + 'px'; c.width = w * d; c.height = h * d;
  const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
  const n = S.js.length, R = Math.min(w, h) / 2 - 30, r = Math.max(13, Math.min(24, R * Math.PI / n * .75));
  const actual = S.fase === 'turnos' ? S.orden[S.turno] : -1, votante = S.fase === 'votar' ? S.votantes[S.vi] : -1;
  P = []; g.textAlign = 'center';
  S.js.forEach((j, i) => {
    const a = -Math.PI / 2 + 2 * Math.PI * i / n, x = w / 2 + R * Math.cos(a), y = h / 2 + R * Math.sin(a);
    P.push({ x, y, r });
    const claro = j.vivo && (i === actual || i === votante || i === sel);
    g.beginPath(); g.arc(x, y, r, 0, 7);
    g.fillStyle = !j.vivo ? '#26323f' : i === sel ? '#7c9cff' : (i === actual || i === votante) ? '#4fc3f7' : '#1f5f8b';
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 8; g.fill(); g.shadowBlur = 0;
    g.fillStyle = claro ? '#04202f' : '#e8f4ff'; g.font = `bold ${Math.round(r)}px sans-serif`; g.textBaseline = 'middle';
    g.fillText(j.n[0].toUpperCase(), x, y + 1);
    g.font = '12px sans-serif'; g.textBaseline = 'top'; g.fillStyle = j.vivo ? '#cfe8ff' : '#6b7a8a';
    g.fillText(j.n.slice(0, 10), x, y + r + 3);
    if (!j.vivo) { g.strokeStyle = '#ff6b6b'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - r * .6, y - r * .6); g.lineTo(x + r * .6, y + r * .6); g.moveTo(x + r * .6, y - r * .6); g.lineTo(x - r * .6, y + r * .6); g.stroke(); }
  });
}

$('#mesa').addEventListener('click', e => {
  if (!S || S.fase !== 'votar') return;
  const b = e.target.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  const i = P.findIndex(p => Math.hypot(p.x - x, p.y - y) <= p.r + 8);
  if (i >= 0 && S.js[i].vivo && i !== S.votantes[S.vi]) { sel = i; draw(); }   // no se puede votar a sí mismo
});
window.addEventListener('resize', mesa);

/* ===================== EVENTOS ===================== */
const ir = (v, m) => () => { vista = v; if (m) modo = m; };
const ACC = {
  jugar: ir('jugar'), menu: ir('menu'), contacto: ir('contacto'), opc: ir('config', 'opciones'), nuevaCfg: ir('config', 'nueva'),
  continuar: () => { vista = 'juego'; visto = false; },
  comenzar: nueva, nueva2: nueva,
  'n+': () => { O.n = Math.min(20, O.n + 1); }, 'n-': () => { O.n = Math.max(3, O.n - 1); },
  'i+': () => { O.imp = Math.min(Math.floor((O.n - 1) / 2), O.imp + 1); }, 'i-': () => { O.imp = Math.max(1, O.imp - 1); },
  flip: () => { visto = !visto; },
  sigReveal: () => {
    visto = false; S.i++;
    while (S.i < S.js.length && S.js[S.i].bot) S.i++;
    if (S.i >= S.js.length) iniciarRonda();
  },
  dijo: () => {
    const hayBot = S.js.some(j => j.bot), inp = $('#pal');
    if (hayBot) { if (!inp.value.trim()) { inp.focus(); return false; } S.dichas.push({ j: S.orden[S.turno], p: inp.value.trim(), r: S.ronda }); }
    S.turno++; avanzarBot();
  },
  otra: () => { S.ronda++; iniciarRonda(); },
  votar: iniciarVoto,
  confirmar: () => { S.votos.push({ v: S.votantes[S.vi], t: sel }); sel = null; S.vi++; if (S.vi >= S.votantes.length) cerrarVotacion(); },
  continuar2: continuar,
  lista: () => { verLista = !verLista; }
};

$('#ui').addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (!a || a.disabled || !ACC[a.dataset.act]) return;
  if (ACC[a.dataset.act]() === false) return;
  guardar(K_OPC, O); persistir(); draw();
});

// Cambios en inputs de opciones (se guardan al instante, sin redibujar para no perder el foco)
$('#ui').addEventListener('input', e => {
  if (e.target.dataset.nom !== undefined) { O.nombres[+e.target.dataset.nom] = e.target.value; guardar(K_OPC, O); }
});
$('#ui').addEventListener('change', e => {
  const d = e.target.dataset;
  if (d.set !== undefined) O.sets = e.target.checked ? [...new Set([...O.sets, d.set])] : O.sets.filter(x => x !== d.set);
  else if (d.bot !== undefined) O.bot = e.target.checked;
  else if (d.ver !== undefined) O.verRol = e.target.checked;
  else return;
  guardar(K_OPC, O); draw();
});

/* ===================== DIBUJAR ===================== */
function draw() {
  const v = { menu: vMenu, jugar: vJugar, config: vConfig, contacto: vContacto, juego: vJuego }[vista];
  $('#ui').innerHTML = v();
  mesa();
}
draw();
