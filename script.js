(() => {
'use strict';

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const RUTA = 'imagenes/web/';
const porId = new Map(PRODUCTOS.map(p => [p.id, p]));
const soles = n => 'S/ ' + n.toLocaleString('es-PE', { maximumFractionDigits: 2 });
const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const dto = p => p.antes ? Math.floor((1 - p.precio / p.antes) * 100) : 0;
const wa = t => `https://wa.me/${TIENDA.whatsapp}?text=${encodeURIComponent(t)}`;
const SUAVE = 'cubic-bezier(.22,1,.36,1)';
const REBOTE = 'cubic-bezier(.3,1.5,.5,1)';
const animar = (el, kf, o) => el.animate(kf, quieto.matches ? { ...o, duration: 1, delay: 0 } : { easing: SUAVE, ...o });

const guardado = {
  leer(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  poner(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado */ } }
};
const lista = k => { const v = guardado.leer(k, []); return Array.isArray(v) ? v : []; };

/* ---------- Estado ---------- */
// "shoppingCart" es la clave de la versión anterior: los carritos ya guardados se conservan.
const carrito = new Map(lista('shoppingCart')
  .filter(x => x && porId.has(x.id) && !porId.get(x.id).servicio && x.quantity > 0)
  .map(x => [x.id, Math.min(99, Math.floor(x.quantity))]));
const favoritos = new Set(lista('favoritos').filter(id => porId.has(id)));
const comparar = new Set();
const PRECIO_MAX = Math.ceil(Math.max(...PRODUCTOS.map(p => p.precio)) / 50) * 50;
const PRECIO_MIN = Math.floor(Math.min(...PRODUCTOS.map(p => p.precio)) / 50) * 50 + 50;
const VACIO = { cat: 'todas', q: '', marca: '', max: PRECIO_MAX, oferta: false, orden: '' };
const filtro = { ...VACIO };

/* ==================================================================
   PANEL LED: matriz de puntos que enciende texto en ondas.
   Sólo pide fotogramas mientras algo cambia.
   ================================================================== */
const GLIFOS = {
  A: '0e11111f111111', C: '0e11101010110e', E: '1f10101e10101f', G: '0e11101711110f', L: '1010101010101f',
  M: '111b1515111111', O: '0e11111111110e', P: '1e11111e101010', R: '1e11111e141211', S: '0f10100e01011e',
  T: '1f040404040404', U: '1111111111110e', '?': '0e110102040004',
  0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202',
  5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c'
};
class Led {
  constructor(canvas, o) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.o = o; this.raton = null; this.texto = '';
    this.paso = this.paso.bind(this);
    canvas.addEventListener('tema', () => { this.sucio = true; this.arrancar(); });
    new ResizeObserver(() => this.medir()).observe(canvas);
    new IntersectionObserver(e => { this.visible = e[0].isIntersecting; this.arrancar(); }).observe(canvas);
  }
  medir() {
    const w = this.c.clientWidth, h = this.c.clientHeight;
    if (!w || !h) return;
    const d = Math.min(devicePixelRatio || 1, 2);
    this.c.width = w * d; this.c.height = h * d; this.x.setTransform(d, 0, 0, d, 0, 0);
    this.cols = this.o.cols(w); this.p = w / this.cols; this.filas = Math.ceil(h / this.p);
    const n = this.cols * this.filas;
    this.v = new Float32Array(n); this.t = new Float32Array(n); this.r = new Float32Array(n);
    this.escribir(this.texto, 0, true);
  }
  // origen: de dónde nace la onda (0 izquierda, 1 derecha)
  escribir(texto, origen = 0, ya = false) {
    this.texto = texto;
    if (!this.cols) return;
    this.t.fill(0);
    const letras = [...texto], n = letras.length;
    const k = Math.max(1, Math.min(this.o.escala || 3, Math.floor((this.cols - 4) / (n * 6 - 1))));
    const x0 = this.o.centrado ? Math.floor((this.cols - (n * 6 - 1) * k) / 2) : this.o.margen(this.cols);
    const y0 = this.o.arriba(this.filas, k, this.p);
    const punto = (gx, gy) => {
      for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
        const c = x0 + gx * k + a, f = y0 + gy * k + b;
        if (c >= 0 && c < this.cols && f >= 0 && f < this.filas) this.t[f * this.cols + c] = 1;
      }
    };
    letras.forEach((l, i) => {
      const base = l.normalize('NFD')[0], g = GLIFOS[base];
      if (!g) return;
      for (let f = 0; f < 7; f++) {
        const bits = parseInt(g.substr(f * 2, 2), 16);
        for (let c = 0; c < 5; c++) if (bits >> (4 - c) & 1) punto(i * 6 + c, f);
      }
      if (l !== base) { punto(i * 6 + 3, -2); punto(i * 6 + 2, -1.5 + (k === 1 ? .5 : 0)); }
    });
    const ox = origen * this.cols, v = quieto.matches || ya ? 0 : (this.o.onda || 7);
    for (let i = 0; i < this.r.length; i++) this.r[i] = v * Math.abs(i % this.cols - ox) + (v ? Math.random() * 90 : 0);
    if (ya || quieto.matches) this.v.set(this.t);
    this.inicio = performance.now(); this.sucio = true; this.arrancar();
  }
  mover(x, y) { this.raton = x == null ? null : [x, y]; this.sucio = true; this.arrancar(); }
  arrancar() { if (!this.raf && this.visible && this.cols && this.sucio) { this.antes = performance.now(); this.raf = requestAnimationFrame(this.paso); } }
  paso(ahora) {
    this.raf = 0;
    if (!this.visible) return;
    const dt = Math.max(0, Math.min(50, ahora - this.antes)), pas = ahora - this.inicio, a = 1 - Math.exp(-dt / 70);
    this.antes = ahora;
    let vivo = false;
    const { x, cols, p, v, t, r } = this, N = 10, cubos = Array.from({ length: N + 1 }, () => []);
    for (let i = 0; i < v.length; i++) {
      const falta = t[i] - v[i];
      if (Math.abs(falta) > .01) { vivo = true; if (pas > r[i]) v[i] += falta * a; } else v[i] = t[i];
      let b = v[i];
      if (this.raton) {
        const dx = (i % cols + .5) * p - this.raton[0], dy = (Math.floor(i / cols) + .5) * p - this.raton[1];
        const q = 1 - (dx * dx + dy * dy) / 16900;
        if (q > 0) b = Math.min(1, b + q * q * .7);
      }
      cubos[Math.round(b * N)].push(i);
    }
    x.clearRect(0, 0, this.c.clientWidth, this.c.clientHeight);
    const color = getComputedStyle(this.c).color;
    x.fillStyle = color;
    cubos.forEach((c, n) => {
      if (!c.length) return;
      const b = n / N, rad = p * (.13 + .29 * b);
      x.globalAlpha = (this.o.base ?? .2) + (1 - (this.o.base ?? .2)) * b;
      x.beginPath();
      for (const i of c) { const px = (i % cols + .5) * p, py = (Math.floor(i / cols) + .5) * p; x.moveTo(px + rad, py); x.arc(px, py, rad, 0, 6.283); }
      x.fill();
    });
    this.sucio = vivo;
    if (vivo) this.raf = requestAnimationFrame(this.paso);
  }
}

