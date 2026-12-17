/* ===========================================================================
   RRHH Simple — interacciones de la interfaz v3 (fase 3)
   Todo es mejora progresiva: si este archivo no carga, la página se ve
   completa y quieta. Con prefers-reduced-motion no se anima nada.
   =========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.classList.add('ui');

  /* Red de seguridad: si algo falla, a los 2,5 s todo queda visible */
  setTimeout(function () {
    document.querySelectorAll('[data-split], [data-words]').forEach(function (el) { el.classList.add('is-in'); });
  }, 2500);

  /* ---------------------------------------------------------------
     Scroll suave con inercia (Lenis, autoalojado)
     --------------------------------------------------------------- */
  /* Cada página se abre desde arriba (salvo enlaces con #ancla) */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  function alInicio() { if (!location.hash) window.scrollTo(0, 0); }
  alInicio();
  window.addEventListener('pageshow', function (e) { if (e.persisted) { alInicio(); if (lenis) lenis.scrollTo(0, { immediate: true }); } });

  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
    window.__lenis = lenis;   /* lo usa empresas.js para bajar al formulario */
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    if (!location.hash) lenis.scrollTo(0, { immediate: true, force: true });
  }

  /* ---------------------------------------------------------------
     Entrada dinámica y legible: cada titular o declaración aparece
     como bloque completo, con desplazamiento corto y una sola vez.
     No se parte en palabras ni se desenfoca el texto.
     --------------------------------------------------------------- */
  var reveal = document.querySelectorAll('[data-split], [data-words]');
  if (reduce || !('IntersectionObserver' in window)) {
    reveal.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          rio.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    reveal.forEach(function (el) { rio.observe(el); });
  }

  /* Cabecera: solo marca si la página ya se ha desplazado */
  var ticking = false;
  function onScroll() {
    document.body.classList.toggle('is-scrolled', window.scrollY > 40);
    ticking = false;
  }
  function queue() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  window.addEventListener('scroll', queue, { passive: true });
  onScroll();

  /* ---------------------------------------------------------------
     Nómina en directo: un lector recorre las líneas marcadas y
     enciende su nota. Se pausa al pasar el cursor o al enfocar,
     y la persona puede elegir línea con el ratón o el teclado.
     --------------------------------------------------------------- */
  document.querySelectorAll('[data-live]').forEach(function (slip) {
    var rows = Array.prototype.slice.call(slip.querySelectorAll('tbody tr'));
    var notes = Array.prototype.slice.call(slip.querySelectorAll('.payslip-note'));
    // Fila marcada → nota que la explica
    var map = [];
    rows.forEach(function (tr) {
      if (tr.querySelector('.flag')) map.push(tr);
    });

    function show(k) {
      rows.forEach(function (tr) { tr.classList.remove('is-reading'); });
      notes.forEach(function (n) { n.classList.remove('is-on'); });
      if (map[k]) map[k].classList.add('is-reading');
      if (notes[k]) notes[k].classList.add('is-on');
    }

    map.forEach(function (tr, k) {
      tr.tabIndex = 0;
      tr.addEventListener('mouseenter', function () { show(k); });
      tr.addEventListener('focus', function () { show(k); });
    });

    if (reduce) return;
    var k = 0, timer = null, paused = false;
    function tick() { if (!paused) { show(k); k = (k + 1) % map.length; } }
    function start() {
      if (timer) return;
      slip.classList.add('is-live');
      tick(); timer = setInterval(tick, 2600);
    }
    slip.addEventListener('mouseenter', function () { paused = true; });
    slip.addEventListener('mouseleave', function () { paused = false; });
    slip.addEventListener('focusin', function () { paused = true; });
    slip.addEventListener('focusout', function () { paused = false; });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es, io) {
        es.forEach(function (e) { if (e.isIntersecting) { start(); io.disconnect(); } });
      }, { threshold: 0.35 }).observe(slip);
    } else { start(); }
  });


  /* ---------------------------------------------------------------
     Menú superior: resaltado deslizante + relevo de texto.
     Restaurado a petición de Fer, adaptado a la barra sólida actual.
     En móvil desplegable no se monta el resaltado; con teclado el
     foco mueve el resaltado y el contorno sigue visible en CSS.
     --------------------------------------------------------------- */
  var links = document.querySelector('.v3 .nav-links');
  if (links) {
    var hl = document.createElement('span');
    hl.className = 'nav-hl';
    hl.setAttribute('aria-hidden', 'true');
    links.insertBefore(hl, links.firstChild);
    var items = Array.prototype.slice.call(links.querySelectorAll('a:not(.btn)'));
    items.forEach(function (a) {
      var t = a.textContent.trim();
      a.setAttribute('aria-label', t);
      a.innerHTML = '<span class="roll" aria-hidden="true"><span>' + t + '</span><span>' + t + '</span></span>';
    });
    var current = links.querySelector('a[aria-current="page"]');
    var desktopMQ = window.matchMedia('(min-width: 1181px)');
    function moveTo(a, show) {
      if (!a || !desktopMQ.matches) { hl.style.opacity = 0; return; }
      hl.style.width = a.offsetWidth + 'px';
      hl.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      hl.style.opacity = show ? 1 : 0;
    }
    hl.style.transition = 'none';
    moveTo(current, !!current);
    requestAnimationFrame(function () { hl.style.transition = ''; });
    items.forEach(function (a) {
      a.addEventListener('mouseenter', function () { moveTo(a, true); });
      a.addEventListener('focus', function () { moveTo(a, true); });
    });
    links.addEventListener('mouseleave', function () { moveTo(current, !!current); });
    links.addEventListener('focusout', function (e) {
      if (!links.contains(e.relatedTarget)) moveTo(current, !!current);
    });
    window.addEventListener('resize', function () { moveTo(current, !!current); });
    if (desktopMQ.addEventListener) desktopMQ.addEventListener('change', function () { moveTo(current, !!current); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveTo(current, !!current); });
  }

  /* ---------------------------------------------------------------
     Fotos: aparecen suavemente al entrar en pantalla
     --------------------------------------------------------------- */
  var pills = document.querySelectorAll('[data-pill]');
  if (pills.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      pills.forEach(function (p) { p.classList.add('is-in'); });
    } else {
      var pio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); pio.unobserve(e.target); } });
      }, { threshold: 0.3 });
      pills.forEach(function (p) { pio.observe(p); });
      setTimeout(function () { pills.forEach(function (p) { p.classList.add('is-in'); }); }, 6000);
    }
  }

  /* ---------------------------------------------------------------
     Secciones que se solapan al bajar.
     El CSS hace el apilado; aquí sólo se mide cada sección para saber
     dónde tiene que quedarse fija. Si esto no se ejecuta, la página se
     ve como siempre: las secciones una tras otra.
     --------------------------------------------------------------- */
  /* El apilado es sólo de pantalla ancha: en el móvil no se monta nada,
     ni medidas ni observador, para no cargar la página de trabajo inútil. */
  var anchaMQ = window.matchMedia('(min-width: 1000px) and (min-height: 600px)');
  var stack = document.querySelector('main.paginas');

  function montarApilado() {
    if (!stack || reduce || !anchaMQ.matches || stack.dataset.apilado) return;
    if (!('ResizeObserver' in window)) return;
    var panels = Array.prototype.filter.call(stack.children, function (el) {
      return el.tagName === 'SECTION';
    });
    if (panels.length < 2) return;
    stack.dataset.apilado = '1';
    panels.forEach(function (s, i) { s.style.setProperty('--pz', i + 1); });
    var medir = function () {
      panels.forEach(function (s) { s.style.setProperty('--ph', s.offsetHeight + 'px'); });
    };
    medir();
    /* Sólo cambia el desplazamiento de fijado, nunca la altura:
       no puede entrar en bucle con el observador. */
    new ResizeObserver(medir).observe(stack);
    stack.classList.add('is-stacked');
  }

  montarApilado();
  /* Si se agranda la ventana en el ordenador, se monta entonces. */
  if (anchaMQ.addEventListener) anchaMQ.addEventListener('change', montarApilado);

  // (la red de seguridad se deja correr: no hace daño si todo ya está visible)
})();
