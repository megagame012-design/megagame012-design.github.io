/* =====================================================================
   Cambios
   Cómo visten las imágenes marianas de vestir en cada tiempo litúrgico
   (Adviento, Cuaresma, Semana Santa, Pascua, tiempo ordinario, sus cultos…).
   Datos en data/data.js: CAMBIOS_TIEMPOS, CAMBIOS_IMAGENES y CAMBIOS.
   · Fototeca: tarjeta de acceso encima de «Cultos / Todas» (como Ensayos en la Agenda).
   · /fototeca/cambios: cabecera del apartado (CAMBIOS_PORTADA) y una tarjeta por tiempo,
     con la portada de ese tiempo.
   · /fototeca/cambios/<tiempo>: portada, carrusel de imágenes y mosaico fijo
   · /fototeca/cambios/<tiempo>/<imagen>: galería de cada imagen, con su texto (CAMBIOS[].texto)
     (siempre las mismas casillas, en el mismo orden; las que faltan, solo con el nombre).
   · Ficha de cada hermandad: solo el cambio del tiempo actual.
   ===================================================================== */
import { esc, img, slug, icon, HERMS, TODAY, $ } from '../util.js';
import { screen, register } from '../router.js';
import { openViewer } from './visor.js';

const findHerm = name => { const n = slug(name || ''); return n ? HERMS.find(x => slug(x.h.nombre || '') === n || slug(x.name) === n) : null; };

/* ---------- Datos ---------- */
const TIEMPOS = (typeof CAMBIOS_TIEMPOS !== 'undefined' ? CAMBIOS_TIEMPOS : []).slice().sort((a, b) => a.desde.localeCompare(b.desde));
const IMGS = () => typeof CAMBIOS_IMAGENES !== 'undefined' ? CAMBIOS_IMAGENES : [];
export const tiempoActual = () => TIEMPOS.filter(t => t.desde <= TODAY).pop() || TIEMPOS[0] || null;
const tiempoById = id => TIEMPOS.find(t => t.id === id);

let cache = null;
function cambios(){
  if (cache) return cache;
  cache = (typeof CAMBIOS !== 'undefined' ? CAMBIOS : []).map(c => {
    const t = tiempoById(c.tiempo) || { id:c.tiempo, periodo:'', anio:'', desde:'' };
    const herm = findHerm(c.hermandad);
    const album = { id:c.id, titulo:c.virgen, fecha:t.desde, herm, hermandad:c.hermandad, tipo:`Cambio de ${t.periodo}`, sub:`${t.periodo} ${t.anio}`,
      lugar: herm ? herm.h.sede || '' : '', foto:c.foto || '', link:`/fototeca/cambios/${t.id}` };
    return { ...c, t, herm, album, photos:(c.fotos || []).map((url, k) => ({ url, herm, album, k, credit:c.foto || '' })) };
  }).filter(c => c.photos.length);
  return cache;
}
const byId = id => cambios().find(c => c.id === id);
const sameV = (a, b) => slug(a.virgen) === slug(b.virgen) && slug(a.hermandad) === slug(b.hermandad);
const delTiempo = t => cambios().filter(c => c.tiempo === t.id);
/* Mosaico: siempre las mismas casillas (CAMBIOS_IMAGENES), con su foto si ya está.
   «encuadre» en cada cambio coloca la cara en la casilla cuadrada (object-position de la primera foto). */
const mosaico = t => { const list = delTiempo(t); return IMGS().map(v => ({ v, c: list.find(c => sameV(c, v)) || null })); };
const progreso = t => { const m = mosaico(t); return { done: m.filter(x => x.c).length, total: m.length }; };
const SECCION = typeof CAMBIOS_PORTADA !== 'undefined' ? CAMBIOS_PORTADA : null;
const portada = t => t.portada || (delTiempo(t)[0] && delTiempo(t)[0].photos[0].url) || '';
const isNow = t => tiempoActual() && tiempoActual().id === t.id;
/* Galería de cada imagen: /fototeca/cambios/<tiempo>/<imagen> */
const galSlug = c => c.id.startsWith(c.tiempo + '-') ? c.id.slice(c.tiempo.length + 1) : c.id;
const galUrl = c => `/fototeca/cambios/${c.tiempo}/${galSlug(c)}`;
/* Nombre corto (el del mosaico) y lo que va delante: «María Santísima del» + «Dulce Nombre» */
const nombres = c => { const v = IMGS().find(v => sameV(c, v)); const n = v && v.nombre;
  if (n && n !== c.virgen && c.virgen.endsWith(n)) return { pre: c.virgen.slice(0, -n.length).trim(), n };
  return { pre: '', n: c.virgen }; };