/* ==================================================================
   PORTADA: carrusel con resorte, se puede arrastrar a mitad de camino
   ================================================================== */
const portada = (() => {
  const raiz = $('#portada'), vit = $('#vitrina'), n = PORTADA.length, DURA = 6500;
  const led = new Led($('#led'), {
    cols: w => w < 720 ? 58 : 116, onda: 6, base: .17,
    margen: c => c < 100 ? 3 : 6,
    arriba: (f, k, p) => Math.max(4, Math.round((innerWidth < 720 ? 34 : 46) / p) + (k === 3 ? 0 : 2))
  });
  vit.innerHTML = PORTADA.map((s, i) => `<img src="${RUTA + s.img}" alt="" draggable="false" style="--k:${s.escala}" ${i ? 'fetchpriority="low"' : ''}>`).join('');
  const fotos = $$('img', vit);
  $('#p-tabs').innerHTML = PORTADA.map((s, i) => `<button type="button" data-i="${i}">${CATEGORIAS.find(c => c[0] === s.cat)[1]}<i></i></button>`).join('');
  const tabs = $$('#p-tabs button');

  let pos = 0, vel = 0, meta = 0, actual = -1, raf = 0, antes = 0, arrastre = null, pausado = quieto.matches, encima = false, gastado = 0;
  const mod = i => ((i % n) + n) % n;

  function pintar() {
    fotos.forEach((f, i) => {
      const o = mod(i - pos + n / 2) - n / 2, a = Math.abs(o);
      f.style.opacity = Math.max(0, 1 - a * 1.5);
      f.style.visibility = a > .7 ? 'hidden' : '';
      f.style.transform = quieto.matches ? `scale(${f.style.getPropertyValue('--k')})`
        : `translate3d(${o * 85}%,${a * 4}%,0) rotate(${o * 9}deg) scale(calc(var(--k) * ${1 - a * .25}))`;
    });
  }
  function paso(t) {
    const dt = Math.max(0, Math.min(.032, (t - antes) / 1000)); antes = t;
    if (!arrastre) {
      // Resorte: amortiguación .82, respuesta .5 s
      const w = 2 * Math.PI / .5;
      vel += (-w * w * (pos - meta) - 2 * .82 * w * vel) * dt; pos += vel * dt;
      if (Math.abs(pos - meta) < .0005 && Math.abs(vel) < .005) { pos = meta; vel = 0; pintar(); raf = 0; return; }
    }
    pintar(); raf = requestAnimationFrame(paso);
  }
  const mover = () => { if (!raf) { antes = performance.now(); raf = requestAnimationFrame(paso); } };

  function ir(m) {
    const dir = m >= meta ? 1 : 0; meta = m; gastado = 0;
    if (quieto.matches) { pos = m; pintar(); } else mover();
    const i = mod(m);
    if (i === actual) return;
    const primera = actual < 0; actual = i;
    const s = PORTADA[i], h = $('#p-titulo');
    led.escribir(s.led, dir);
    tabs.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    const desde = Math.min(...PRODUCTOS.filter(p => p.cat.includes(s.cat)).map(p => p.precio));
    h.innerHTML = s.titulo.split(' ').map(w => `<span>${esc(w)}</span>`).join(' ');
    $('#p-precio').textContent = 'Desde ' + soles(desde);
    $('#p-boton span').textContent = s.boton;
    if (!primera) {
      $$('span', h).forEach((e, j) => animar(e, [{ opacity: 0, transform: `translateX(${dir ? 28 : -28}px)` }, { opacity: 1, transform: 'none' }], { duration: 520, delay: j * 35, fill: 'backwards' }));
      animar($('#p-precio'), [{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 180, fill: 'backwards' });
    }
  }
  const icoPausa = () => { $('#p-pausa use').setAttribute('href', pausado ? '#i-play' : '#i-pausa'); $('#p-pausa').setAttribute('aria-label', pausado ? 'Reanudar la rotación' : 'Pausar la rotación'); };

  $('#p-tabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    let d = +b.dataset.i - mod(meta); if (d > n / 2) d -= n; if (d < -n / 2) d += n;
    ir(meta + d);
  });
  $('#p-pausa').addEventListener('click', () => { pausado = !pausado; icoPausa(); });
  $('#p-boton').addEventListener('click', () => irA({ cat: PORTADA[actual].cat }));

  raiz.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button')) return;
    arrastre = { x: e.clientX, y: e.clientY, p0: pos, h: [[e.timeStamp, e.clientX]], fijo: false };
  });
  raiz.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && !quieto.matches) { const r = raiz.getBoundingClientRect(); led.mover(e.clientX - r.left, e.clientY - r.top); }
    if (!arrastre) return;
    const dx = e.clientX - arrastre.x;
    if (!arrastre.fijo) {
      if (Math.abs(dx) < 8) return;
      arrastre.fijo = true; arrastre.x = e.clientX; arrastre.p0 = pos; raiz.setPointerCapture(e.pointerId); raiz.classList.add('arrastrando'); return;
    }
    arrastre.h.push([e.timeStamp, e.clientX]); if (arrastre.h.length > 6) arrastre.h.shift();
    pos = arrastre.p0 - dx / (vit.clientWidth * .85); mover();
  });
  const soltar = () => {
    if (!arrastre) return;
    const { h, fijo } = arrastre; arrastre = null; raiz.classList.remove('arrastrando');
    if (!fijo) return;
    const [a, b] = [h[0], h.at(-1)], v = b[0] > a[0] ? -(b[1] - a[1]) / (b[0] - a[0]) * 1000 / (vit.clientWidth * .85) : 0;
    vel = v;
    ir(Math.max(Math.round(meta) - 1, Math.min(Math.round(meta) + 1, Math.round(pos + v * .25))));
  };
  raiz.addEventListener('pointerup', soltar);
  raiz.addEventListener('pointercancel', soltar);
  raiz.addEventListener('pointerleave', () => { led.mover(null); encima = false; });
  raiz.addEventListener('pointerenter', e => { encima = e.pointerType === 'mouse'; });

  let visible = true;
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(raiz);
  setInterval(() => {
    if (!pausado && !encima && !arrastre && visible && !document.hidden && !raiz.contains(document.activeElement) && !$('dialog[open]')) gastado += 100;
    if (gastado >= DURA) ir(meta + 1);
    raiz.style.setProperty('--avance', gastado / DURA);
  }, 100);
  icoPausa(); ir(0); pintar();
  return { led };
})();

