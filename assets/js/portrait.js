/* Home portrait: quads fly in from the left and build a mesh over the wall and the shirt, while the dark side on the right breaks
   into pixels; then the pieces drift a little further while the hero leaves. One number says where it stands (0 = the photo, 1 = the finished
   picture, which stays, 2 = the hero has left) and the scroll position moves it directly, both ways, while the hero is held in place. Nobody scrolling: it plays to 1
   by itself, and the next scroll carries on from wherever it is. The page's own scroll is never blocked or moved. */
(function () {
  var hero = document.querySelector('.hero'), card = document.querySelector('.hero__portrait'), img = card && card.querySelector('img');
  if (!img || !window.matchMedia) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 1000, H = 1250;
  var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, smooth = function (t) { t = clamp(t); return t * t * (3 - 2 * t); };
  var out = function (t) { return 1 - Math.pow(1 - clamp(t), 3); };
  // the two edges of the light in the photo
  var LE = [[937, -320], [780, -20], [765, 0], [664, 187], [590, 222], [540, 240], [470, 385], [400, 560], [345, 700], [285, 830], [100, 1250], [52, 1550]];
  var RE = [[1200, -320], [1040, 0], [690, 740], [640, 765], [445, 920], [300, 1250], [180, 1550]];
  function at(P, y) { for (var i = 1; i < P.length; i++) if (y <= P[i][1]) { var a = P[i - 1], b = P[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return P[P.length - 1][0]; }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  var photo, faded, rounded, head, faces = [], verts = [], cells = [];
  // Done in short slices, so the logo intro and the first scroll never wait for it
  function prepare(done) {
    var steps = [], next = function () { var f = steps.shift(); if (!f) return done(); f(); setTimeout(next, 16); };
    /* --- the photo, with the same light grading the page gives it --- */
    photo = cv(W, H); var g = photo.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
    var id = g.getImageData(0, 0, W, H), D = id.data;
    /* --- head cut-out: hair and skin are neutral or warm, the wall is blue --- */
    var m = cv(W, H), mg = m.getContext('2d'), md = mg.createImageData(W, H), x, y, i;
    for (y = 90; y < 760; y++) for (x = 262; x < 735; x++) {
      i = (y * W + x) * 4;
      var inside = Math.pow((x - 496) / 222, 2) + Math.pow((y - 430) / 335, 2) < 1 || (y > 560 && x > 345 && x < 660);
      if (!inside) continue;
      md.data[i + 3] = 255 * clamp((24 - (D[i + 2] - D[i])) / 10) * clamp((745 - y) / 50);
    }
    mg.putImageData(md, 0, 0);
    var A = md.data;
    var grade = function (from, to) { for (var i = from; i < to; i += 4) {
      var r0 = D[i], g0 = D[i + 1], b0 = D[i + 2], l = .213 * r0 + .715 * g0 + .072 * b0;
      D[i] = ((l + (r0 - l) * .95) - 127.5) * 1.06 + 127.5; D[i + 1] = ((l + (g0 - l) * .95) - 127.5) * 1.06 + 127.5; D[i + 2] = ((l + (b0 - l) * .95) - 127.5) * 1.06 + 127.5;
    } };
    for (var n = 0; n < 10; n++) steps.push(grade.bind(null, n * D.length / 10, (n + 1) * D.length / 10));
    steps.push(function () {
    g.putImageData(id, 0, 0);
    head = cv(W, H); var hg = head.getContext('2d'); hg.drawImage(m, 0, 0); hg.globalCompositeOperation = 'source-in'; hg.drawImage(photo, 0, 0);
    });
    var px = function (x, y) { x = Math.max(0, Math.min(W - 1, x | 0)); y = Math.max(0, Math.min(H - 1, y | 0)); var i = (y * W + x) * 4; return [D[i], D[i + 1], D[i + 2], A[i + 3]]; };
    /* --- the photo with rounded corners (start) and with edges that melt into the page (end) --- */
    steps.push(function () {
    var rad = 22 * W / Math.max(160, img.offsetWidth);
    rounded = cv(W, H); g = rounded.getContext('2d'); g.beginPath();
    g.moveTo(rad, 0); g.arcTo(W, 0, W, H, rad); g.arcTo(W, H, 0, H, rad); g.arcTo(0, H, 0, 0, rad); g.arcTo(0, 0, W, 0, rad); g.clip(); g.drawImage(photo, 0, 0);
    faded = cv(W, H); g = faded.getContext('2d'); g.drawImage(photo, 0, 0); g.globalCompositeOperation = 'destination-in';
    [[0, 0, 0, H, 230 / H, 250 / H], [0, 0, W, 0, .12, .16]].forEach(function (q) {
      var gr = g.createLinearGradient(q[0], q[1], q[2], q[3]);
      for (var k = 0; k <= 8; k++) { var t = k / 8, a = t * t * (3 - 2 * t); gr.addColorStop(q[4] * t, 'rgba(0,0,0,' + a + ')'); }
      for (k = 8; k >= 0; k--) { t = k / 8; a = t * t * (3 - 2 * t); gr.addColorStop(1 - q[5] * t, 'rgba(0,0,0,' + a + ')'); }
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    });
    photo = m = null;
    });
    steps.push(function () { mesh(px); }, function () { pixels(px); });
    setTimeout(next, 16);
  }

  /* ---------- quads only: structured patches that share their border vertices ---------- */
  function mesh(px) {
    var V = [], F = [];
    var v = function (x, y, fix) { V.push({ x: x, y: y, fix: fix }); return V.length - 1; };
    var along = function (P, n) {
      var d = [0], o = []; for (var i = 1; i < P.length; i++) d.push(d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      for (var k = 0; k <= n; k++) { var t = d[d.length - 1] * k / n; i = 1; while (i < d.length - 1 && d[i] < t) i++; var f = (t - d[i - 1]) / (d[i] - d[i - 1]); o.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f]); }
      return o;
    };
    var join = function (a, b) { return a.concat(b.slice(1)); };
    var sil = join(join(along([[664, 187], [612, 146], [560, 122], [500, 112], [440, 122], [385, 150], [345, 190], [312, 245]], 10), along([[312, 245], [297, 300], [292, 370], [292, 440]], 4)),
      along([[292, 440], [293, 480], [300, 525], [311, 566], [326, 584], [338, 605], [352, 650], [364, 695], [350, 735], [322, 752]], 8));
    // tuck the first loop just under the head, which is drawn over it
    sil.forEach(function (p, i) { if (i && i < 21) { var dx = 495 - p[0], dy = 440 - p[1], d = Math.hypot(dx, dy); p[0] += dx / d * 14; p[1] += dy / d * 14; } });
    var edge = join(along([[765, 0], [0, 0]], 10), along([[0, 0], [0, 960]], 12)), N = 22, R = 5, i, k, r, t, c;
    var sh = along([[322, 752], [265, 782], [200, 812], [145, 835], [90, 866], [40, 905], [0, 945]], R);
    var quad = function (a, b, i, k) { F.push([a[i][k], a[i][k + 1], b[i + 1][k + 1], b[i + 1][k]]); };
    var wall = [];
    for (i = 0; i <= N; i++) { c = []; for (k = 0; k <= R; k++) { t = Math.pow(k / R, 1.12); var p = i === N ? sh[k] : [sil[i][0] + (edge[i][0] - sil[i][0]) * t, sil[i][1] + (edge[i][1] - sil[i][1]) * t]; c.push(v(p[0], p[1], !i || !k || (i === N && k < R))); } wall.push(c); }
    for (i = 0; i < N; i++) for (k = 0; k < R; k++) quad(wall, wall, i, k);
    var MR = 9, shirt = [wall[N].slice()];
    for (r = 1; r <= MR; r++) {
      var ay = 752 + 498 * r / MR, ax = at(LE, ay), by = 960 + 290 * r / MR; c = [];
      for (k = 0; k <= R; k++) { t = k / R; var s = 1 - r / MR, lx = 322 * (1 - t), ly = 752 + 208 * t; c.push(v(ax * (1 - t) + (sh[k][0] - lx) * s, ay + (by - ay) * t + (sh[k][1] - ly) * s, !k)); }
      shirt.push(c);
    }
    for (r = 0; r < MR; r++) for (k = 0; k < R; k++) quad(shirt, shirt, r, k);
    // the loops carry on past the frame: left, above, below, and the two corners between them
    var CO = 5, CT = 4, j, jit = function (a) { return (rnd() - .5) * a; }, lft = [], left = [], top = [], bot = [];
    for (i = 10; i <= N; i++) lft.push(wall[i][R]); for (r = 1; r <= MR; r++) lft.push(shirt[r][R]);
    lft.forEach(function (id) { c = [id]; for (k = 1; k <= CO; k++) c.push(v(-74 * k + jit(18), V[id].y + jit(14), false)); left.push(c); });
    for (i = 0; i < left.length - 1; i++) for (k = 0; k < CO; k++) quad(left, left, i, k);
    for (j = 0; j <= CT; j++) { c = []; for (i = 0; i <= 10; i++) c.push(j ? v(i ? V[wall[i][R]].x + (1 - i / 10) * (at(LE, -62 * j) - 765) + jit(12) : at(LE, -62 * j), -62 * j + (i ? jit(12) : 0), !i) : wall[i][R]); top.push(c); }
    for (j = 0; j < CT; j++) for (i = 0; i < 10; i++) quad(top, top, j, i);
    for (j = 0; j <= CT; j++) { c = []; for (k = 0; k <= R; k++) c.push(j ? v(k ? V[shirt[MR][k]].x + (1 - k / R) * (at(LE, 1250 + 58 * j) - 100) : at(LE, 1250 + 58 * j), 1250 + 58 * j, !k) : shirt[MR][k]); bot.push(c); }
    for (j = 0; j < CT; j++) for (k = 0; k < R; k++) quad(bot, bot, j, k);
    var corner = function (rowOut, colOut, last) {           // rowOut: the row running left, colOut(j): the column running up or down
      var G = []; for (j = 0; j <= CT; j++) { c = []; for (k = 0; k <= CO; k++) c.push(!j ? rowOut[k] : !k ? colOut(j) : v(V[rowOut[k]].x + jit(12), V[colOut(j)].y + jit(12), false)); G.push(c); }
      for (j = 0; j < CT; j++) for (k = 0; k < CO; k++) quad(G, G, j, k);
    };
    corner(left[0], function (j) { return top[j][10]; }); corner(left[left.length - 1], function (j) { return bot[j][R]; });
    // relax the free vertices so the flow stays even
    var nb = V.map(function () { return {}; });
    F.forEach(function (q) { q.forEach(function (a, i) { var b = q[(i + 1) % 4]; nb[a][b] = nb[b][a] = 1; }); });
    for (var it = 0; it < 12; it++) V.map(function (p, i) { if (p.fix || Object.keys(nb[i]).length < 4) return p; var X = 0, Y = 0, n = 0; for (var j in nb[i]) { X += V[j].x; Y += V[j].y; n++; } return { x: p.x * .5 + X / n * .5, y: p.y * .5 + Y / n * .5 }; }).forEach(function (p, i) { V[i].x = p.x; V[i].y = p.y; });
    verts = V;
    faces = F.map(function (q) {
      var p = q.map(function (i) { return V[i]; }), cx = 0, cy = 0; p.forEach(function (a) { cx += a.x / 4; cy += a.y / 4; });
      var col = [0, 0, 0], n = 0;
      p.forEach(function (a) { [.1, .35, .6].forEach(function (t) { var s = px(cx + (a.x - cx) * t, cy + (a.y - cy) * t); if (s[3] > 60) return; for (var k = 0; k < 3; k++) col[k] += s[k]; n++; }); });
      if (!n) { col = px(Math.min(cx, 250), cy); n = 1; }
      var r = rnd(), k = 1 + (r - .5) * .5;
      col = [0, 1, 2].map(function (i) { return Math.min(255, (col[i] / n + [3.5, 11, 13][i]) * k * 1.18) | 0; });
      var d = Math.hypot(Math.max(0, -cx) / 340, Math.max(0, -cy) / 235, Math.max(0, cy - H) / 215);
      return { q: q, x: cx, y: cy, css: 'rgb(' + col.join(',') + ')', a: Math.pow(clamp(1.15 - d), .6) > 1 ? 1 : Math.pow(clamp(1.15 - d), .6), r: r, r2: rnd(),
        order: clamp(.5 * clamp((Math.hypot(cx - 440, cy - 480) - 150) / 780) + .42 * clamp((cy + 150) / 1500) + .12 * r),   // from the head outwards and downwards, so the last ones land where the card is still on screen
        edge: smooth((cx + 385) / 365) * smooth((cy + 262) / 332) * smooth((1492 - cy) / 362) };
    }).filter(function (f) { return f.a > .02; });
    var lo = 1, hi = 0; faces.forEach(function (f) { lo = Math.min(lo, f.order); hi = Math.max(hi, f.order); });
    faces.forEach(function (f) { f.order = (f.order - lo) / (hi - lo); });      // the first quad leaves with the first pixel, the last one lands with the last
  }

  /* ---------- the dark side in pixels: fine along the light, larger further away ---------- */
  function pixels(px) {
    for (var Y = 0; Y < H; Y += 40) for (var X = 0; X < W; X += 40) {
      var d = X + 20 - at(RE, Y + 20), z = d < 70 ? 10 : d < 190 ? 20 : 40;
      for (var y = Y; y < Y + 40 && y < H; y += z) for (var x = X; x < X + 40; x += z) {
        var e = x + z / 2 - at(RE, y + z / 2), r = rnd(), r2 = rnd(), r3 = rnd(), stray = e < 0;
        if (stray && !(e > -46 && r < .2 * (1 + e / 46) && (x > 640 || y > 770))) continue;
        var c = [0, 0, 0], body = 0;
        for (var i = 0; i < 4; i++) { var s = px(x + z * (i % 2 ? .7 : .3), y + z * (i > 1 ? .7 : .3)); for (var k = 0; k < 3; k++) c[k] += s[k] / 4; }
        body = c[2] < 24; k = 1 + (r2 - .5) * .75;
        c = c.map(function (v, i) { return Math.min(255, (v + (body ? [7, 13, 16] : [3, 13, 17])[i]) * k * 1.16); });
        if (r2 > (z > 20 ? 2 : z > 10 ? .98 : .965)) c = [250, 145, 52].map(function (v, i) { return v * .7 + c[i] * .3; });
        else if (body && r2 > .8) c = [14 + 30 * r3, 88 + 70 * r3, 108 + 80 * r3];
        else if (body && r2 > .5) c = [c[0] + 4, c[1] + 26, c[2] + 34];
        else if (r2 > .92) c = [c[0] * 1.2, c[1] * 1.55 + 12, c[2] * 1.55 + 14];
        var rim = Math.min(W - x - z, y, H - y - z);          // how close to the outside of the picture
        cells.push({ x: x, y: y, z: z, css: 'rgb(' + c.map(function (v) { return v | 0; }).join(',') + ')', stray: stray, r: r, r2: r2, r3: r3,
          go: stray ? 0 : clamp(Math.max((e - 60) / 420 + (r3 - .45) * .8, 1.15 - rim / 150 + (r3 - .5) * .5)), far: clamp(e / 620), e: e, rim: clamp(1 - rim / 130) });
      }
    }
  }

  /* ---------- drawing ---------- */
  var canvas = cv(1, 1), ctx = canvas.getContext('2d'), S = 1, ox = 0, oy = 0, dpr = 1, start = 0, pin = 1, moves = 1, phone = false, outline = '', layers, ready = false, armed = 0, touch = window.matchMedia('(hover: none)').matches, drawn = -1;
  canvas.className = 'hero__fx'; canvas.setAttribute('aria-hidden', 'true');
  var end = 1, full1 = 1, last = 2;   // end: the scroll position at which the hero has left; full1: where the picture is complete, coming from the photo; last: the progress at which the card has left the screen (1 = the page starts to move)
  function offs(el, root) { var x = 0, y = 0; while (el && el !== root) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return [x, y]; }
  function size() {
    var vh = window.innerHeight, wrap = hero.parentNode, o = offs(img, hero), c = offs(card, hero);
    var hh = hero.offsetHeight, bottom = o[1] + img.offsetHeight;
    phone = window.innerWidth <= 900;
    // phones: the page holds from the very first scroll; it only slides first on screens too short to show the whole picture
    start = Math.min(Math.max(0, hh - vh), Math.max(0, phone ? bottom + 14 - vh : bottom - img.offsetHeight / 2 - vh * .52));
    var full = still ? 0 : vh * (phone ? .9 : 1.05);            // the stretch the drawing is timed on
    pin = still ? 0 : Math.round(vh * (phone ? .7 : .8));      // how long the page is held while the pieces follow the scroll
    hero.style.top = -start + 'px'; wrap.style.height = hh + pin + 'px';
    dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = hero.offsetWidth; canvas.width = w * dpr; canvas.height = hh * dpr;
    canvas.style.cssText = 'left:' + -c[0] + 'px;top:' + -c[1] + 'px;width:' + w + 'px;height:' + hh + 'px';
    moves = start + pin; end = Math.max(1, pin + bottom); full1 = Math.max(1, start + pin * .9); last = pin ? 1 + Math.max(.2, (bottom - start) / (start + full)) : 1;
    wrap.setAttribute('data-moves', moves);   // read by the timeline
    // the three layers at their size on screen: nothing to resample while scrolling
    S = img.offsetWidth / W; var lw = Math.round(W * S * dpr), lh = Math.round(H * S * dpr);
    layers = [faded, rounded, head].map(function (src) { var c = cv(lw, lh), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, lw, lh); return c; });
    ox = o[0]; oy = o[1]; drawn = -1;
  }

  function quadState(f, p) {                                  // how far one quad is: w = its wire, f = its colour, plus its offset
    var t, d;
    t = clamp((p - f.order * .68) / .29); d = 1 - out(t); return { w: clamp(t * 3), f: clamp(t * 2.2), s: 1 - d * .45, x: -d * (420 + f.r * 820), y: d * (f.r2 - .5) * 760, a: d * (f.r2 - .5) * 3.4, d: d };
  }
  function flight(c, t, tail) {                                     // where a pixel is once it has left (t: 0 → 1)
    var q = t * (c.go + (1 - c.go) * tail * .75), u = q * q, x = c.x, y = c.y, z = 1, a = 1;
    var dx = c.x - 470, dy = c.y - 640, d = Math.hypot(dx, dy) || 1, g = (c.r - .5) * .9, cs = Math.cos(g), sn = Math.sin(g), l = out(q * 1.2) * q * (420 + c.r2 * 1500); x += (dx * cs - dy * sn) / d * l; y += (dx * sn + dy * cs) / d * l; z = 1 + q * (c.r2 * 1.1 - .55); a = 1 - u * .45;
    return [x, y, z, a];
  }

  /* The opening: each piece sets off well away from its place in the finished picture, nearer to the viewer or further behind,
     and travels to it through real perspective. The light in the photo is the border: quads (side -1) stay left of it and pixels
     (side 1) right of it. Their start is on their own side, and the vanishing point sits on the border, so no path crosses it.
     k = the opening's clock (0 → 1), late = when this piece sets off (0 → 1). */
  function arrive(side, r1, r2, r3, late, k, x, y) {
    var r = clamp((k - late * .42) / .56); if (r === 1) return null; if (!r) return false;
    var d = Math.pow(1 - smooth(r), 1.5), far = r3 < .35 ? -(.1 + r3 * 1.1) : (r3 - .35) * 1.9;       // below 0: nearer than the picture, so it looks bigger
    var border = function (y) { return (side < 0 ? 769 : 1060) - .545 * y; };
    var sy = y + (side < 0 ? (r2 - .5) * 1500 : (r2 - .4) * 1300), sx = x + side * (420 + r1 * 1150);
    sx = side < 0 ? Math.min(sx, border(sy) - 90) : Math.max(sx, border(sy) + 90);
    var cy = 480, cx = border(cy), m = 1 / (1 + far * d), px = x + d * (sx - x), py = y + d * (sy - y);
    return { x: cx + (px - cx) * m, y: cy + (py - cy) * m, z: m, d: d, a: smooth(r * 3.2) };
  }

  function quadPath(g, pt) { g.moveTo(pt[0], pt[1]); g.lineTo(pt[2], pt[3]); g.lineTo(pt[4], pt[5]); g.lineTo(pt[6], pt[7]); g.closePath(); }
  function draw(p, pf, k0) {                                  // p: the photo breaking up, pf: where the pieces are heading, k0: the opening's clock
    var g = ctx, on = p > .001, i;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    img.style.opacity = on ? 0 : ''; var o = (1 - smooth(p / .3)).toFixed(2); if (o !== outline) card.style.setProperty('--out', outline = o);
    if (!on) return;
    g.setTransform(S * dpr, 0, 0, S * dpr, ox * dpr, oy * dpr);
    var lead = phone ? .02 : -.04, soft = smooth((phone ? p : p - .02) / .34), pq = clamp((pf + lead) / (last + lead)), pp = clamp((p + lead) / (last + lead)),   // one clock for both sides: they start, move and finish together
      tail = clamp((pf - .8) / (last - .8));
    g.drawImage(layers[0], 0, 0, W, H); g.globalAlpha = 1 - soft; if (soft < 1) g.drawImage(layers[1], 0, 0, W, H); g.globalAlpha = 1;
    // pixels first leave their hole… all the holes in one go: Safari on iPhone took 150 ms a frame to clear them one by one
    var list = [], c, t, pix;
    g.beginPath();
    for (i = 0; i < cells.length; i++) {
      c = cells[i]; var late = (1 - c.far) * .26 + c.r * .08; t = clamp((pp - late) / (1 - late));
      var tf = clamp((pq - late) / (1 - late)), fly = null;       // a third of the loose pixels come in from the right, the others leave the photo
      if (k0 < 1 && tf && !c.stray && c.r3 < .35) { fly = arrive(1, c.r, c.r2, (c.r3 / .35 + c.r * 3) % 1, c.r2 * .8 + c.r * .2, k0, 0, 0); if (fly) list.push([c, tf, 1, true]); }
      if (!t) continue;   // each leaves at its own time, none stops before the end
      pix = clamp(t / .1); if (fly === null) list.push([c, t, pix]);
      if (!c.stray && pix === 1) g.rect(c.x - .3, c.y - .3, c.z + .6, c.z + .6);
    }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over';
    // …then the mesh…
    var P = verts;
    var line = 1.1 / Math.min(1, S * 2.4), f, s, k, v, pts = {};
    faces.forEach(function (f) {
      var s = f.s = quadState(f, pq); s.in = null; if (k0 >= 1 || !s.w) return;
      var c = arrive(-1, f.r, f.r2, (f.r * 7 + f.r2 * 3) % 1, f.order * .75 + f.r2 * .25, k0, f.x + s.x, f.y + s.y); if (c === null) return; if (!c) { s.w = 0; return; }
      s.x = c.x - f.x; s.y = c.y - f.y; s.s *= c.z; s.a += c.d * (f.r2 - .5) * 6; s.in = c.a; s.d = Math.max(s.d, c.d);
    });
    // the colour of each quad, then all the wires of the same strength in one go: a few strokes a frame instead of hundreds
    var paint = function (moving) {
      var wires = {}, key;
      for (i = 0; i < faces.length; i++) {
        f = faces[i]; s = f.s; if (!s.w || (s.x !== 0) !== moving) continue;
        var fa = (s.in == null ? 1 : s.in) * f.a * (moving ? 1 + (f.edge - 1) * (1 - s.d) : 1), cs = Math.cos(s.a) * s.s, sn = Math.sin(s.a) * s.s, pt = [];
        for (k = 0; k < 4; k++) { v = P[f.q[k]]; var X = v.x - f.x, Y = v.y - f.y; pt.push(f.x + s.x + X * cs - Y * sn, f.y + s.y + X * sn + Y * cs); }
        if (s.f) { g.globalAlpha = s.f * fa; g.fillStyle = f.css; g.beginPath(); quadPath(g, pt); g.fill(); }
        if (!phone && s.w < 1) {                              // computer: each wire draws itself
          var L = 2 * (Math.hypot(pt[2] - pt[0], pt[3] - pt[1]) + Math.hypot(pt[4] - pt[2], pt[5] - pt[3]));
          g.globalAlpha = fa * (.4 + .5 * (1 - s.f)); g.strokeStyle = '#fa9134'; g.lineWidth = line; g.setLineDash([L * s.w, L]); g.beginPath(); quadPath(g, pt); g.stroke(); g.setLineDash([]); continue;
        }
        key = Math.round(fa * (.4 + .5 * (1 - s.f)) * s.w * 16); if (key) (wires[key] = wires[key] || []).push(pt);
        if (!moving && s.f > .5 && f.a > .3) for (k = 0; k < 4; k++) pts[f.q[k]] = Math.max(pts[f.q[k]] || 0, (s.f - .5) * 2 * f.a);
      }
      g.strokeStyle = '#fa9134'; g.lineWidth = line;
      for (key in wires) { g.globalAlpha = key / 16; g.beginPath(); wires[key].forEach(function (pt) { quadPath(g, pt); }); g.stroke(); }
      if (moving) return;
      var dot = 2 * line, small = phone; g.fillStyle = '#fa9134';
      for (k in pts) {
        v = P[k]; g.globalAlpha = pts[k] * .8;
        if (small) g.fillRect(v.x - dot * .9, v.y - dot * .9, dot * 1.8, dot * 1.8); else { g.beginPath(); g.arc(v.x, v.y, dot, 0, 6.3); g.fill(); }
      }
    };
    paint(false);                                             // quads already in place
    // the mesh melts into the page on every side: no cut edge anywhere
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1;
    [[-385, 0, -20, 0, -2600, -1500, 2580, 4500], [0, -262, 0, 70, -2600, -1500, 3560, 1570], [0, 1492, 0, 1130, -2600, 1130, 3560, 1500]].forEach(function (q) {
      var gr = g.createLinearGradient(q[0], q[1], q[2], q[3]); for (var k = 0; k <= 8; k++) gr.addColorStop(k / 8, 'rgba(0,0,0,' + (1 - smooth(k / 8)) + ')');
      g.fillStyle = gr; g.fillRect(q[4], q[5], q[6], q[7]);
    });
    g.globalCompositeOperation = 'source-over';
    paint(true);                           // quads still flying in, over the melted edge
    // …then the pixels, in place or on their way
    for (i = 0; i < list.length; i++) {
      c = list[i][0]; t = list[i][1]; pix = list[i][2]; var w = flight(c, c.stray ? 0 : clamp((t - .1) / .9), tail);
      if (list[i][3]) { var b = arrive(1, c.r, c.r2, (c.r3 / .35 + c.r * 3) % 1, c.r2 * .8 + c.r * .2, k0, w[0], w[1]); w = [b.x, b.y, w[2] * b.z, w[3] * b.a]; }
      var z = c.z * w[2], a = pix * w[3];
      if (c.rim) a *= 1 - c.rim * soft * .85 * (1 - (w[2] < .98 ? .5 : 0)); if (c.stray) a = clamp((t - .4) * 2);
      g.globalAlpha = a; g.fillStyle = c.css; var gap = w[2] === 1 ? -.3 : 0; g.fillRect(w[0] + (c.z - z) / 2 + gap, w[1] + (c.z - z) / 2 + gap, z - gap * 2, z - gap * 2);
    }
    // the head stays a photograph, in front of everything
    g.globalAlpha = 1; g.drawImage(layers[2], 0, 0, W, H);
  }

  // Phones: sticky shakes by a pixel or two in iPhone Safari while the canvas redraws. A fixed box does not, so the hero is fixed
  // while it is held, and goes back to sticky (same place on screen) just before the page takes it away.
  var held = false, seen = [];
  function hold() {
    var y = window.scrollY, now = performance.now(); seen.push([now, y]); while (seen.length > 2 && now - seen[0][0] > 120) seen.shift();
    var v = (y - seen[0][1]) / Math.max(50, now - seen[0][0]);                    // px per ms, over the last tenth of a second
    var early = v < 0 ? 2 : 16 + v * 60;                                           // let go a few frames ahead, so the page never waits
    var h = phone && !still && (!start || y > start) && y < moves - early - (held || v < 0 ? 0 : 40);
    if (h !== held) { held = h; hero.classList.toggle('is-held', h); }
  }
  var PLAY = 8000, FULL = .93;                                  // PLAY: the opening when nobody scrolls; FULL: how far the photo has broken up in the finished picture
  var v = 0, shown = 0, y0 = 0, v0 = 0, yPrev = 0, dir = 1, movedAt = 0, before = 0, finger = false;
  // Where it stands, from the scroll alone. Down: complete (1) at full1, then 2 at `end`. Up: complete again at full1, then back to
  // 0, the untouched photo, at the top.
  // The start of each stretch is wherever the last one stopped, so it never jumps and no scroll is wasted.
  function follow(now) {
    var y = Math.max(0, Math.min(end, window.scrollY)), d = y - yPrev;
    if (!d) return false;
    if ((d < 0 ? -1 : 1) !== dir || now - movedAt > 250) { dir = d < 0 ? -1 : 1; y0 = yPrev; v0 = v; }
    if (dir > 0) v = y >= end ? 2 : v0 < 1 && y0 < full1 ? (y < full1 ? v0 + (1 - v0) * (y - y0) / (full1 - y0) : 1 + (y - full1) / (end - full1)) : v0 + (2 - v0) * (y - y0) / (end - y0);
    else v = y <= 0 ? 0 : v0 > 1 && y0 > full1 ? (y > full1 ? 1 + (v0 - 1) * (y - full1) / (y0 - full1) : y / full1) : v0 * y / y0;
    yPrev = y; movedAt = now; return true;
  }
  // At the very top the page cannot go further up: the same gesture keeps winding back to the photo, at the speed of the hand
  function wind(px, length) {
    if (still || !armed || px >= 0 || window.scrollY > 0 || !v || document.body.classList.contains('menu-open')) return false;
    v = Math.max(0, v + px / length); dir = -1; y0 = yPrev = 0; v0 = v; movedAt = performance.now(); return true;
  }
  if (!still && !touch) document.documentElement.style.overscrollBehaviorY = 'none';   // no elastic bounce of the page under that gesture
  hero.addEventListener('wheel', function (ev) {
    if (!ev.ctrlKey && Math.abs(ev.deltaX) <= Math.abs(ev.deltaY)) wind(ev.deltaY * (ev.deltaMode === 1 ? 30 : ev.deltaMode === 2 ? 600 : 1), 900);
  }, { passive: true });                                        // passive: the trackpad never waits for this script
  var lastY = 0;
  hero.addEventListener('touchstart', function (ev) { finger = ev.touches.length === 1; lastY = ev.touches[0].clientY; }, { passive: true });
  hero.addEventListener('touchmove', function (ev) {
    if (!finger || !ev.cancelable) return;
    var y = ev.touches[0].clientY, d = lastY - y; lastY = y;
    if (d && wind(d, window.innerHeight * .45)) ev.preventDefault();
  }, { passive: false });
  ['touchend', 'touchcancel'].forEach(function (n) { hero.addEventListener(n, function () { finger = false; }, { passive: true }); });
  function frame() {
    var now = performance.now(), dt = Math.min(50, now - before); before = now;
    if (ready) hold();
    if (ready && !still && !follow(now) && armed && v < 1 && !finger && now - movedAt > (dir > 0 ? 900 : 4000)) {   // left alone: the opening plays on
      v = Math.min(1, v + dt / PLAY); y0 = yPrev; v0 = v;
    }
    // a trackpad already moves frame by frame: only enough easing to round off the steps of a mouse wheel
    shown += (v - shown) * (1 - Math.exp(-dt / 28)); if (Math.abs(v - shown) < .0005) shown = v;
    if (ready && shown !== drawn) {
      var k = Math.min(1, shown), u = Math.max(0, shown - 1), open = FULL * (1 - Math.cos(Math.PI * Math.pow(k, .85))) / 2;
      if (still) draw(.9, .9, 1); else draw(open + (last - FULL) * u, FULL + (last - FULL) * u, k);
      drawn = shown;
    }
    if (!still || !ready) requestAnimationFrame(frame);
  }
  function go() {
    prepare(function () { card.appendChild(canvas); size(); ready = true; after(); });
  }
  function after() {
    var wait = function () { if (document.body.classList.contains('fx-a') && !document.body.classList.contains('fx-go')) return setTimeout(wait, 120); setTimeout(function () { armed = performance.now(); }, phone ? 900 : 1300); }; wait();
    var lastW = window.innerWidth, t; window.addEventListener('resize', function () { if (window.innerWidth === lastW && window.innerWidth < 900) return; lastW = window.innerWidth; clearTimeout(t); t = setTimeout(size, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(size); window.addEventListener('load', size);
    document.querySelectorAll('.lang button').forEach(function (b) { b.addEventListener('click', function () { setTimeout(size, 60); }); });   // French lines can be taller
    requestAnimationFrame(frame);
  }
  if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
})();