/* El tiempo en orden del mosaico */
const ordenados = t => { const list = delTiempo(t); return IMGS().map(v => list.find(c => sameV(c, v))).filter(Boolean).concat(list.filter(c => !IMGS().some(v => sameV(c, v)))); };

/* ---------- Ficha de hermandad: el cambio del tiempo actual ---------- */
export function cambiosHerm(x){
  const t = tiempoActual(); if (!t) return '';
  const own = delTiempo(t).filter(c => c.herm && slug(c.herm.name) === slug(x.name));
  if (!own.length) return '';
  return `<section class="hf-sec cb-herm"><h2 class="ev-h2">Cambios</h2>
    ${own.map(c => `<div class="cb-v">
      <p class="cb-v-head"><b>${esc(c.virgen)}</b><span>Vestida para ${esc(t.periodo)} · ${t.anio}</span></p>
      <div class="cb-strip hscroll" role="group" aria-label="Fotos de ${esc(c.virgen)} en ${esc(t.periodo)}">
        ${c.photos.map((p, k) => `<button type="button" class="cb-ph ph" data-cb="${c.id}" data-k="${k}" aria-label="Foto ${k + 1} de ${c.photos.length} de ${esc(c.virgen)}">${img(p.url, 640, { pos:'50% 20%' })}</button>`).join('')}
      </div></div>`).join('')}
    <div class="hf-pad"><button type="button" class="btn btn-gray btn-wide" data-go="/fototeca/cambios/${t.id}">${icon('fototeca', 20)} Ver todos los cambios de ${esc(t.periodo)}</button></div>
  </section>`;
}

/* ---------- Fototeca: tarjeta de acceso (foto de cabecera del apartado) ---------- */
export function cambiosWidget(){
  const t = tiempoActual(); if (!t) return '';
  const { done, total } = progreso(t), pic = SECCION ? (SECCION.widget || SECCION.url) : portada(t), wpos = SECCION ? (SECCION.widgetPos || SECCION.pos) : '50% 16%';
  return `<button type="button" class="cb-widget" data-go="/fototeca/cambios">
    <span class="cb-widget-ph ph">${pic ? img(pic, 240, { pos:wpos }) : ''}</span>
    <span class="cb-widget-t"><small>Cambios · ${esc(t.periodo)} ${t.anio}</small><b>Así visten este ${esc(t.periodo)}</b><em>${done} de ${total} imágenes</em></span>
    ${icon('chevR', 18, 'cell-chev')}</button>`;
}

/* Fondo de página vivo: colores fundidos del tiempo (Adviento: azules claros, rosas y blancos) */
const fondo = t => { const [a = '#9CC8F0', b = '#F3BCD2', c = '#FFFFFF'] = (t && t.fondo) || []; return { '--f1':a, '--f2':b, '--f3':c }; };
/* Cabecera con foto: parallax y barra de navegación sobre la foto */
function heroScreen(s, t){
  s.el.classList.add('has-stretch', 'hf-screen', 'cb-screen');
  Object.entries(fondo(t)).forEach(([k, v]) => s.el.style.setProperty(k, v));
  wireCambios(s.el);
  const head = $('.hf-hero', s.el), ph = $('.hf-media img', s.el), nav = s.navbar;
  s.scroller.addEventListener('scroll', () => {
    const y = s.scroller.scrollTop, hH = head.offsetHeight;
    if (ph) ph.style.transform = y < 0 ? `scale(${1 + -y / hH})` : `translateY(${y * 0.3}px)`;
    const solid = y > hH - 100; nav.classList.toggle('solid', solid); nav.classList.toggle('show-title', solid); nav.classList.toggle('over-photo', !solid);
  }, { passive:true });
  nav.classList.add('over-photo');
}
const bar = (done, total) => `<span class="cb-prog-bar"><i style="width:${total ? Math.round(done / total * 100) : 0}%"></i></span>`;

/* ---------- /fototeca/cambios: cabecera del apartado y una tarjeta por tiempo ---------- */
const stage = (t, big) => { const { done, total } = progreso(t), pic = portada(t);
  return `<button type="button" class="cb-stage${big ? ' is-big' : ''}" data-go="/fototeca/cambios/${t.id}">
    <span class="cb-stage-ph ph">${pic ? img(pic, big ? 1200 : 700, { pos:t.portadaPos || '50% 18%', alt:esc(t.portadaVirgen || '') }) : ''}</span>
    <span class="cb-stage-t"><small>${isNow(t) ? 'Tiempo actual' : 'Tiempo anterior'} · ${t.anio}</small><b>${isNow(t) ? 'Este ' : ''}${esc(t.periodo)}</b>
      ${big && t.portadaVirgen ? `<span class="cb-stage-v">${esc(t.portadaVirgen)}</span>` : ''}
      <span class="cb-stage-meta">${bar(done, total)}<em class="tnum">${done} de ${total}</em></span></span>
    <span class="cb-stage-go" aria-hidden="true">${icon('chevR', 20)}</span>
  </button>`; };