/* ==================================================================
   TARJETAS
   ================================================================== */
function precioHTML(p) {
  return `<p class="precio"><strong>${p.servicio ? '<small>Desde</small> ' : ''}${soles(p.precio)}</strong>${p.antes ? ` <s>${soles(p.antes)}</s>` : ''}</p>`;
}
function compraHTML(p) {
  if (p.servicio) return `<button class="btn linea" type="button" data-consultar="${p.id}">Consultar</button>`;
  const n = carrito.get(p.id);
  return n ? pasoHTML(p, n) : `<button class="btn azul" type="button" data-sumar="${p.id}">${ico('mas')}Añadir</button>`;
}
function pasoHTML(p, n) {
  return `<div class="paso" role="group" aria-label="Cantidad de ${esc(p.titulo)}"><button type="button" data-restar="${p.id}" aria-label="Quitar uno">${ico(n > 1 ? 'menos' : 'basura')}</button><b>${n}</b><button type="button" data-sumar="${p.id}" aria-label="Añadir uno">${ico('mas')}</button></div>`;
}
const corazon = p => `<button class="corazon" type="button" data-fav="${p.id}" aria-pressed="${favoritos.has(p.id)}" aria-label="Guardar ${esc(p.titulo)} en favoritos">${ico('corazon')}</button>`;
const sello = p => p.antes ? `<b class="sello">-${dto(p)}%</b>` : p.nuevo ? '<b class="sello nuevo">Nuevo</b>' : '';

function tarjeta(p) {
  const a = document.createElement('article');
  a.className = 'tarjeta'; a.dataset.id = p.id;
  a.innerHTML = `<div class="foto"><img src="${RUTA + p.img[0]}" alt="" loading="lazy" width="600" height="600">${sello(p)}${corazon(p)}</div>
    <p class="marca">${p.marca}</p><h3><button type="button" data-ver="${p.id}">${esc(p.titulo)}</button></h3><p class="corto">${esc(p.corto)}</p>
    ${precioHTML(p)}<div class="compra"><div data-compra="${p.id}">${compraHTML(p)}</div>
    ${p.servicio ? '' : `<button class="redondo cmp" type="button" data-cmp="${p.id}" aria-pressed="false" aria-label="Comparar ${esc(p.titulo)}" title="Comparar">${ico('comparar')}</button>`}</div>`;
  return a;
}

/* ---------- Ofertas ---------- */
const carril = $('#carril');
carril.append(...PRODUCTOS.filter(p => p.antes).map(tarjeta));

/* ---------- Catálogo con reordenamiento animado (FLIP) ---------- */
const rejilla = $('#rejilla'), nodos = new Map(PRODUCTOS.map(p => [p.id, tarjeta(p)]));
const indice = new Map(PRODUCTOS.map(p => [p.id, plano([p.titulo, p.marca, p.corto, p.texto, ...p.cat, ...Object.values(p.specs)].join(' '))]));
const coincide = (p, q) => plano(q).split(/\s+/).filter(Boolean).every(w => indice.get(p.id).includes(w.length > 4 ? w.replace(/e?s$/, '') : w));

// Relevancia: primero lo que coincide en el título o la categoría, luego lo que sólo lo menciona
const clave = new Map(PRODUCTOS.map(p => [p.id, plano([p.titulo, p.marca, ...p.cat].join(' '))]));
const porRelevancia = q => { const w = plano(q).split(/\s+/).filter(Boolean).map(x => x.length > 4 ? x.replace(/e?s$/, '') : x), n = p => w.filter(x => clave.get(p.id).includes(x)).length; return (a, b) => n(b) - n(a); };

