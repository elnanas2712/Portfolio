(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Years of experience (career started in 2010) and footer year
  function fillYears() {
    var now = new Date().getFullYear();
    document.querySelectorAll('[data-years]').forEach(function (el) { el.textContent = now - 2010; });
    document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = now; });
  }

  // The header logo takes you home through the logo intro again (index.html reads this flag)
  document.querySelectorAll('.nav__mark').forEach(function (a) {
    a.addEventListener('click', function () { try { sessionStorage.setItem('nIntroReplay', '1'); } catch (e) {} });
  });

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
    // "Work" opens or closes the list of sections, as on a computer; every other link closes the menu
    var mmWork = document.querySelector('.mm-work'), mmSub = document.querySelector('.mm-sub');
    if (mmWork && mmSub) mmWork.addEventListener('click', function (e) {
      e.preventDefault();
      mmWork.setAttribute('aria-expanded', mmSub.classList.toggle('open') ? 'true' : 'false');
    });
    document.querySelectorAll('.mobile-menu a:not(.mm-work)').forEach(function (a) {
      a.addEventListener('click', function () { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); });
    });
  }

  // Desktop "Work" dropdown: a click on Work opens or closes the list of sections (it no longer reloads the page)
  document.querySelectorAll('.nav__drop').forEach(function (drop) {
    var toggle = drop.querySelector('.nav__link');
    function setOpen(on) {
      drop.classList.toggle('open', on);
      toggle.setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    setOpen(false);
    toggle.addEventListener('click', function (e) {
      e.preventDefault();
      setOpen(!drop.classList.contains('open'));
    });
    // Picking a section, clicking elsewhere, pressing Escape or tabbing away closes it
    drop.querySelectorAll('.drop a').forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    document.addEventListener('click', function (e) { if (!drop.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drop.classList.contains('open')) { setOpen(false); toggle.focus(); }
    });
    drop.addEventListener('focusout', function (e) { if (!drop.contains(e.relatedTarget)) setOpen(false); });
  });

  // Bands ("Worked with" logos, equipment, video bands): a slow endless drift that
  // - slows to a crawl (never stops) while the pointer is over it, and shows both arrows,
  // - follows a sideways two-finger trackpad swipe or a finger swipe on phones (up/down still scrolls the page),
  // - glides on after a swipe, then resumes drifting,
  // - slightly enlarges the item nearest the middle.
  var canHover = window.matchMedia('(hover: hover)').matches;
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
    var items = Array.prototype.slice.call(track.children);

    var speed = parseFloat(band.getAttribute('data-speed')) || 40; // px per second
    var SLOW = 0.15;            // drift speed while hovered, as a share of normal speed
    var RESUME_AFTER = 1200;    // ms of calm after a swipe before the drift comes back
    var x = 0, last = 0, anim = null;
    var hover = false, factor = 1;   // factor eases toward 1 (normal) or SLOW (hovered)
    var glide = 0;                   // px per second left over from a swipe, fades out
    var lastTouch = 0;               // time of the last swipe or arrow click
    var drag = null, moved = false;  // finger swipe state
    var centered = null;

    // data-hold: the band waits on its first card until it is on screen, then starts to drift
    var waiting = band.hasAttribute('data-hold') && 'IntersectionObserver' in window;
    if (waiting) {
      var seen = new IntersectionObserver(function (entries) {
        if (!entries.some(function (en) { return en.isIntersecting; })) return;
        seen.disconnect(); waiting = false; lastTouch = performance.now();
      }, { threshold: 0.5 });
      seen.observe(band);
    }

    function half() { return track.scrollWidth / 2; }
    function wrap() { var h = half(); if (!h) return; while (x <= -h) x += h; while (x > 0) x -= h; }

    // Item centres, measured once and again on resize (offsetLeft ignores the moving transform)
    var centres = [];
    function measure() { centres = items.map(function (el) { return el.offsetLeft + el.offsetWidth / 2; }); }
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    function markCentre() {
      var mid = band.clientWidth / 2 - x, best = null, bestD = Infinity;
      for (var i = 0; i < centres.length; i++) {
        var d = Math.abs(centres[i] - mid);
        if (d < bestD) { bestD = d; best = items[i]; }
      }
      if (best !== centered) {
        if (centered) centered.classList.remove('is-center');
        if (best) best.classList.add('is-center');
        centered = best;
      }
    }

    function frame(t) {
      var dt = last ? Math.min((t - last) / 1000, .1) : 0; last = t;
      factor += ((hover ? SLOW : 1) - factor) * Math.min(dt * 4, 1);
      if (anim) {
        var p = Math.min((t - anim.start) / anim.dur, 1), e = 1 - Math.pow(1 - p, 3);
        x = anim.from + anim.by * e;
        if (p >= 1) anim = null;
      } else if (!drag) {
        if (glide) {
          x += glide * dt;
          glide *= Math.pow(0.04, dt);           // fades to almost nothing in about a second
          if (Math.abs(glide) < 5) glide = 0;
        }
        var calm = performance.now() - lastTouch > RESUME_AFTER;
        if (calm && !waiting && !reduceMotion) x -= speed * factor * dt;
      }
      wrap();
      track.style.transform = 'translate3d(' + x + 'px,0,0)';
      markCentre();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    // Mouse / trackpad pointer over the band: slow down and show the arrows
    if (canHover) {
      band.addEventListener('mouseenter', function () { hover = true; band.classList.add('is-hover'); });
      band.addEventListener('mouseleave', function () { hover = false; band.classList.remove('is-hover'); });
    }

    // Two-finger sideways trackpad swipe (or shift + mouse wheel). Up/down is left to the page.
    band.addEventListener('wheel', function (e) {
      var dx = e.deltaX || (e.shiftKey ? e.deltaY : 0);
      if (!dx || Math.abs(dx) < Math.abs(e.deltaY) && !e.shiftKey) return;
      e.preventDefault();
      if (e.deltaMode === 1) dx *= 16;           // some mice report lines, not pixels
      anim = null; glide = 0;
      x -= dx;
      lastTouch = performance.now();
    }, { passive: false });

    // Finger swipe on phones and tablets. The first few pixels decide: sideways moves the band only,
    // up/down scrolls the page only, never both at once.
    band.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || e.target.closest('.band-arrow')) return;
      drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastT: performance.now(), v: 0 };
      moved = false; anim = null; glide = 0;
      lastTouch = performance.now();
    });
    band.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var now = performance.now(), dx = e.clientX - drag.lastX;
      if (!moved) {
        var ax = Math.abs(e.clientX - drag.startX), ay = Math.abs(e.clientY - drag.startY);
        if (Math.max(ax, ay) < 6) return;
        if (ay >= ax) { drag = null; return; }   // the page's scroll
        moved = true;
        dx = 0; drag.lastX = e.clientX;          // start from here, no jump
        try { band.setPointerCapture(e.pointerId); } catch (err) {}
      }
      x += dx;
      var dtm = Math.max(now - drag.lastT, 1);
      drag.v = drag.v * 0.6 + (dx / dtm * 1000) * 0.4;   // smoothed speed, px per second
      drag.lastX = e.clientX; drag.lastT = now;
      lastTouch = now;
    });
    band.addEventListener('touchmove', function (e) { if (drag && moved && e.cancelable) e.preventDefault(); }, { passive: false });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (moved && performance.now() - drag.lastT < 120) glide = Math.max(-2500, Math.min(2500, drag.v));
      drag = null;
      lastTouch = performance.now();
      if (moved) setTimeout(function () { moved = false; }, 400);
    }
    band.addEventListener('pointerup', endDrag);
    band.addEventListener('pointercancel', endDrag);
    // A swipe that ends on a card must not open it
    band.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);

    band.querySelectorAll('[data-dir]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dir = parseFloat(btn.getAttribute('data-dir'));
        var step = Math.max(band.clientWidth * 0.55, 220);
        glide = 0;
        anim = { start: performance.now(), dur: 650, from: x, by: -dir * step };
        lastTouch = performance.now();
      });
    });
  });

  // Language switch (EN / FR). French text lives in data-fr attributes next to the English.
  var DICT = {
    en: { close: 'Close video' },
    fr: { close: 'Fermer la vidéo' }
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
      document.documentElement.classList.toggle('over-frame', e.target.tagName === 'IFRAME');
      ring.classList.toggle('hover', !!e.target.closest('a, button, .card, .tile, input, textarea, select'));
    });
    // A touch screen on a device that also has a mouse (tablet, touch laptop): hide it while a finger is used
    window.addEventListener('pointerdown', function (e) {
      document.documentElement.classList.toggle('touched', e.pointerType !== 'mouse');
    }, { passive: true });
    window.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') document.documentElement.classList.remove('touched'); }, { passive: true });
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
      wrapEl.classList.remove('is-post');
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
      var reel = src.indexOf('https://www.instagram.com/') === 0;   // shown as a bare 9:16 video (see site.css)
      wrapEl.classList.toggle('is-reel', reel);
      frame.innerHTML = '<iframe src="' + src + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video"' + (reel ? ' scrolling="no"' : '') + '></iframe>';
      info.innerHTML =
        (img ? '<img class="lightbox__thumb" src="' + img.getAttribute('src') + '" alt="">' : '') +
        (label ? '<span class="label">' + label + '</span>' : '') +
        (title ? '<h3>' + title + '</h3>' : '') +
        ((sub || where) ? '<p class="lightbox__sub">' + [sub, where].filter(Boolean).join(' · ') + '</p>' : '') +
        // a project note shows only when the card has one (a data-pitch element); no placeholder box
        (pitch ? '<p class="lightbox__pitch">' + pitch + '</p>' : '') +
        (reel ? '<a class="btn btn--ghost li-post__btn" href="' + el.getAttribute('href') + '" target="_blank" rel="noopener"><span>' + (lang === 'fr' ? 'Voir sur Instagram' : 'View on Instagram') + '</span> <span aria-hidden="true">↗</span></a>' : '');
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
    // LinkedIn post: the real post, full screen; its own links and cookie buttons work
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-li]');
      if (!el) return;
      e.preventDefault();
      var url = el.getAttribute('href');
      var fr = document.documentElement.lang === 'fr';
      wrapEl.classList.remove('is-photo', 'is-reel');
      wrapEl.classList.add('is-vertical', 'is-post');
      frame.innerHTML = '<div class="li-post"><iframe src="' + el.getAttribute('data-li') + '" title="LinkedIn post" scrolling="no"></iframe></div>';
      info.innerHTML =
        '<span class="label">' + (fr ? 'Publication LinkedIn' : 'LinkedIn post') + '</span>' +
        '<h3>' + (fr ? '2 Cas d\'Or à Montréal' : '2 Cas d\'Or in Montréal') + '</h3>' +
        '<p class="lightbox__sub">' + text(el, '.li-card__meta') + '</p>' +
        '<a class="btn btn--solid li-post__btn" href="' + url + '" target="_blank" rel="noopener"><span>' + (fr ? 'Voir sur LinkedIn' : 'View on LinkedIn') + '</span> <span aria-hidden="true">↗</span></a>';
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
    // Photos: open full screen with the photo's info on the right
    function openPhoto(fig) {
      var img = fig.querySelector('img');
      var label = text(fig, '.card__info .label');
      var title = text(fig, '.card__info h3');
      var sub = text(fig, '.card__info p');
      wrapEl.classList.remove('is-vertical', 'is-post', 'is-reel');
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
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('open')) close(); });
  }

  // 3D projects: cover card → project gallery (all images) → full-screen viewer
  var pgal = document.querySelector('.pgal');
  var pview = document.querySelector('.pview');
  if (pgal && pview) {
    var gHead = pgal.querySelector('.pgal__head');
    var gGrid = pgal.querySelector('.pgal__grid');
    var vImg = pview.querySelector('.pview__img');
    var vCount = pview.querySelector('.pview__count');
    var vPrev = pview.querySelector('.pview__prev');
    var vNext = pview.querySelector('.pview__next');
    var images = [], title = '', current = 0, lastCard = null, lastThumb = null;

    function lock(on) { document.body.style.overflow = on ? 'hidden' : ''; }
    function openProject(card) {
      lastCard = card;
      images = (card.getAttribute('data-images') || '').split('|').filter(Boolean);
      var h = card.querySelector('h3');
      var tag = card.querySelector('.tag3d');
      var meta = card.querySelector('.card__info p');
      title = h ? h.firstChild.textContent.trim() : '';
      gHead.innerHTML = '<h3>' + title + '</h3>' + (tag ? tag.outerHTML : '') + (meta ? '<p>' + meta.innerHTML + '</p>' : '');
      // Thumbnail sizes ("900x506|…") reserve each image's shape so the masonry doesn't jump while loading
      var sizes = (card.getAttribute('data-sizes') || '').split('|');
      gGrid.innerHTML = images.map(function (src, i) {
        var wh = (sizes[i] || '').split('x');
        var dim = wh.length === 2 ? ' width="' + wh[0] + '" height="' + wh[1] + '"' : '';
        return '<button class="pgal__item" type="button" data-i="' + i + '" aria-label="' + title + ' ' + (i + 1) + ' / ' + images.length + '">' +
          '<img src="' + src.replace(/\.jpg$/, '-t.jpg') + '"' + dim + ' alt="' + title + ', image ' + (i + 1) + '" loading="lazy"></button>';
      }).join('');
      pgal.scrollTop = 0;
      pgal.classList.add('open');
      lock(true);
      pgal.querySelector('.pgal__close').focus();
    }
    function closeProject() {
      pgal.classList.remove('open');
      lock(false);
      if (lastCard) lastCard.focus();
    }
    function show(i) {
      current = (i + images.length) % images.length;
      vImg.src = images[current];
      vImg.alt = title + ', image ' + (current + 1);
      vCount.textContent = (current + 1) + ' / ' + images.length;
      vPrev.hidden = vNext.hidden = images.length < 2;
    }
    function openViewer(i, btn) {
      lastThumb = btn;
      show(i);
      pview.classList.add('open');
      pview.querySelector('.pview__close').focus();
    }
    function closeViewer() {
      pview.classList.remove('open');
      vImg.removeAttribute('src');
      if (lastThumb) lastThumb.focus();
    }

    document.querySelectorAll('[data-project]').forEach(function (card) {
      card.addEventListener('click', function () { openProject(card); });
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openProject(card); } });
    });
    gGrid.addEventListener('click', function (e) {
      var btn = e.target.closest('.pgal__item');
      if (btn) openViewer(+btn.getAttribute('data-i'), btn);
    });
    pgal.querySelector('.pgal__close').addEventListener('click', closeProject);
    pgal.addEventListener('click', function (e) { if (e.target === pgal) closeProject(); });
    pview.querySelector('.pview__close').addEventListener('click', closeViewer);
    pview.addEventListener('click', function (e) { if (e.target === pview) closeViewer(); });
    vPrev.addEventListener('click', function () { show(current - 1); });
    vNext.addEventListener('click', function () { show(current + 1); });
    document.addEventListener('keydown', function (e) {
      if (pview.classList.contains('open')) {
        if (e.key === 'Escape') closeViewer();
        else if (e.key === 'ArrowLeft') show(current - 1);
        else if (e.key === 'ArrowRight') show(current + 1);
      } else if (pgal.classList.contains('open') && e.key === 'Escape') closeProject();
    });
    // Swipe left/right on touch screens
    var tx = null;
    pview.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
    pview.addEventListener('touchend', function (e) {
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    });
  }

  // Contact form → opens the visitor's email app with the message pre-filled
  // Email and phone rows: the link opens the mail or call app (on phones, straight to the call). On a computer, which may
  // have no such app, the address or number is copied as well, and the row says so.
  if (canHover && navigator.clipboard) document.querySelectorAll('[data-copy]').forEach(function (row) {
    var t;
    row.addEventListener('click', function () {
      navigator.clipboard.writeText(row.getAttribute('data-copy')).then(function () {
        row.classList.add('is-copied');
        clearTimeout(t); t = setTimeout(function () { row.classList.remove('is-copied'); }, 2200);
      }, function () {});
    });
  });

  // Contact form: sent from the page itself (Web3Forms delivers it to the mailbox), then the form gives way
  // to a thank-you with the visitor's message shown as a quote.
  var form = document.querySelector('#contact-form');
  if (form) {
    var grid = document.querySelector('.ct-grid'), thanks = document.querySelector('.ct-thanks');
    var fail = document.querySelector('.form-msg'), sending = false;
    // The "message sent" sound. Browsers only allow sound after a click, so it is made ready when "Send message"
    // is pressed (the file is fetched as soon as someone starts on the form) and played once the message has left.
    var SOUND_DB = -16;                     // loudness against the original file, in decibels
    var audio = null, bytes = null, chime = null;
    var fetchSound = function () {
      if (!bytes) bytes = fetch('assets/sfx/message-sent.mp3').then(function (r) { return r.ok ? r.arrayBuffer() : null; }).catch(function () { return null; });
      return bytes;
    };
    form.addEventListener('focusin', fetchSound, { once: true });
    var readySound = function () {
      try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch (e) { audio = null; return; }
      if (!chime) fetchSound().then(function (b) { if (b && !chime) audio.decodeAudioData(b.slice(0), function (d) { chime = d; }, function () {}); });
    };
    var ding = function (wait) {
      if (!audio || !chime || audio.state !== 'running') return;
      var src = audio.createBufferSource(), vol = audio.createGain();
      src.buffer = chime;
      vol.gain.value = Math.pow(10, SOUND_DB / 20);
      src.connect(vol); vol.connect(audio.destination);
      src.start(audio.currentTime + wait);
    };
    var showThanks = function (name, email, message) {
      // textContent only: what the visitor typed is never read as HTML
      var quote = thanks.querySelector('.ct-quote'), parts = message.split(/(\s+)/), n = 0;
      var words = parts.filter(function (w) { return w.trim(); }).length;
      var step = Math.min(70, 2200 / Math.max(words, 1));   // a long message does not take longer than a short one
      quote.textContent = '';
      quote.classList.toggle('is-long', message.length > 220);
      quote.classList.toggle('is-xlong', message.length > 700);
      parts.forEach(function (w) {
        if (!w.trim()) { quote.appendChild(document.createTextNode(w)); return; }
        var s = document.createElement('span');
        s.textContent = w; s.style.animationDelay = Math.round(1400 + step * n++) + 'ms';
        quote.appendChild(s);
      });
      thanks.style.setProperty('--after', Math.round(1700 + step * words) + 'ms');
      thanks.querySelector('.ct-by').textContent = name;
      thanks.querySelector('.ct-mail').textContent = email;
      grid.classList.add('is-leaving');
      setTimeout(function () {
        grid.hidden = true; thanks.hidden = false;
        var r = thanks.getBoundingClientRect(), room = Math.max(90, (window.innerHeight - r.height) / 2);
        window.scrollTo({ top: window.scrollY + r.top - room, behavior: 'instant' });
        thanks.focus({ preventScroll: true });
        ding(reduceMotion ? 0 : .72);   // as the check mark is drawn
      }, reduceMotion ? 0 : 500);
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      var d = new FormData(form), get = function (k) { return String(d.get(k) || '').trim(); };
      var name = (get('first') + ' ' + get('last')).trim(), email = get('email'), message = get('message');
      sending = true;
      readySound();
      fail.classList.remove('show');
      form.classList.add('is-sending');
      var stop = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (stop) stop.abort(); }, 20000);
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        signal: stop ? stop.signal : undefined,
        body: JSON.stringify({
          access_key: form.getAttribute('data-key'),
          subject: 'Project enquiry' + (get('type') ? ' — ' + get('type') : '') + ' from ' + name,
          from_name: name, name: name, email: email, replyto: email,
          company: get('company') || '-', project_type: get('type') || '-', message: message,
          botcheck: !!d.get('botcheck')
        })
      }).then(function (res) { return res.json().then(function (j) { if (!res.ok || !j.success) throw new Error('not sent'); }); })
        .then(function () { showThanks(name, email, message); })
        .catch(function () { fail.classList.add('show'); fail.scrollIntoView({ block: 'center' }); })
        .then(function () { clearTimeout(timer); sending = false; form.classList.remove('is-sending'); });
    });
    thanks.querySelector('button').addEventListener('click', function () {
      form.querySelector('#message').value = '';
      thanks.hidden = true; grid.hidden = false; grid.classList.remove('is-leaving');
      document.querySelector('.ct-form-head').scrollIntoView({ block: 'center', behavior: 'instant' });
      form.querySelector('#message').focus({ preventScroll: true });
    });
  }
})();
