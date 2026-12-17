/* Scroll animations for the home page (all effects) and the Work page (3D cards only). Loaded after site.js.
   Each effect is turned on by a class on <body> (set in index.html):
   fx-a  cinematic hero intro + hero scroll-out
   fx-b  heading words light up with the scroll + stats count up
   fx-c3 project cards tilt into place in 3D, and tilt under the mouse
   fx-d  a soft peach light follows the cursor ("Painting with light")
   fx-e  sections slide over one another like cards
   People who ask their system for reduced motion get none of them. */
(function () {
  var body = document.body;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    body.classList.remove('fx-a', 'fx-b', 'fx-c3', 'fx-d', 'fx-e');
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
    requestAnimationFrame(function () { requestAnimationFrame(function () { body.classList.add('fx-go'); }); });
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
  function countUp() {
    counted = true;
    stats.forEach(function (b, i) {
      var target = parseInt(b.textContent, 10);
      if (isNaN(target)) { // the ∞ sign spins in instead
        b.animate([{ opacity: 0, transform: 'rotate(-180deg) scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 1400, delay: 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
        return;
      }
      var t0 = null, dur = 1600 + i * 150;
      function step(t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
        b.textContent = Math.round(target * e);
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* ---------- C. 3D cards ---------- */
  var cards = on('fx-c3') ? Array.prototype.slice.call(document.querySelectorAll('.work-grid .card')) : [];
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
  function tick() {
    var y = window.scrollY;

    if (hero && on('fx-a')) {
      hero.style.setProperty('--hp', clamp(y / hero.offsetHeight, 0, 1).toFixed(4));
      hero.style.setProperty('--mx', (mx / window.innerWidth - .5).toFixed(3));
      hero.style.setProperty('--my', (my / vh - .5).toFixed(3));
    }

    wordTargets.forEach(function (el) {
      var r = el.getBoundingClientRect(), words = el._words || [];
      if (r.bottom < -50 || r.top > vh + 50) return;
      var p = clamp((vh * .92 - r.top) / (vh * .5), 0, 1), n = words.length;
      for (var i = 0; i < n; i++) words[i].style.setProperty('--o', (.16 + clamp(p * n * 1.15 - i, 0, 1) * .84).toFixed(3));
    });
    if (!counted && stats[0] && stats[0].getBoundingClientRect().top < vh * .85) countUp();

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