function resultado() {
  const r = PRODUCTOS.filter(p => (filtro.cat === 'todas' || p.cat.includes(filtro.cat)) && (!filtro.marca || p.marca === filtro.marca)
    && p.precio <= filtro.max && (!filtro.oferta || p.antes) && coincide(p, filtro.q));
  const o = { asc: (a, b) => a.precio - b.precio, desc: (a, b) => b.precio - a.precio, dto: (a, b) => dto(b) - dto(a), az: (a, b) => a.titulo.localeCompare(b.titulo, 'es') }[filtro.orden];
  return o ? r.sort(o) : filtro.q ? r.sort(porRelevancia(filtro.q)) : r;
}
let primeraVez = true;
function filtrar() {
  const r = resultado(), previos = new Map();
  // Se mide la posición en pantalla (aunque siga en movimiento) para no dar saltos.
  if (!primeraVez) for (const el of rejilla.children) previos.set(el, el.getBoundingClientRect());
  rejilla.replaceChildren(...r.map(p => nodos.get(p.id)));
  if (!primeraVez) {
    const nuevas = [...rejilla.children].map(el => [el, el.getAnimations().forEach(a => a.id === 'flip' && a.cancel()), el.getBoundingClientRect()]);
    nuevas.forEach(([el, , b], i) => {
      const a = previos.get(el);
      if (a && (a.x !== b.x || a.y !== b.y)) { if (Math.abs(a.y - b.y) < innerHeight * 1.5) animar(el, [{ transform: `translate(${a.x - b.x}px,${a.y - b.y}px)` }, { transform: 'none' }], { duration: 480, id: 'flip' }); }
      else if (!a) animar(el, [{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: Math.min(i, 8) * 25, fill: 'backwards', id: 'flip' });
    });
  }
  $('#conteo').textContent = `${r.length} ${r.length === 1 ? 'resultado' : 'resultados'}`;
  $('#vacio').hidden = r.length > 0;
  if (!r.length) { vacioLed ||= new Led($('#vacio-led'), { cols: () => 23, centrado: true, escala: 1, arriba: () => 1, onda: 30 }); vacioLed.escribir('?'); $('#vacio-wa').href = wa(`Hola, ¿tienen ${filtro.q || filtro.marca || 'este producto'}?`); }
  primeraVez = false; controles(); guardarURL();
}
let vacioLed;

const chips = $('#chips');
chips.insertAdjacentHTML('beforeend', CATEGORIAS.map(([id, t]) => `<button type="button" data-cat="${id}">${t} <small>${id === 'todas' ? PRODUCTOS.length : PRODUCTOS.filter(p => p.cat.includes(id)).length}</small></button>`).join(''));
$('#f-marca').insertAdjacentHTML('beforeend', [...new Set(PRODUCTOS.map(p => p.marca))].sort().map(m => `<option>${m}</option>`).join(''));
Object.assign($('#f-precio'), { min: PRECIO_MIN, max: PRECIO_MAX, value: PRECIO_MAX });

function pildora() {
  const b = $('[aria-pressed=true]', chips), i = $('.pildora', chips);
  if (b) { i.style.width = b.offsetWidth + 'px'; i.style.height = b.offsetHeight + 'px'; i.style.transform = `translate(${b.offsetLeft}px,${b.offsetTop}px)`; }
}
function controles() {
  let act;
  $$('button', chips).forEach(b => { const s = b.dataset.cat === filtro.cat; b.setAttribute('aria-pressed', s); if (s) act = b; });
  pildora();
  if (act) chips.scrollTo({ left: act.offsetLeft - chips.clientWidth / 2 + act.offsetWidth / 2, behavior: quieto.matches ? 'auto' : 'smooth' });
  $('#f-marca').value = filtro.marca; $('#f-orden').value = filtro.orden; $('#f-oferta').checked = filtro.oferta;
  const pr = $('#f-precio'); pr.value = filtro.max; pr.style.setProperty('--p', (filtro.max - PRECIO_MIN) / (PRECIO_MAX - PRECIO_MIN) * 100 + '%');
  $('#f-precio-v').textContent = soles(filtro.max);
  const t = [];
  if (filtro.q) t.push(['q', `“${filtro.q}”`]);
  if (filtro.marca) t.push(['marca', filtro.marca]);
  if (filtro.max < PRECIO_MAX) t.push(['max', 'Hasta ' + soles(filtro.max)]);
  if (filtro.oferta) t.push(['oferta', 'Solo ofertas']);
  $('#activos').innerHTML = t.map(([k, x]) => `<button type="button" data-quita="${k}" aria-label="Quitar filtro ${esc(x)}">${esc(x)}${ico('cerrar')}</button>`).join('') + (t.length > 1 ? '<button type="button" class="todo" data-limpiar>Quitar todos</button>' : '');
}
function poner(c) { Object.assign(filtro, c); if ('q' in c) $('#q').value = filtro.q; filtrar(); }
function irA(c) { poner({ ...VACIO, ...c }); $('#catalogo').scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth' }); }

chips.addEventListener('click', e => { const b = e.target.closest('button'); if (b) poner({ cat: b.dataset.cat }); });
$('#f-marca').addEventListener('change', e => poner({ marca: e.target.value }));
$('#f-orden').addEventListener('change', e => poner({ orden: e.target.value }));
$('#f-oferta').addEventListener('change', e => poner({ oferta: e.target.checked }));
$('#f-precio').addEventListener('input', e => poner({ max: +e.target.value }));
new ResizeObserver(pildora).observe(chips);

/* ---------- La URL recuerda filtros y producto: se puede compartir ---------- */
function guardarURL(prod = fichaId) {
  const u = new URLSearchParams();
  for (const k in VACIO) if (filtro[k] !== VACIO[k]) u.set(k, filtro[k] === true ? '1' : filtro[k]);
  if (prod) u.set('producto', prod);
  try { history.replaceState(null, '', (u.size ? '?' + u : location.pathname) + (u.size ? '' : location.hash)); } catch { /* file:// */ }
}
var fichaId = null;

/* ==================================================================
   BUSCADOR
   ================================================================== */
{
  const q = $('#q'), ul = $('#sugerencias'), form = $('#buscador');
  let sel = -1;
  const marca = (t, b) => {
    const w = plano(b).split(/\s+/).filter(Boolean)[0], i = w ? plano(t).indexOf(w) : -1;
    return i < 0 ? esc(t) : esc(t.slice(0, i)) + `<mark>${esc(t.slice(i, i + w.length))}</mark>` + esc(t.slice(i + w.length));
  };
  const cerrar = () => { ul.hidden = true; sel = -1; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); };
  function abrir() {
    const v = q.value.trim();
    if (!v) return cerrar();
    const r = PRODUCTOS.filter(p => coincide(p, v)).sort(porRelevancia(v));
    ul.innerHTML = r.slice(0, 5).map((p, i) => `<li role="option" id="sg${i}" data-p="${p.id}"><img src="${RUTA + p.img[0]}" alt=""><span>${marca(p.titulo, v)}</span><b>${soles(p.precio)}</b></li>`).join('')
      + (r.length ? `<li role="option" id="sg${Math.min(5, r.length)}" class="ver"><span>Ver ${r.length === 1 ? 'el resultado' : `los ${r.length} resultados`} en el catálogo</span>${ico('flecha')}</li>` : '<li class="nada">Sin resultados. Prueba con una marca o categoría.</li>');
    sel = -1; ul.hidden = false; q.setAttribute('aria-expanded', 'true');
  }
  const elegir = li => { cerrar(); q.blur(); if (li?.dataset.p) verFicha(li.dataset.p, $('img', li)); else irA({ q: q.value.trim() }); };
  q.addEventListener('input', () => { abrir(); if (!q.value && filtro.q) poner({ q: '' }); });
  q.addEventListener('focus', abrir);
  q.addEventListener('keydown', e => {
    const o = $$('[role=option]', ul);
    if (e.key === 'Escape') { cerrar(); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !ul.hidden && o.length) {
      e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + o.length + (sel < 0 && e.key === 'ArrowUp' ? 1 : 0)) % o.length;
      o.forEach((x, i) => x.setAttribute('aria-selected', i === sel)); q.setAttribute('aria-activedescendant', o[sel].id);
    }
  });
  form.addEventListener('submit', e => { e.preventDefault(); elegir(sel >= 0 ? $$('[role=option]', ul)[sel] : null); });
  ul.addEventListener('pointerdown', e => e.preventDefault());
  ul.addEventListener('click', e => { const li = e.target.closest('[role=option]'); if (li) elegir(li); });
  form.addEventListener('focusout', e => { if (!form.contains(e.relatedTarget)) cerrar(); });
  document.addEventListener('keydown', e => { if (e.key === '/' && !e.target.closest('input,textarea,select') && !$('dialog[open]')) { e.preventDefault(); q.focus(); q.select(); } });
}

