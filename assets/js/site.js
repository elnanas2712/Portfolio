(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Years of experience (career started in 2010) and footer year
  function fillYears() {
    var now = new Date().getFullYear();
    document.querySelectorAll('[data-years]').forEach(function (el) { el.textContent = now - 2010; });
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = now; });
  }

  // Nav: shrink on scroll
  var nav = document.querySelector('.nav');
  function onScroll() { if (nav) nav.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var burger = document.querySelector('.nav__burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('.mobile-menu a').forEach(function (a) {
      a.addEventListener('click', function () { document.body.classList.remove('menu-open'); });
    });
  }

  // Bands ("Worked with" logos, equipment): auto-scroll, pause on hover, arrows at the edges
  document.querySelectorAll('[data-band]').forEach(function (band) {
    var track = band.querySelector('.clients-track');
    if (!track) return;
    var originals = Array.prototype.slice.call(track.children);
    function cloneAll(items) {
      items.forEach(function (item) {
        var copy = item.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('a').forEach(function (a) { a.setAttribute('tabindex', '-1'); });
        if (copy.hasAttribute('tabindex')) copy.setAttribute('tabindex', '-1');
        track.appendChild(copy);
      });
    }
    // A short set (few cards, wide screen) is repeated until it fills the band, so the loop never shows a gap
    for (var n = 0; n < 6 && track.scrollWidth < band.clientWidth * 1.1; n++) cloneAll(originals);
    cloneAll(Array.prototype.slice.call(track.children));
    var x = 0, last = 0, hover = false, anim = null;
    var speed = parseFloat(band.getAttribute('data-speed')) || 40; // px per second
    function half() { return track.scrollWidth / 2; }
    function wrap() { var h = half(); if (!h) return; while (x <= -h) x += h; while (x > 0) x -= h; }
    function frame(t) {
      var dt = last ? Math.min((t - last) / 1000, .1) : 0; last = t;
      if (anim) {
        var p = Math.min((t - anim.start) / anim.dur, 1), e = 1 - Math.pow(1 - p, 3);
        x = anim.from + anim.by * e;
        if (p >= 1) anim = null;
      } else if (!hover && !reduceMotion) {
        x -= speed * dt;
      }
      wrap();
      track.style.transform = 'translate3d(' + x + 'px,0,0)';
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    band.addEventListener('mouseenter', function () { hover = true; });
    band.addEventListener('mouseleave', function () { hover = false; });
    band.querySelectorAll('[data-dir]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dir = parseFloat(btn.getAttribute('data-dir'));
        var step = Math.max(band.clientWidth * 0.55, 220);
        anim = { start: performance.now(), dur: 650, from: x, by: -dir * step };
      });
    });
  });

  // Language switch (EN / FR). French text lives in data-fr attributes next to the English.
  var DICT = {
    en: { pitch: 'Project notes coming soon: a short pitch of what I did on this project will appear here.', close: 'Close video' },
    fr: { pitch: 'Notes du projet à venir : un court résumé de ce que j\'ai réalisé sur ce projet apparaîtra ici.', close: 'Fermer la vidéo' }
  };
  var lang = 'en';
  try { lang = localStorage.getItem('lang') || ((navigator.language || '').toLowerCase().indexOf('fr') === 0 ? 'fr' : 'en'); } catch (e) {}
  function swap(el, attr, prop) {
    var key = 'data-en-' + prop;
    if (!el.hasAttribute(key)) el.setAttribute(key, prop === 'html' ? el.innerHTML : el.getAttribute(prop) || '');
    var val = lang === 'fr' ? el.getAttribute(attr) : el.getAttribute(key);
    if (prop === 'html') el.innerHTML = val; else el.setAttribute(prop, val);
  }
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-fr]').forEach(function (el) { swap(el, 'data-fr', 'html'); });
    document.querySelectorAll('[data-fr-placeholder]').forEach(function (el) { swap(el, 'data-fr-placeholder', 'placeholder'); });
    document.querySelectorAll('[data-fr-aria]').forEach(function (el) { swap(el, 'data-fr-aria', 'aria-label'); });
    var t = document.documentElement.getAttribute('data-title-fr');
    if (t) {
      if (!document.documentElement.hasAttribute('data-title-en')) document.documentElement.setAttribute('data-title-en', document.title);
      document.title = lang === 'fr' ? t : document.documentElement.getAttribute('data-title-en');
    }
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
    fillYears();
  }
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () {
      lang = b.getAttribute('data-lang');
      try { localStorage.setItem('lang', lang); } catch (e) {}
      applyLang();
    });
  });
  applyLang();

  // Reveal on scroll
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // Custom cursor (desktop only)
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) {
    var dot = document.createElement('div'); dot.id = 'cursor-dot';
    var ring = document.createElement('div'); ring.id = 'cursor-ring';
    document.body.appendChild(dot); document.body.appendChild(ring);
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    window.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px) translate(-50%,-50%)';
    });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px) translate(-50%,-50%)';
      requestAnimationFrame(loop);
    })();
    document.addEventListener('mouseover', function (e) {
      ring.classList.toggle('hover', !!e.target.closest('a, button, .card, .tile, input, textarea, select'));
    });
  }

  // Video lightbox (YouTube) with the project's title, thumbnail and pitch
  var lb = document.querySelector('.lightbox');
  if (lb) {
    var wrapEl = lb.querySelector('.lightbox__wrap');
    var frame = lb.querySelector('.lightbox__frame');
    var info = lb.querySelector('.lightbox__info');
    function close() { lb.classList.remove('open'); frame.innerHTML = ''; document.body.style.overflow = ''; }
    function text(root, sel) { var n = root && root.querySelector(sel); return n ? n.innerHTML : ''; }
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-yt], [data-embed]');
      if (!el) return;
      e.preventDefault();
      var id = el.getAttribute('data-yt');
      // Instagram / TikTok cards give their full player URL in data-embed
      var src = el.getAttribute('data-embed') ||
        'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      // Info comes from the card itself (or the feature row it belongs to)
      var card = el.closest('.feature') || el;
      var vertical = el.hasAttribute('data-vertical');
      var img = card.querySelector('img');
      var label = text(card, '.card__info .label, .feature__txt .label');
      var title = text(card, '.card__info h3, .feature__txt h3');
      var sub = text(card, '.card__info p, .feature__txt .credit');
      var where = text(card, '.card__where > span');
      var pitchEl = card.querySelector('[data-pitch]');
      var pitch = pitchEl ? pitchEl.innerHTML : '';
      wrapEl.classList.remove('is-photo');
      wrapEl.classList.toggle('is-vertical', vertical);
      frame.innerHTML = '<iframe src="' + src + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"></iframe>';
      info.innerHTML =
        (img ? '<img class="lightbox__thumb" src="' + img.getAttribute('src') + '" alt="">' : '') +
        (label ? '<span class="label">' + label + '</span>' : '') +
        (title ? '<h3>' + title + '</h3>' : '') +
        ((sub || where) ? '<p class="lightbox__sub">' + [sub, where].filter(Boolean).join(' · ') + '</p>' : '') +
        '<p class="lightbox__pitch' + (pitch ? '' : ' is-placeholder') + '">' + (pitch || DICT[lang].pitch) + '</p>';
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
    // Photos: open full screen with the photo's info on the right
    function openPhoto(fig) {
      var img = fig.querySelector('img');
      var label = text(fig, '.card__info .label');
      var title = text(fig, '.card__info h3');
      var sub = text(fig, '.card__info p');
      wrapEl.classList.remove('is-vertical');
      wrapEl.classList.add('is-photo');
      frame.innerHTML = '<img src="' + img.getAttribute('src') + '" alt="' + (img.getAttribute('alt') || '') + '">';
      info.innerHTML =
        (label ? '<span class="label">' + label + '</span>' : '') +
        (title ? '<h3>' + title + '</h3>' : '') +
        (sub ? '<p class="lightbox__sub">' + sub + '</p>' : '');
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
    document.querySelectorAll('[data-photo]').forEach(function (fig) {
      fig.addEventListener('click', function () { openPhoto(fig); });
      fig.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPhoto(fig); } });
    });
    lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
    lb.querySelector('.lightbox__close').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  // Contact form → opens the visitor's email app with the message pre-filled
  var form = document.querySelector('#contact-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(form);
      var name = ((d.get('first') || '') + ' ' + (d.get('last') || '')).trim();
      var subject = 'Project enquiry' + (d.get('type') ? ' — ' + d.get('type') : '') + (name ? ' from ' + name : '');
      var body = [
        'Name: ' + name,
        'Company: ' + (d.get('company') || '-'),
        'Email: ' + (d.get('email') || ''),
        'Project type: ' + (d.get('type') || '-'),
        '',
        d.get('message') || ''
      ].join('\n');
      window.location.href = 'mailto:elwadi.nancy@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      var msg = document.querySelector('.form-msg');
      if (msg) msg.classList.add('show');
    });
  }
})();