register('/fototeca/cambios', 'fototeca', () => {
  const list = TIEMPOS.filter(t => t.desde <= TODAY || isNow(t)).reverse();
  const [now, ...prev] = list;
  const content = `
    <header class="hf-hero cb-hero${SECCION ? '' : ' no-pic'}">
      <div class="hf-media ph">${SECCION ? img(SECCION.url, 1400, { eager:true, ws:[640, 1000, 1400], sizes:'100vw', pos:SECCION.pos, alt:esc(SECCION.virgen || '') }) : ''}</div>
      <span class="hf-shade"></span>
      <div class="hf-text">
        <p class="hf-over">Fototeca</p>
        <h1 class="hf-name">Cambios</h1>
        <p class="hf-full">Cómo visten las imágenes marianas de Ciudad Real en cada tiempo del año.</p>
      </div>
    </header>
    <section class="hf-sec cb-sec">
      ${now ? stage(now, true) : `<div class="empty"><h3>Cambios en preparación</h3><p>Muy pronto, los primeros cambios.</p></div>`}
      ${prev.length ? `<h2 class="ev-h2">Tiempos anteriores</h2><div class="cb-stages">${prev.map(t => stage(t, false)).join('')}</div>` : ''}
    </section>`;
  return screen({ title:'Cambios', navTitle:'Cambios', large:false, grouped:true, clearNav:true, content, setup: s => heroScreen(s, now) });
});

/* ---------- /fototeca/cambios/<tiempo>: cabecera, fotos de cada Virgen y mosaico ---------- */
const card = c => `<button type="button" class="cb-card" data-go="${galUrl(c)}">
  <span class="cb-card-ph ph">${img(c.photos[0].url, 800, { pos:'50% 16%' })}</span>
  <b>${esc(c.virgen)}</b>
</button>`;
const cell = x => x.c
  ? `<button type="button" class="cb-cell is-on" data-go="${galUrl(x.c)}"><span class="ph">${img(x.c.photos[0].url, 300, { pos:x.c.encuadre || '50% 45%' })}</span><span class="cb-cell-n">${esc(x.v.nombre || x.v.virgen)}</span></button>`
  : `<div class="cb-cell is-off"><span class="cb-cell-n">${esc(x.v.nombre || x.v.virgen)}</span></div>`;

register('/fototeca/cambios/([^/]+)', 'fototeca', id => {
  const t = tiempoById(id); if (!t) return null;
  const list = delTiempo(t), cells = mosaico(t), { done, total } = progreso(t), pic = portada(t);
  const content = `
    <header class="hf-hero cb-hero${pic ? '' : ' no-pic'}">
      <div class="hf-media ph">${pic ? img(pic, 1400, { eager:true, ws:[640, 1000, 1400], sizes:'100vw', pos:t.portadaPos || '50% 22%', alt:esc(t.portadaVirgen || `Cambio de ${t.periodo}`) }) : ''}</div>
      <span class="hf-shade"></span>
      <div class="hf-text">
        <p class="hf-over">Cambios${t.portadaVirgen ? ` · En portada, ${esc(t.portadaVirgen)}` : ''}</p>
        <h1 class="hf-name">${esc(t.periodo)} <span class="cb-year-n">${t.anio}</span></h1>
        <div class="cb-prog">${bar(done, total)}<span class="tnum">${done} de ${total} imágenes</span></div>
      </div>
    </header>

    <section class="hf-sec cb-rail-sec"><h2 class="ev-h2">${isNow(t) ? 'Así visten este ' : 'Así vistieron en '}${esc(t.periodo)}</h2>
      ${list.length ? `<div class="cb-rail hscroll" role="group" aria-label="Imágenes vestidas para ${esc(t.periodo)}">${list.map(card).join('')}</div>`
        : `<p class="hf-foot">Muy pronto, los primeros cambios de ${esc(t.periodo)}.</p>`}
    </section>

    <section class="hf-sec cb-mosaic-sec"><h2 class="ev-h2">Mosaico ${esc(t.periodo)} ${t.anio}</h2>
      <div class="cb-mosaic">${cells.map(cell).join('')}</div>
    </section>`;
  return screen({ title:`${t.periodo} ${t.anio}`, navTitle:`${t.periodo} ${t.anio}`, large:false, grouped:true, clearNav:true, content, setup: s => heroScreen(s, t) });
});