/* ==================================================================
   AVISOS, CAJONES Y CARRITO
   ================================================================== */
const avisos = $('#avisos');
function avisar(texto, deshacer) {
  // Con un diálogo abierto, el resto de la página está inerte: el aviso va dentro de él.
  ($$('dialog[open]').at(-1) || document.body).append(avisos);
  while (avisos.children.length > 1) avisos.firstChild.remove();
  const d = document.createElement('div'); d.className = 'aviso'; d.append(texto);
  let fin;
  const quitar = () => { clearTimeout(fin); animar(d, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(12px)' }], { duration: 200 }).finished.then(() => d.remove(), () => d.remove()); };
  if (deshacer) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Deshacer'; b.onclick = () => { deshacer(); quitar(); }; d.append(b); }
  avisos.append(d); animar(d, [{ opacity: 0, transform: 'translateY(24px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 420 });
  fin = setTimeout(quitar, deshacer ? 6000 : 2600);
}
const abrir = d => { if (!d.open) d.showModal(); };
$$('dialog').forEach(d => {
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cerrar]')) d.close(); });
  d.addEventListener('close', () => { if (d.contains(avisos)) document.body.append(avisos); });
});

// Los cajones se pueden arrastrar hacia la derecha para cerrarlos
$$('.cajon').forEach(d => {
  const hoja = $('.hoja', d), t = $('.tirador', d);
  let g = null;
  t.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; g = { x: e.clientX, h: [[e.timeStamp, e.clientX]] }; t.setPointerCapture(e.pointerId); hoja.style.transition = 'none'; });
  t.addEventListener('pointermove', e => {
    if (!g) return; const dx = e.clientX - g.x; g.dx = dx > 0 ? dx : dx * 20 / (20 - dx);
    g.h.push([e.timeStamp, e.clientX]); if (g.h.length > 5) g.h.shift(); hoja.style.transform = `translateX(${g.dx}px)`;
  });
  const fin = () => {
    if (!g) return; const [a, b] = [g.h[0], g.h.at(-1)], v = b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0;
    const cerrar = (g.dx || 0) + v * 250 > hoja.offsetWidth * .45; g = null; hoja.offsetWidth; hoja.style.transition = ''; hoja.style.transform = '';
    if (cerrar) d.close();
  };
  t.addEventListener('pointerup', fin); t.addEventListener('pointercancel', fin);
});

let totalVisto = 0, rafTotal;
function contarTotal(a) {
  cancelAnimationFrame(rafTotal);
  const el = $('#car-total'), de = totalVisto, t0 = performance.now();
  if (quieto.matches || !$('#carrito').open) { totalVisto = a; el.textContent = soles(a); return; }
  const f = t => { const k = Math.max(0, Math.min(1, (t - t0) / 400)), e = 1 - (1 - k) ** 3; totalVisto = Math.round(de + (a - de) * e); el.textContent = soles(totalVisto); if (k < 1) rafTotal = requestAnimationFrame(f); };
  rafTotal = requestAnimationFrame(f);
}
const linea = (p, extra) => `<div class="linea-p" data-l="${p.id}"><img src="${RUTA + p.img[0]}" alt=""><div><button class="nombre" type="button" data-ver="${p.id}">${esc(p.titulo)}</button><p>${p.servicio ? 'Desde ' : ''}${soles(p.precio)}</p>${extra}</div></div>`;
const nada = (i, t, s) => `<div class="nada-aun">${ico(i)}<h3>${t}</h3><p>${s}</p><button class="btn azul" type="button" data-explorar>Ver catálogo</button></div>`;

function pintarCarrito(id) {
  const items = [...carrito].map(([i, n]) => [porId.get(i), n]);
  const n = items.reduce((s, x) => s + x[1], 0), total = items.reduce((s, [p, c]) => s + p.precio * c, 0), ahorro = items.reduce((s, [p, c]) => s + ((p.antes || p.precio) - p.precio) * c, 0);
  guardado.poner('shoppingCart', items.map(([p, c]) => ({ id: p.id, quantity: c })));
  cuenta('car', n); contarTotal(total);
  $('#car-ahorro').textContent = ahorro ? `Ahorras ${soles(ahorro)} con las ofertas` : '';
  $('#car-resumen').hidden = !n;
  // Conserva el foco del teclado al volver a pintar los botones de cantidad
  const f = document.activeElement, clave = f?.dataset?.sumar ? 'sumar' : f?.dataset?.restar ? 'restar' : '', caja = clave && f.closest('.lineas,[data-compra]');
  $('#car-lineas').innerHTML = n ? items.map(([p, c]) => linea(p, `<div class="fila">${pasoHTML(p, c)}<b>${soles(p.precio * c)}</b></div>`)).join('') : nada('carrito', 'Tu carrito está vacío', 'Añade productos y envíanos el pedido por WhatsApp.');
  $$('[data-compra]').forEach(e => { if (!id || e.dataset.compra === id) e.innerHTML = compraHTML(porId.get(e.dataset.compra)); });
  if (caja && caja.isConnected) (caja.querySelector(`[data-${clave}="${id}"]`) || caja.querySelector(`[data-sumar="${id}"]`) || $('button', caja))?.focus({ preventScroll: true });
}
function cuenta(k, n) {
  $$(`[data-cuenta=${k}]`).forEach(e => {
    if (e.textContent !== String(n) && n && e.textContent !== '') animar(e, [{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 380, easing: REBOTE });
    e.textContent = n; e.hidden = !n;
  });
}
function cambiar(id, d) {
  const antes = carrito.get(id) || 0, n = Math.min(99, antes + d);
  if (n > 0) carrito.set(id, n);
  else {
    const copia = [...carrito]; carrito.delete(id);
    avisar('Producto quitado del carrito', () => { carrito.clear(); copia.forEach(([k, v]) => carrito.set(k, v)); pintarCarrito(); });
  }
  pintarCarrito(id);
}
// La foto vuela en arco hasta el carrito
function volar(img) {
  const dest = $$('[data-abrir=carrito]').find(b => b.offsetParent);
  if (quieto.matches || !img || !dest || $('#carrito').open) return;
  const a = img.getBoundingClientRect(), b = dest.getBoundingClientRect(), caja = document.createElement('div'), c = img.cloneNode();
  c.removeAttribute('loading'); c.removeAttribute('style'); caja.className = 'vuelo'; caja.append(c); caja.style.cssText = `left:${a.x}px;top:${a.y}px;width:${a.width}px;height:${a.height}px`;
  (img.closest('dialog') || document.body).append(caja);
  const dx = b.x + b.width / 2 - a.x - a.width / 2, dy = b.y + b.height / 2 - a.y - a.height / 2;
  caja.animate([{ transform: 'none' }, { transform: `translateX(${dx}px)` }], { duration: 620, easing: 'cubic-bezier(.4,0,.7,1)', fill: 'forwards' });
  c.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .7 }, { transform: `translateY(${dy}px) scale(.08)`, opacity: .4 }], { duration: 620, easing: 'cubic-bezier(.3,-.35,.6,1)', fill: 'forwards' })
    .finished.then(() => { caja.remove(); dest.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 340, easing: REBOTE }); });
}
function pintarFavoritos() {
  guardado.poner('favoritos', [...favoritos]); cuenta('fav', favoritos.size);
  $$('[data-fav]').forEach(b => b.setAttribute('aria-pressed', favoritos.has(b.dataset.fav)));
  $('#fav-lineas').innerHTML = favoritos.size ? [...favoritos].map(i => porId.get(i)).map(p => linea(p, `<div class="fila"><div data-compra="${p.id}">${compraHTML(p)}</div><button class="redondo" type="button" data-fav="${p.id}" aria-pressed="true" aria-label="Quitar de favoritos">${ico('basura')}</button></div>`)).join('')
    : nada('corazon', 'Aún no guardas nada', 'Toca el corazón de un producto para tenerlo a mano.');
}
$('#car-pedir').addEventListener('click', () => {
  const l = [...carrito].map(([i, n]) => `• ${n} x ${porId.get(i).titulo}: ${soles(porId.get(i).precio * n)}`);
  const total = [...carrito].reduce((s, [i, n]) => s + porId.get(i).precio * n, 0);
  window.open(wa(`Hola Matrix, quiero hacer este pedido:\n${l.join('\n')}\n\nTotal: ${soles(total)}\nEntrega: ${$('[name=entrega]:checked').value}`), '_blank', 'noopener');
});

