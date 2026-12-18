/* Scroll animations for the home page (all effects) and the Work page (3D cards only). Loaded after site.js.
   Each effect is turned on by a class on <body> (set in index.html):
   fx-a  cinematic hero intro + hero scroll-out
   fx-b  heading words light up with the scroll + stats count up
   fx-c3 project cards tilt into place in 3D, and tilt under the mouse
   fx-d  a soft peach light follows the cursor ("Painting with light")
   fx-e  sections slide over one another like cards
   fx-h  the footer finale: the logo lands in the middle of the screen, then the name, title and details follow
   People who ask their system for reduced motion get none of them. */
(function () {
  var body = document.body;

  /* ---------- Logo intro (home, first visit in this tab): the N draws itself, then the page opens ---------- */
  var html = document.documentElement, intro = document.querySelector('.intro');
  var introDone = !(intro && html.classList.contains('intro-on'));
  var afterIntro = [];
  function whenIntroDone(fn) { if (introDone) fn(); else afterIntro.push(fn); }
  if (!introDone) {
    // Viewfinder: at the hand-off, four HTML corners are laid exactly over the logo's drawn corners, then glide
    // (transform only) to just outside the header logo (left) and the last header control, the menu button or
    // "Let's talk" (right); the bottom corners sit the same distance from the bottom. Sizes are in px, measured now.
    var vfs = intro.querySelectorAll('.intro__vf');
    var placeViewfinder = function () {
      var lg = intro.querySelector('.intro__logo').getBoundingClientRect(), u = lg.width / 100;
      var box = intro.getBoundingClientRect(), W = box.width, H = box.height, gap = 8;
      var mark = document.querySelector('.nav__logo') || document.querySelector('.nav__mark');
      var mr = mark ? mark.getBoundingClientRect() : { left: 24, top: 24 }, right = 0;
      document.querySelectorAll('.nav a, .nav button').forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.width && r.height && r.right <= W && r.right > right) right = r.right;
      });
      if (!right) right = W - mr.left;
      var L = Math.max(4, mr.left - gap), T = Math.max(4, mr.top - gap), R = Math.min(W - 4, right + gap), B = H - T;
      // start boxes = the logo's corner strokes (square caps included): [x, y, w, h] in logo units
      var start = [[4, 4, 24, 24], [72, 4, 24, 24], [84, 72, 12, 24], [4, 72, 12, 24]];
      // Each corner is held by its outer edges (right/bottom for the right/bottom ones), so whatever its size
      // the arms stay outside the controls: on iPhone the menu button was crossed by a corner that had not grown.
      var rightSide = [0, 1, 1, 0], bottomSide = [0, 0, 1, 1];
      vfs.forEach(function (el, k) {
        var a = start[k], x = lg.left + a[0] * u, y = lg.top + a[1] * u;
        var w = a[2] * u, h = a[3] * u, r = rightSide[k], b = bottomSide[k];
        el.style.cssText = (r ? 'right:' + (W - x - w) : 'left:' + x) + 'px;' + (b ? 'bottom:' + (H - y - h) : 'top:' + y) + 'px;--w0:' + a[2] * u + 'px;--h0:' + a[3] * u + 'px;--b0:' + 4 * u + 'px;' +
          '--tx:' + (r ? R - x - w : L - x) + 'px;--ty:' + (b ? B - y - h : T - y) + 'px;';
      });
    };
    var closeT;
    var open = function () {
      clearTimeout(closeT);
      if (html.classList.contains('intro-out')) return;
      placeViewfinder();
      void intro.offsetWidth;   // lay the corners down where the logo's corners are before they start to move
      html.classList.add('intro-out', 'intro-reveal');
      try { sessionStorage.setItem('nIntro', '1'); } catch (e) {}
      // the home intro starts while the transition is still running
      setTimeout(function () { introDone = true; afterIntro.splice(0).forEach(function (fn) { fn(); }); }, 600);
      setTimeout(function () { html.classList.remove('intro-on', 'intro-out'); intro.remove(); }, 2700);
      setTimeout(function () { html.classList.remove('intro-reveal'); }, 2700);
    };
    closeT = setTimeout(open, 2500);
    intro.addEventListener('click', open);          // a click or tap skips it
    window.addEventListener('keydown', open, { once: true });
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    body.classList.remove('fx-a', 'fx-b', 'fx-c3', 'fx-d', 'fx-e', 'fx-h');
    return;
  }
  function on(k) { return body.classList.contains(k); }
  var hover = window.matchMedia('(hover: hover)').matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var vh = window.innerHeight;
  window.addEventListener('resize', function () { vh = window.innerHeight; });

  /* ---------- A. hero intro ---------- */
  var hero = document.querySelector('.hero');
  if (on('fx-a')) {
    // Each title line sits in a mask it rises out of (the mask wraps the translated span, so the language switch keeps it)
    document.querySelectorAll('.hero h1 > span').forEach(function (s) {
      var m = document.createElement('span'); m.className = 'fx-mask';
      s.parentNode.insertBefore(m, s); m.appendChild(s);
    });
    whenIntroDone(function () { requestAnimationFrame(function () { requestAnimationFrame(function () { body.classList.add('fx-go'); }); }); });
  }

  /* ---------- H. footer finale ---------- */
  var foot = document.querySelector('.foot');
  if (on('fx-h') && foot && 'IntersectionObserver' in window) {
    // The name is split into letters that settle one after another (it has no translation, so this is done once)
    var mark = foot.querySelector('.fmark');
    if (mark) {
      var n = 0, txt = mark.textContent.trim();
      mark.setAttribute('aria-label', txt);
      mark.innerHTML = txt.split(' ').map(function (w) {
        return '<span class="fx-fw" aria-hidden="true">' + w.split('').map(function (ch) {
          return '<span class="fx-fl" style="--i:' + (n++) + '">' + ch + '</span>';
        }).join('') + '</span>';
      }).join(' ');
    }
    // Plays when the footer comes up, and again the next time after it has gone back down out of view
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.intersectionRatio >= .3) foot.classList.add('fx-in');
        else if (!e.isIntersecting && e.boundingClientRect.top > 0) foot.classList.remove('fx-in');
      });
    }, { threshold: [0, .3] }).observe(foot);
  }

  /* ---------- B. words light up + count-up ---------- */
  var wordTargets = on('fx-b') ? Array.prototype.slice.call(document.querySelectorAll('main .section .h-lg, main .section .lead')) : [];
  function split(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) if (n.nodeValue.trim() && !(n.parentNode.classList && n.parentNode.classList.contains('fx-w'))) nodes.push(n);
    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var w = document.createElement('span'); w.className = 'fx-w'; w.textContent = part; frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
    el._words = Array.prototype.slice.call(el.querySelectorAll('.fx-w'));
  }
  function splitAll() { wordTargets.forEach(split); }
  splitAll();
  // The language switch rewrites these texts: split them again
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setTimeout(splitAll, 0); });
  });

  var stats = on('fx-b') ? Array.prototype.slice.call(document.querySelectorAll('.stat b')) : [];
  var counted = false;
  // 360° follows the scroll: full circle while its band is in the middle of the screen, unwinding as it moves away, up or down
  var turn = stats.filter(function (b) { return b.textContent.trim() === '360°'; })[0], turnAt = null;
  stats = stats.filter(function (b) { return b !== turn; });
  if (turn) turn.textContent = '0°';
  function countUp() {
    counted = true;
    stats.forEach(function (b, i) {
      var target = parseInt(b.textContent, 10);
      var suffix = b.textContent.replace(/^\d+/, ''); // keeps the ° of 360°
      if (isNaN(target)) { // the ∞ sign spins in, words (Paris) rise in
        var spin = b.textContent.trim() === '∞';
        b.animate([{ opacity: 0, transform: spin ? 'rotate(-180deg) scale(.4)' : 'translateY(40%)' }, { opacity: 1, transform: 'none' }], { duration: 1400, delay: 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        return;
      }
      var t0 = null, dur = 1600 + i * 150;
      function step(t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
        b.textContent = Math.round(target * e) + suffix;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* ---------- C. 3D cards ---------- */
  var cards = on('fx-c3') ? Array.prototype.slice.call(document.querySelectorAll('.work-grid .card, .masonry--cards .card, .m3d .card, .skills .skill, .about-photo')) : [];
  if (hover) cards.forEach(function (c) {
    c.addEventListener('mousemove', function (e) {
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--try', ((x - .5) * 12).toFixed(2) + 'deg');
      c.style.setProperty('--trx', ((.5 - y) * 10).toFixed(2) + 'deg');
      c.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
      c.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      c.style.setProperty('--glare', '1');
    });
    c.addEventListener('mouseleave', function () {
      c.style.setProperty('--try', '0deg'); c.style.setProperty('--trx', '0deg'); c.style.setProperty('--glare', '0');
    });
  });

  /* ---------- D. light ---------- */
  var light = null, mx = window.innerWidth / 2, my = window.innerHeight / 2, lx = mx, ly = my;
  window.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
  if (on('fx-d') && hover) {
    light = document.createElement('div'); light.className = 'fx-light'; light.setAttribute('aria-hidden', 'true');
    body.appendChild(light);
  }

  /* ---------- E. sections ---------- */
  var sections = on('fx-e') ? Array.prototype.slice.call(document.querySelectorAll('main > section:not(.hero)')) : [];

  /* ---------- one frame loop for all of them ---------- */
  // written only when it changes: on a phone every write makes the whole hero restyle
  var heroNow = {}, heroH = hero ? hero.offsetHeight : 1;
  if (hero && 'ResizeObserver' in window) new ResizeObserver(function () { heroH = hero.offsetHeight || 1; }).observe(hero);
  function heroSet(k, v) { if (heroNow[k] !== v) { heroNow[k] = v; hero.style.setProperty(k, v); } }
  function tick() {
    var y = window.scrollY;

    if (hero && on('fx-a')) {
      // the home hero is held in place first (portrait.js): it only starts to leave after that
      var pinned = hero.parentNode.classList.contains('hero-pin') ? +hero.parentNode.getAttribute('data-moves') || 0 : 0;
      heroSet('--hp', clamp((y - pinned) / heroH, 0, 1).toFixed(4));
      heroSet('--mx', (mx / window.innerWidth - .5).toFixed(3));
      heroSet('--my', (my / vh - .5).toFixed(3));
    }

    wordTargets.forEach(function (el) {
      var r = el.getBoundingClientRect(), words = el._words || [];
      if (r.bottom < -50 || r.top > vh + 50) return;
      var p = clamp((vh * .92 - r.top) / (vh * .5), 0, 1), n = words.length;
      for (var i = 0; i < n; i++) words[i].style.setProperty('--o', (.16 + clamp(p * n * 1.15 - i, 0, 1) * .84).toFixed(3));
    });
    if (!counted && stats[0] && stats[0].getBoundingClientRect().top < vh * .85) countUp();

    if (turn) {
      var tr = turn.parentNode.getBoundingClientRect(), away = Math.abs((tr.top + tr.bottom) / 2 - vh / 2) / vh;   // 0 = dead centre, .5 = at the edge
      var deg = 360 * (1 - clamp((away - .2) / .3, 0, 1));   // 360 holds over the middle 40% of the screen
      turnAt = turnAt == null ? deg : turnAt + (deg - turnAt) * .16; if (Math.abs(deg - turnAt) < .4) turnAt = deg;
      var txt = Math.round(turnAt) + '°'; if (turn.textContent !== txt) turn.textContent = txt;
    }

    cards.forEach(function (c) {
      // Measure where the card sits in the layout, not where its 3D tilt has moved it:
      // measuring the tilted card fed its own movement back in and made it jump.
      var top = 0, el = c;
      while (el) { top += el.offsetTop; el = el.offsetParent; }
      top -= y;
      // Arrives over most of a screen of scrolling, with a soft start and a soft landing
      var p = clamp((vh * 1.02 - top) / (vh * .75), 0, 1);
      var target = p * p * (3 - 2 * p);
      // then eased frame by frame, so a jumpy mouse wheel still gives a smooth glide
      var e = c._e == null ? target : c._e + (target - c._e) * .14;
      if (Math.abs(target - e) < .001) e = target;
      if (e === c._e) return;
      c._e = e;
      c.style.setProperty('--co', Math.min(1, e * 1.4).toFixed(3));
      c.style.setProperty('--cy', ((1 - e) * 90).toFixed(1) + 'px');
      c.style.setProperty('--cz', ((1 - e) * -260).toFixed(1) + 'px');
      c.style.setProperty('--crx', ((1 - e) * 32).toFixed(2) + 'deg');
    });

    if (light) {
      lx += (mx - lx) * .12; ly += (my - ly) * .12;
      light.style.transform = 'translate3d(' + lx.toFixed(1) + 'px,' + ly.toFixed(1) + 'px,0)';
    }

    sections.forEach(function (s) {
      var t = s.getBoundingClientRect().top;
      s.style.setProperty('--ep', clamp((vh - t) / (vh * .6), 0, 1).toFixed(4));
    });

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