/* ---------- /fototeca/cambios/<tiempo>/<imagen>: galería de un cambio, con su texto ---------- */
const galGrid = c => { const n = c.photos.length, g = c.grande > 0 && c.grande < n ? c.grande : 0;
  /* «grande» abre la galería a todo el ancho; luego el resto de dos en dos (la última, sola, también a lo ancho) */
  const orden = [c.photos[g], ...c.photos.filter((_, k) => k !== g)];
  return `<div class="cb-gal">${orden.map((p, i) => {
    const wide = i === 0 || (i === n - 1 && (n - 1) % 2 === 1);
    return `<button type="button" class="cb-gal-ph ph${wide ? ' is-wide' : ''}" data-cb="${c.id}" data-k="${p.k}" aria-label="Foto ${i + 1} de ${n}">${img(p.url, wide ? 1200 : 700, { pos:'50% 22%' })}</button>`;
  }).join('')}</div>`; };
const parrafos = txt => String(txt || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);

register('/fototeca/cambios/([^/]+)/([^/]+)', 'fototeca', (tid, gid) => {
  const t = tiempoById(tid); if (!t) return null;
  const list = ordenados(t), i = list.findIndex(c => galSlug(c) === gid), c = list[i]; if (!c) return null;
  const { pre, n } = nombres(c), prev = list[i - 1], next = list[i + 1], txt = parrafos(c.texto);
  const sede = c.herm && c.herm.h.sede;
  const nav = (x, dir) => x ? (() => { const nm = nombres(x).n; return `<button type="button" class="cb-nav-b is-${dir}" data-go="${galUrl(x)}">
      <span class="cb-nav-ph ph">${img(x.photos[0].url, 240, { pos:x.encuadre || '50% 30%' })}</span>
      <span class="cb-nav-t"><small>${dir === 'prev' ? 'Anterior' : 'Siguiente'}</small><b>${esc(nm)}</b></span></button>`; })() : '<span></span>';
  const content = `
    <header class="hf-hero cb-hero cb-gal-hero">
      <div class="hf-media ph">${img(c.photos[0].url, 1400, { eager:true, ws:[640, 1000, 1400], sizes:'100vw', pos:'50% 18%', alt:esc(c.virgen) })}</div>
      <span class="hf-shade"></span>
      <div class="hf-text">
        <p class="hf-over">Cambios · ${esc(t.periodo)} ${t.anio}</p>
        ${pre ? `<p class="cb-gal-pre">${esc(pre)}</p>` : ''}
        <h1 class="hf-name">${esc(n)}</h1>
        <p class="hf-full">${esc(c.hermandad)}</p>
      </div>
    </header>

    <section class="hf-sec cb-gal-sec">
      <div class="cb-gal-meta">
        <span><small>Vestida para</small><b>${esc(t.periodo)} ${t.anio}</b></span>
        <span><small>Fotografías</small><b class="tnum">${c.photos.length}</b></span>
        ${sede ? `<span><small>Sede</small><b>${esc(sede)}</b></span>` : ''}
      </div>
      ${c.cita ? `<blockquote class="cb-gal-cita">«${esc(c.cita)}»</blockquote>` : ''}
      ${txt.length ? `<div class="cb-gal-txt">${txt.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
    </section>

    <section class="hf-sec">${galGrid(c)}
      ${c.foto ? `<p class="hf-foot">Fotografías: ${esc(c.foto)}</p>` : ''}
    </section>

    <section class="hf-sec cb-gal-end">
      ${c.herm ? `<div class="hf-pad"><button type="button" class="btn btn-tinted btn-wide" data-go="/hermandades/${c.herm.id}">${icon('hermandades', 20)} Ver la hermandad</button></div>` : ''}
      ${prev || next ? `<div class="cb-nav">${nav(prev, 'prev')}${nav(next, 'next')}</div>` : ''}
      <div class="hf-pad"><button type="button" class="btn btn-gray btn-wide" data-go="/fototeca/cambios/${t.id}">${icon('fototeca', 20)} Todo ${esc(t.periodo)} ${t.anio}</button></div>
    </section>`;
  return screen({ title:n, navTitle:n, large:false, grouped:true, clearNav:true, content, setup: s => heroScreen(s, t) });
});

/* Toque en una foto, tarjeta o casilla: visor con las fotos de esa imagen en ese tiempo */
export function wireCambios(root){
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-cb]'); if (!b) return;
    const c = byId(b.dataset.cb); if (!c) return;
    openViewer(c.photos, +b.dataset.k || 0, b);
  });
}