/* ==================================================================
   FICHA DE PRODUCTO: la foto crece desde la tarjeta y vuelve a ella
   ================================================================== */
const ficha = $('#ficha');
let origen = null;
function volarFoto(de, a, img, luego) {
  const f = document.createElement('img'); f.src = img.src; f.className = 'fantasma'; f.alt = '';
  f.style.cssText = `left:${a.x}px;top:${a.y}px;width:${a.width}px;height:${a.height}px`;
  ficha.append(f); img.style.visibility = 'hidden';
  const fin = () => { f.remove(); img.style.visibility = ''; luego?.(); };
  f.animate([{ transform: `translate(${de.x - a.x}px,${de.y - a.y}px) scale(${de.width / a.width},${de.height / a.height})` }, { transform: 'none' }], { duration: 460, easing: SUAVE }).finished.then(fin, fin);
}
function verFicha(id, img) {
  const p = porId.get(id); if (!p) return;
  const ya = ficha.open; $('#carrito').close(); $('#favoritos').close();
  const rel = PRODUCTOS.filter(x => x !== p && x.cat.some(c => p.cat.includes(c))).slice(0, 3);
  fichaId = id; origen = ya ? null : img;
  $('#ficha-c').innerHTML = `<button class="redondo cerrar" data-cerrar type="button" aria-label="Cerrar">${ico('cerrar')}</button>
  <div class="visor"><button class="lupa" type="button" aria-label="Ampliar imagen" aria-pressed="false"><img src="${RUTA + p.img[0]}" alt="${esc(p.titulo)}"></button>${p.dibujo ? '<p>Ilustración referencial</p>' : ''}
    ${p.img.length > 1 ? `<div class="minis">${p.img.map((s, i) => `<button type="button" data-foto="${s}" aria-pressed="${!i}" aria-label="Foto ${i + 1}"><img src="${RUTA + s}" alt=""></button>`).join('')}</div>` : ''}</div>
  <div class="datos"><p class="marca">${p.marca}</p><h2 id="ficha-t">${esc(p.titulo)}</h2>${precioHTML(p)}${p.antes ? `<p class="ahorro">Ahorras ${soles(p.antes - p.precio)}</p>` : ''}
    <p>${esc(p.texto)}</p><dl>${Object.entries(p.specs).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <div class="fila"><div data-compra="${p.id}">${compraHTML(p)}</div>${p.servicio ? '' : `<a class="btn linea" target="_blank" rel="noopener" href="${esc(wa(`Hola, me interesa: ${p.titulo} (${soles(p.precio)}). ¿Tienen stock?`))}">${ico('wa')}Preguntar</a>`}${corazon(p)}<button class="redondo" type="button" data-compartir="${p.id}" aria-label="Compartir">${ico('compartir')}</button></div></div>
  ${rel.length ? `<div class="relacionados"><h3>También te puede servir</h3><div>${rel.map(r => `<button type="button" data-ver="${r.id}"><img src="${RUTA + r.img[0]}" alt=""><span>${esc(r.titulo)}<b>${soles(r.precio)}</b></span></button>`).join('')}</div></div>` : ''}`;
  const de = !ya && img?.getBoundingClientRect(); abrir(ficha); $('#ficha-c').scrollTop = 0; guardarURL();
  const grande = $('.lupa img', ficha);
  if (de && de.width && !quieto.matches && innerWidth >= 720) { // en móvil la hoja ya sube desde abajo
    const h = $('#ficha-c'); h.style.transition = 'none'; const r = grande.getBoundingClientRect(); // tamaño final, sin la escala de entrada
    h.offsetWidth; h.style.transition = ''; if (r.width) volarFoto(de, r, grande);
  } else if (ya) animar($('#ficha-c'), [{ opacity: .2 }, { opacity: 1 }], { duration: 260 });
}
ficha.addEventListener('close', () => {
  fichaId = null; guardarURL(); $$('.fantasma', ficha).forEach(f => f.remove());
  if (origen?.isConnected && !quieto.matches) animar(origen, [{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 420 });
  origen = null;
});
ficha.addEventListener('pointermove', e => {
  const l = e.target.closest('.lupa'); if (!l || e.pointerType !== 'mouse') return;
  const r = l.getBoundingClientRect(); l.style.setProperty('--x', (e.clientX - r.x) / r.width * 100 + '%'); l.style.setProperty('--y', (e.clientY - r.y) / r.height * 100 + '%');
});

/* ==================================================================
   COMPARADOR
   ================================================================== */
function pintarComparar() {
  const b = $('#bandeja'); b.hidden = !comparar.size; document.body.classList.toggle('con-bandeja', comparar.size > 0);
  $$('[data-cmp]').forEach(x => x.setAttribute('aria-pressed', comparar.has(x.dataset.cmp)));
  $('#bandeja-items').innerHTML = [...comparar].map(i => porId.get(i)).map(p => `<button type="button" data-cmp="${p.id}" aria-label="Quitar ${esc(p.titulo)}"><img src="${RUTA + p.img[0]}" alt="">${ico('cerrar')}</button>`).join('') + (comparar.size < 2 ? '<span>Elige otro para comparar</span>' : '');
  $('#bandeja-ver').disabled = comparar.size < 2;
}
function tablaComparar() {
  const ps = [...comparar].map(i => porId.get(i)), claves = [...new Set(ps.flatMap(p => Object.keys(p.specs)))], min = Math.min(...ps.map(p => p.precio)), solo = $('#cmp-dif').checked;
  const filas = claves.map(k => [k, ps.map(p => p.specs[k] || '—')]).filter(([, v]) => !solo || new Set(v).size > 1);
  $('#cmp-tabla').innerHTML = `<table><thead><tr><td></td>${ps.map(p => `<th scope="col"><img src="${RUTA + p.img[0]}" alt=""><button type="button" data-ver="${p.id}">${esc(p.titulo)}</button></th>`).join('')}</tr></thead><tbody>
    <tr><th scope="row">Precio</th>${ps.map(p => `<td><strong>${soles(p.precio)}</strong>${p.precio === min ? ' <mark>Más barato</mark>' : ''}</td>`).join('')}</tr>
    ${filas.map(([k, v]) => `<tr><th scope="row">${k}</th>${v.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}
    <tr><td></td>${ps.map(p => `<td><div data-compra="${p.id}">${compraHTML(p)}</div></td>`).join('')}</tr></tbody></table>`;
}
$('#bandeja-ver').addEventListener('click', () => { tablaComparar(); abrir($('#comparador')); });
$('#bandeja-x').addEventListener('click', () => { comparar.clear(); pintarComparar(); });
$('#cmp-dif').addEventListener('change', tablaComparar);

/* ==================================================================
   CLICS (delegados)
   ================================================================== */
document.addEventListener('click', e => {
  const b = e.target.closest('button,a'), d = b?.dataset;
  const foto = !b && e.target.closest('.tarjeta .foto');
  if (foto) return verFicha(foto.parentElement.dataset.id, $('img', foto));
  if (!d) return;
  if (d.abrir) abrir($('#' + d.abrir));
  else if (d.sumar) { const nuevo = !carrito.has(d.sumar), img = b.closest('.tarjeta')?.querySelector('.foto img') || b.closest('.ficha:not(.comparador)')?.querySelector('.lupa img'); if (nuevo) volar(img); cambiar(d.sumar, 1); if (nuevo) avisar('Añadido al carrito'); }
  else if (d.restar) cambiar(d.restar, -1);
  else if (d.fav) {
    const pon = !favoritos.has(d.fav); pon ? favoritos.add(d.fav) : favoritos.delete(d.fav); pintarFavoritos();
    if (pon) animar($('.i', b) || b, [{ transform: 'scale(.6)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 420, easing: REBOTE });
  }
  else if (d.cmp) {
    if (comparar.has(d.cmp)) comparar.delete(d.cmp);
    else if (comparar.size >= 3) return avisar('Puedes comparar hasta 3 productos');
    else comparar.add(d.cmp);
    pintarComparar();
  }
  else if (d.ver) { $('#comparador').close(); verFicha(d.ver, b.closest('.tarjeta')?.querySelector('.foto img')); }
  else if (d.foto) {
    const im = $('.lupa img', ficha); im.src = RUTA + d.foto; animar(im, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
    $$('.minis button', ficha).forEach(x => x.setAttribute('aria-pressed', x === b));
  }
  else if (b.classList.contains('lupa')) {
    const s = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', s);
    if (e.detail) { const r = b.getBoundingClientRect(); b.style.setProperty('--x', (e.clientX - r.x) / r.width * 100 + '%'); b.style.setProperty('--y', (e.clientY - r.y) / r.height * 100 + '%'); }
  }
  else if (d.compartir) compartir(porId.get(d.compartir));
  else if (d.consultar) { ficha.close(); elegirServicio(d.consultar); $('#servicios').scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth' }); }
  else if (d.quita) poner({ [d.quita]: VACIO[d.quita] });
  else if ('limpiar' in d) poner({ ...VACIO });
  else if ('explorar' in d) { b.closest('dialog').close(); $('#catalogo').scrollIntoView({ behavior: quieto.matches ? 'auto' : 'smooth' }); }
  else if (d.marca) irA({ marca: d.marca });
});
async function copiar(t, ok) { try { await navigator.clipboard.writeText(t); avisar(ok); } catch { avisar('No se pudo copiar'); } }
async function compartir(p) {
  const url = location.href.split(/[?#]/)[0] + '?producto=' + p.id;
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: p.titulo, url }); } catch { /* cancelado */ } }
  else copiar(url, 'Enlace copiado');
}

/* ==================================================================
   SERVICIOS, MARCAS Y CONTACTO
   ================================================================== */
const ls = $('#lista-serv');
let servicio;
ls.innerHTML = SERVICIOS.map(s => `<button type="button" role="radio" data-s="${s.id}">${ico(s.icono)}<span>${s.nombre}</span>${s.desde ? `<small>Desde ${soles(s.desde)}</small>` : ''}</button>`).join('');
function elegirServicio(id) {
  const cambio = servicio && servicio.id !== id; servicio = SERVICIOS.find(s => s.id === id);
  $$('button', ls).forEach(b => { const s = b.dataset.s === id; b.setAttribute('aria-checked', s); b.tabIndex = s ? 0 : -1; });
  $('#s-nombre').textContent = servicio.nombre; $('#s-texto').textContent = servicio.texto; $('#s-detalle').placeholder = servicio.pista;
  if (cambio) [$('#s-nombre'), $('#s-texto')].forEach((el, i) => animar(el, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: i * 40, fill: 'backwards' }));
}
ls.addEventListener('click', e => { const b = e.target.closest('button'); if (b) elegirServicio(b.dataset.s); });
ls.addEventListener('keydown', e => {
  const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault();
  const i = (SERVICIOS.indexOf(servicio) + d + SERVICIOS.length) % SERVICIOS.length; elegirServicio(SERVICIOS[i].id); ls.children[i].focus();
});
elegirServicio(SERVICIOS[0].id);
$('#solicitud').addEventListener('submit', e => {
  e.preventDefault(); const n = $('#s-quien').value.trim(), t = $('#s-detalle').value.trim();
  window.open(wa(`Hola Matrix${n ? `, soy ${n}` : ''}. Quiero consultar por: ${servicio.nombre}.${t ? `\n${t}` : ''}`), '_blank', 'noopener');
});

$('#lista-marcas').innerHTML = MARCAS.map(m => { const n = PRODUCTOS.filter(p => p.marca === m).length; return n ? `<button type="button" data-marca="${m}">${m}<small>${n}</small></button>` : `<span>${m}</span>`; }).join('');

$('#c-dir').textContent = TIENDA.direccion;
Object.assign($('#c-tel'), { textContent: TIENDA.telefono, href: 'tel:' + TIENDA.telefono.replace(/\s/g, '') });
Object.assign($('#c-mail'), { textContent: TIENDA.correo, href: 'mailto:' + TIENDA.correo });
$('#c-mapa').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('CyberPlaza, Av. Garcilaso de la Vega 1348, Lima');
$('#c-wa').href = $('#flotante').href = wa('Hola, necesito ayuda con un producto.');
$('#c-copiar').addEventListener('click', () => copiar(TIENDA.correo, 'Correo copiado'));
$('#anio').textContent = new Date().getFullYear();

/* ---------- Contador de ofertas en LED ---------- */
{
  const fin = Date.parse(TIENDA.ofertasHasta), caja = $('#reloj'), U = ['días', 'horas', 'min', 'seg'];
  if (fin > Date.now()) {
    caja.hidden = false;
    $('#reloj-led').innerHTML = U.map(u => `<div><canvas aria-hidden="true"></canvas><small>${u}</small></div>`).join('');
    const leds = $$('canvas', caja).map(c => new Led(c, { cols: () => 13, centrado: true, escala: 1, arriba: () => 1, onda: 9, base: .14 }));
    const antes = [];
    const tic = () => {
      const s = Math.floor((fin - Date.now()) / 1000);
      if (s < 0) { caja.hidden = true; clearInterval(id); return; }
      const v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60];
      v.forEach((n, i) => { const t = String(n).padStart(2, '0'); if (antes[i] !== t) leds[i].escribir(t, 0, antes[i] === undefined); antes[i] = t; });
      if (!v[3] || !caja.ariaLabel) caja.ariaLabel = `Las ofertas terminan en ${v[0]} días, ${v[1]} horas y ${v[2]} minutos`;
    };
    const id = setInterval(tic, 1000); tic();
  }
}

/* ---------- Tema con revelado circular ---------- */
$('#btn-tema').addEventListener('click', e => {
  const h = document.documentElement, nuevo = h.dataset.theme === 'dark' ? 'light' : 'dark';
  const cambio = () => { h.dataset.theme = nuevo; $$('canvas').forEach(c => c.dispatchEvent(new Event('tema'))); };
  try { localStorage.setItem('tema', nuevo); } catch { /* modo privado */ }
  if (!document.startViewTransition || quieto.matches) return cambio();
  const r = e.currentTarget.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(cambio).ready.then(() => h.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 520, easing: SUAVE, pseudoElement: '::view-transition-new(root)' }), () => {});
});

/* ---------- Menú que sigue la sección y aparición de tarjetas ---------- */
{
  const enlaces = $$('#menu a, .barra a');
  const ob = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) enlaces.forEach(a => a.toggleAttribute('data-aqui', a.hash === '#' + e.target.id)); }), { rootMargin: '-40% 0px -55%' });
  ['inicio', 'ofertas', 'catalogo', 'servicios', 'contacto'].forEach(i => i !== 'inicio' ? ob.observe($('#' + i)) : ob.observe(portadaEl()));
  function portadaEl() { return $('#portada'); }
  const cab = new IntersectionObserver(e => $('#cabecera').classList.toggle('suelta', !e[0].isIntersecting), { rootMargin: '-70px 0px 0px' });
  cab.observe($('#portada'));

  if (!quieto.matches) {
    const ap = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
      ap.unobserve(e.target);
      e.target.animate([{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: i * 60, easing: SUAVE, fill: 'backwards' });
    }), { rootMargin: '0px 0px -6%' });
    [...carril.children, ...nodos.values(), ...ls.children, $('#solicitud'), ...$('#lista-marcas').children].forEach(x => ap.observe(x));
  }
}

/* ---------- Arranque ---------- */
{
  const u = new URLSearchParams(location.search), c = {};
  if (CATEGORIAS.some(x => x[0] === u.get('cat'))) c.cat = u.get('cat');
  if (u.get('q')) c.q = u.get('q').slice(0, 80);
  if (PRODUCTOS.some(p => p.marca === u.get('marca'))) c.marca = u.get('marca');
  if (+u.get('max') >= PRECIO_MIN && +u.get('max') < PRECIO_MAX) c.max = +u.get('max');
  if (u.get('oferta')) c.oferta = true;
  if (['asc', 'desc', 'dto', 'az'].includes(u.get('orden'))) c.orden = u.get('orden');
  const prod = u.get('producto');
  poner(c); pintarCarrito(); pintarFavoritos();
  if (porId.has(prod)) verFicha(prod); else if (Object.keys(c).length) $('#catalogo').scrollIntoView();
}
})();
