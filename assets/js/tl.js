/* Film-strip timeline (home, Work and About; turned on by body.fx-g fx-g-film in the HTML).
   Each section is a frame on the strip; a selection frame and a playhead follow the scroll,
   a timecode counts like an editing suite. Horizontal along the bottom on desktop,
   vertical on the right on phones, under the thumb (see tl.css). On Work, the chapters come from the Work menu;
   on About, they are the career chapters listed in the page's hidden .tl-chapters list. */
(function () {
  var body = document.body, root = document.documentElement;
  var FPS = 25, PX_PER_FRAME = 3;          // 3px of scroll = 1 frame of "film"
  var NAMES = {
    en: { hero: 'Intro', foot: 'End credits', play: 'Go to' },
    fr: { hero: 'Intro', foot: 'Générique', play: 'Aller à' }
  };

  if (!body.classList.contains('fx-g')) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var tl = document.createElement('aside');
  tl.className = 'tl';
  tl.setAttribute('aria-label', 'Page timeline');
  tl.innerHTML =
    '<div class="tl__top"><i class="tl__rec"></i><span class="tl__tc">00:00:00:00</span></div>' +
    '<div class="tl__body"><div class="tl__ruler"></div><div class="tl__strip"><div class="tl__track"></div></div><div class="tl__gate"><span class="tl__gname"></span></div><div class="tl__playhead"><b></b></div></div>' +
    '<div class="tl__bottom"><span class="tl__v">V1</span><span class="tl__name"></span></div>';
  body.appendChild(tl);
  var track = tl.querySelector('.tl__track'), strip = tl.querySelector('.tl__strip');
  var tc = tl.querySelector('.tl__tc'), nameEl = tl.querySelector('.tl__name');
  var gate = tl.querySelector('.tl__gate'), gname = tl.querySelector('.tl__gname');

  var clips = [], docH = 0, relayout = false;
  function lang() { return root.lang === 'fr' ? 'fr' : 'en'; }
  // A section that is one of the Work categories takes its name and number from the Work menu
  function chapter(el) {
    if (!el.id) return null;
    var a = document.querySelector('.drop a[href$="#' + el.id + '"]');
    if (!a) return null;
    var num = a.querySelector('i'), name = a.querySelector('span');
    return { num: num ? num.textContent.trim() : '', label: name ? name.textContent.trim() : '' };
  }
  function labelFor(el) {
    var n = NAMES[lang()];
    if (el.querySelector('blockquote') && !el.querySelector('h1, h2')) return '';
    if (el.matches('.hero, .hero-pin') || el.classList.contains('page-hero') || el.classList.contains('p-hero')) return n.hero;
    if (el.tagName === 'FOOTER') return n.foot;
    var lab = el.querySelector('.eyebrow, .clients-label, .label');
    var h = el.querySelector('h1, h2');
    var t = (lab && lab.textContent.trim()) || (h && h.textContent.trim()) || el.getAttribute('aria-label') || '';
    return t.length > 26 ? t.slice(0, 24) + '…' : t;
  }

  function layout() {
    // never rebuild the strip under a finger: removing the touched frame would cut the drag
    if (drag || typeof target === 'number' || typeof shown === 'number') { relayout = true; return; }
    relayout = false;
    var els = Array.prototype.slice.call(document.querySelectorAll('main > section, main > .hero-pin, footer'))
      .filter(function (el) { return el.offsetHeight > 0 && !el.classList.contains('fx-words'); });
    docH = root.scrollHeight;
    active = -1;
    track.innerHTML = '';
    // sections with no name of their own (a quote, a decorative band) are folded into the clip before them
    var parts = [];
    // Career mode (About): the strip holds the chapters listed in .tl-chapters, shared evenly over the whole page
    var career = document.querySelectorAll('.tl-chapters li');
    if (career.length) {
      Array.prototype.forEach.call(career, function (li, i) {
        parts.push({ el: li, top: i / career.length * docH, h: docH / career.length,
          label: li.textContent.trim(), num: li.getAttribute('data-num') || '', img: li.getAttribute('data-img'), frac: i / career.length });
      });
    }
    if (!career.length) els.forEach(function (el) {
      var top = el.getBoundingClientRect().top + window.scrollY, h = el.offsetHeight;
      var ch = chapter(el), label = ch ? ch.label : labelFor(el);
      if (!label && parts.length) { parts[parts.length - 1].h = top + h - parts[parts.length - 1].top; return; }
      parts.push({ el: el, top: top, h: h, label: label, num: ch ? ch.num : '' });
    });
    clips = parts.map(function (part, i) {
      var el = part.el, top = part.top, h = part.h, label = part.label;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tl__clip' + (part.num ? ' is-chapter' : '');
      // start and length along the strip: CSS reads them as top/height (vertical) or left/width (horizontal)
      b.style.setProperty('--s', (top / docH * 100) + '%');
      b.style.setProperty('--l', (h / docH * 100) + '%');
      b.innerHTML = '<span class="tl__num">' + (part.num || '') + '</span><span class="tl__lbl">' + label + '</span>';
      b.setAttribute('aria-label', NAMES[lang()].play + ' ' + label);
      var img = part.img ? { src: new URL(part.img, document.baseURI).href } : el.querySelector('.hero__portrait img, .card img, .feature__media img, img[src$=".jpg"]');
      if (img) b.style.setProperty('--img', 'url("' + (img.currentSrc || img.src) + '")');
      b.addEventListener('click', function (e) {
        if (dragged) { e.preventDefault(); return; }   // the end of a drag is not a click
        var to = part.frac != null
          ? part.frac * Math.max(0, root.scrollHeight - window.innerHeight) + 2   // career chapter: its share of the scroll
          : Math.max(0, top - 60);
        window.scrollTo({ top: to, behavior: reduce ? 'auto' : 'smooth' });
      });
      track.appendChild(b);
      return { el: el, btn: b, top: top, h: h, label: label, num: part.num };
    });
  }

  function fmt(f) {
    var ff = f % FPS, s = Math.floor(f / FPS), ss = s % 60, mm = Math.floor(s / 60) % 60, hh = Math.floor(s / 3600);
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return p(hh) + ':' + p(mm) + ':' + p(ss) + ':' + p(ff);
  }

  // Show while scrolling, fade out after a moment of calm (stays while hovered)
  var hideT = null, hovered = false, lastY = window.scrollY;
  var mobileMQ = window.matchMedia('(hover: none), (max-width: 820px)');
  var quietUntil = 0, bandHold = false, touching = false;
  // on phones it stays 4 s: while the page still glides after a flick, iPhones keep every touch for themselves
  // (the site gets no event), so the strip must still be there once the glide is really over
  function scheduleHide() {
    clearTimeout(hideT);
    hideT = setTimeout(function () { if (drag) { scheduleHide(); return; } if (!hovered && !touching) tl.classList.remove('is-on'); }, mobileMQ.matches ? 4000 : 1800);
  }
  // Home: the portrait plays first. The band waits until the page itself starts to move.
  var pinned = document.querySelector('.hero-pin');
  function quietTop() {
    var v = pinned && parseFloat(pinned.getAttribute('data-moves'));
    return Math.max(1, v || 0);
  }
  function wake() {
    if (bandHold || performance.now() < quietUntil) return;
    tl.classList.add('is-on');
    scheduleHide();
  }
  function hideNow() {
    clearTimeout(hideT);
    hovered = false;
    tl.classList.remove('is-on');
  }
  // Phones: a finger on the screen keeps the band where it is (shown while scrolling, never hidden by the
  // touch itself). Only swiping the clients band hides it, so the logos can be seen.
  // Touch events, not pointer events: iOS cancels the pointer as soon as a scroll starts.
  window.addEventListener('touchstart', function (e) {
    if (!mobileMQ.matches || tl.contains(e.target)) return;
    if (e.target.closest && e.target.closest('[data-band]')) { bandHold = true; hideNow(); return; }
    touching = true;
    clearTimeout(hideT);
    var t = e.touches[0]; tap = e.touches.length === 1 ? { x: t.clientX, y: t.clientY, at: performance.now(), el: e.target } : null;
  }, { passive: true, capture: true });
  // a simple tap on the page (not on a link or a button) brings the band back
  var tap = null;
  function tapped(e) {
    var t = tap, c = e.changedTouches && e.changedTouches[0]; tap = null;
    if (!t || e.type !== 'touchend' || !c || performance.now() - t.at > 500 || Math.abs(c.clientX - t.x) + Math.abs(c.clientY - t.y) > 12) return false;
    return window.scrollY > quietTop() && !(t.el.closest && t.el.closest('a, button, input, textarea, select, label, iframe, video, [role="button"], .nav, .lightbox, .pgal'));
  }
  // While a finger scrolls, iPhones report the page position one step behind what is on screen. The finger says where
  // the page really is, so the band shows up with the movement and not after it.
  var pull = null, PAN = 10;                              // PAN: px the finger travels before the page starts to follow
  window.addEventListener('touchstart', function (e) {
    var t = e.touches[0];
    pull = mobileMQ.matches && e.touches.length === 1 && !tl.contains(e.target) ? { x: t.clientX, y: t.clientY, from: window.scrollY, at: window.scrollY, moving: false } : null;
  }, { passive: true, capture: true });
  window.addEventListener('touchmove', function (e) {
    if (!pull) return;
    var t = e.touches[0], dy = pull.y - t.clientY;
    if (e.touches.length > 1 || (!pull.moving && Math.abs(t.clientX - pull.x) > Math.abs(dy) + 4)) { pull = null; return; }   // a pinch, or a sideways swipe
    if (window.scrollY !== pull.from) pull.moving = true;                     // the page does follow this finger
    pull.at = Math.max(0, pull.from + (Math.abs(dy) > PAN ? dy - (dy > 0 ? PAN : -PAN) : 0));
  }, { passive: true, capture: true });
  ['touchend', 'touchcancel'].forEach(function (n) { window.addEventListener(n, function () { pull = null; }, { passive: true, capture: true }); });
  // the phone cancels the pointer at the very moment it starts to scroll the page with this finger
  window.addEventListener('pointercancel', function (e) { if (pull && e.pointerType === 'touch') pull.moving = true; }, { passive: true, capture: true });
  function liveY() { return pull && pull.moving ? pull.at : window.scrollY; }

  function touchEnd(e) {
    if (bandHold) { bandHold = false; quietUntil = performance.now() + 300; }
    if (!touching) return;
    touching = false;
    if (tapped(e)) wake();
    if (tl.classList.contains('is-on')) scheduleHide();
  }
  window.addEventListener('touchend', touchEnd, { passive: true, capture: true });
  window.addEventListener('touchcancel', touchEnd, { passive: true, capture: true });
  // a real mouse only: phones fire mouseenter on a tap and never the mouseleave, which would pin the band on
  tl.addEventListener('mouseenter', function () { if (mobileMQ.matches) return; hovered = true; tl.classList.add('is-on'); });
  tl.addEventListener('mouseleave', function () { if (mobileMQ.matches) return; hovered = false; wake(); });

  // Scrub: press on the strip and drag, the page follows like a scrollbar handle.
  // Along the strip from left to right (desktop) or top to bottom (phones), start = top of the page, end = bottom.
  var stripBody = tl.querySelector('.tl__body'), drag = null, dragged = false;
  function horizontal() { return getComputedStyle(tl).flexDirection === 'row'; }
  // A finger drags a short strip for a very long page (about 30px of page per px of finger). So with a finger the
  // strip and the page are separate: the playhead, the frame and the name sit exactly under the finger (shown),
  // and the page glides after them.
  var target = null, shown = null, glideY = 0, glideLast = 0;
  function jump(y) { window.scrollTo({ top: y, behavior: 'instant' }); }
  function stopGlide() { target = null; shown = null; }
  function glide(t) {
    if (target === null) return;
    var dt = Math.min(Math.max(t - glideLast, 0) / 1000, .05); glideLast = t;
    glideY += (target - glideY) * (1 - Math.exp(-dt * 12));
    if (Math.abs(target - glideY) < 1) {
      glideY = target;
      if (!drag) { jump(glideY); stopGlide(); return; }
    }
    jump(glideY);
    requestAnimationFrame(glide);
  }
  function glideTo(y) {
    if (reduce) { jump(y); if (!drag) stopGlide(); return; }
    var idle = target === null;
    target = y;
    if (idle) { glideY = window.scrollY; glideLast = performance.now(); requestAnimationFrame(glide); }
  }
  function along(pt, r, h) {
    var f = h ? (pt.clientX - r.left) / r.width : (pt.clientY - r.top) / r.height;
    return Math.min(Math.max(f, 0), 1);
  }
  function pageMax() { return Math.max(0, root.scrollHeight - window.innerHeight); }

  // Finger: touch events only. Pointer events are cancelled by the phone as soon as it thinks of scrolling.
  var SLACK = 1.5;                                        // px a resting finger may tremble without moving anything
  function myTouch(e) {
    for (var i = 0; i < e.changedTouches.length; i++) if (drag && e.changedTouches[i].identifier === drag.id) return e.changedTouches[i];
    return null;
  }
  tl.addEventListener('touchstart', function (e) {
    if (e.cancelable) e.preventDefault();                 // the strip takes the whole gesture
    if (drag) return;
    var t = e.changedTouches[0], h = horizontal();
    stopGlide();
    jump(window.scrollY);                                 // stops a tap's smooth scroll that is still running
    // the strip is measured once: the address bar folding away must not shift it under the finger
    drag = { touch: true, id: t.identifier, x: t.clientX, y: t.clientY, h: h, rect: stripBody.getBoundingClientRect(),
      at: h ? t.clientX : t.clientY, max: pageMax(), clip: clipAt(t) };
    dragged = false;
    tl.classList.add('is-on', 'is-scrubbing');
  }, { passive: false });
  tl.addEventListener('touchmove', function (e) {
    if (e.cancelable) e.preventDefault();
    var t = myTouch(e);
    if (!t) return;
    if (!dragged && Math.abs(t.clientX - drag.x) + Math.abs(t.clientY - drag.y) < 5) return;
    dragged = true;
    var v = drag.h ? t.clientX : t.clientY;
    if (v > drag.at + SLACK) drag.at = v - SLACK;
    else if (v < drag.at - SLACK) drag.at = v + SLACK;
    shown = along({ clientX: drag.at, clientY: drag.at }, drag.rect, drag.h);
    // Touched while the page was still gliding, the phone may keep the scroll for itself. The strip follows the
    // finger all the same, and the page joins it when the finger lifts, so the two never fight.
    if (e.cancelable) glideTo(shown * drag.max);
  }, { passive: false });
  function touchDone(e) {
    if (!myTouch(e)) return;
    if (e.cancelable) e.preventDefault();
    var d = drag;
    drag = null;
    tl.classList.remove('is-scrubbing');
    wake(); scheduleHide();
    if (dragged) glideTo(shown * d.max);
    else if (d.clip && e.type === 'touchend') d.clip.click();   // a simple tap on a frame goes to its section
    dragged = false;
  }
  tl.addEventListener('touchend', touchDone, { passive: false });
  tl.addEventListener('touchcancel', touchDone, { passive: false });
  // a finger anywhere else on the page stops a glide that is still settling
  window.addEventListener('touchstart', function (e) { if (!drag && !tl.contains(e.target)) stopGlide(); }, { passive: true, capture: true });
  // a finger is wider than the strip: a touch just beside a frame counts for that frame
  function clipAt(e) {
    var h = horizontal();
    for (var i = 0; i < clips.length; i++) {
      var r = clips[i].btn.getBoundingClientRect();
      if (h ? e.clientX >= r.left && e.clientX < r.right : e.clientY >= r.top && e.clientY < r.bottom) return clips[i].btn;
    }
    return null;
  }
  // Mouse: the page follows directly
  tl.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0 || drag || !stripBody.contains(e.target)) return;
    stopGlide();
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, max: pageMax() };
    dragged = false;
    hovered = true; tl.classList.add('is-on', 'is-scrubbing');
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag || drag.touch || e.pointerId !== drag.id) return;
    if (!dragged && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 5) return;
    if (!dragged) { dragged = true; try { tl.setPointerCapture(e.pointerId); } catch (err) {} }
    e.preventDefault();
    jump(along(e, stripBody.getBoundingClientRect(), horizontal()) * drag.max);
  }, { passive: false });
  function endDrag(e) {
    if (!drag || drag.touch || e.pointerId !== drag.id) return;
    drag = null;
    tl.classList.remove('is-scrubbing');
    wake();
    setTimeout(function () { dragged = false; }, 0);      // let the click that follows see the drag
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  // A hover zone along the bottom (or right) edge brings it back without scrolling
  document.addEventListener('mousemove', function (e) { if (window.scrollY > quietTop() && (horizontal() ? e.clientY > window.innerHeight - 110 : e.clientX > window.innerWidth - 70)) wake(); }, { passive: true });

  var active = -1;
  function tick() {
    if (!body.classList.contains('fx-g')) { requestAnimationFrame(tick); return; }
    var y = window.scrollY, vh = window.innerHeight, max = Math.max(1, docH - vh), quiet = quietTop();
    if (relayout || Math.abs(root.scrollHeight - docH) > 4) layout();
    var p = Math.min(Math.max(y / max, 0), 1);
    var rel = shown !== null ? shown : (y + vh * p) / docH;   // under a finger the playhead is where the finger is
    var pos = rel * docH;                            // the point of the page the playhead stands on
    var ly = liveY();                                // where the page is on screen right now
    if (Math.abs(ly - lastY) > 1) { if (ly > quiet) wake(); lastY = ly; }
    if (ly <= quiet && !drag && shown === null && (quiet > 1 || !hovered)) {
      hovered = false; tl.classList.remove('is-on');
      if (quiet > 1 && active !== -1) { requestAnimationFrame(tick); return; }   // out of sight: nothing to update
    }

    tc.textContent = fmt(Math.round(y / PX_PER_FRAME));
    tl.style.setProperty('--p', rel.toFixed(5));
    tl.style.setProperty('--sy', (-y / 5).toFixed(1) + 'px');

    var a = 0;
    for (var i = 0; i < clips.length; i++) if (pos >= clips[i].top) a = i;
    if (a !== active && clips[a]) {
      if (clips[active]) clips[active].btn.classList.remove('is-active');
      clips[a].btn.classList.add('is-active');
      nameEl.textContent = clips[a].label;
      gname.innerHTML = (clips[a].num ? '<i>' + clips[a].num + '</i>' : '') + clips[a].label;
      gate.style.setProperty('--s', (clips[a].top / docH * 100) + '%');
      gate.style.setProperty('--l', (clips[a].h / docH * 100) + '%');
      active = a;
    }
    // progress inside the active clip fills it like a render bar
    if (clips[a]) clips[a].btn.style.setProperty('--fill', Math.min(Math.max((pos - clips[a].top) / clips[a].h, 0), 1).toFixed(3));
    for (var j = 0; j < clips.length; j++) {
      if (j !== a) clips[j].btn.style.setProperty('--fill', j < a ? 1 : 0);
      clips[j].btn.classList.toggle('is-past', j < a);
    }
    requestAnimationFrame(tick);
  }

  // on phones the address bar folding away also fires resize, several times, right as the first scroll starts
  var layW = window.innerWidth;
  window.addEventListener('resize', function () { if (mobileMQ.matches && window.innerWidth === layW) return; layW = window.innerWidth; layout(); });
  window.addEventListener('load', layout);
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setTimeout(function () { layout(); active = -1; }, 30); });
  });
  layout();
  requestAnimationFrame(tick);
  window.fxTimeline = { layout: function () { setTimeout(function () { layout(); active = -1; }, 30); } };
})();
