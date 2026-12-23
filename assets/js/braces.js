/* Γράμματα που φοράνε σιδεράκια.
   Κάθε γράμμα είναι ένα δόντι: έχει θέση (x, y σε em), κλίση (r) και μέγεθος αγκυλίου (b).
   Όλα ζωγραφίζονται από ένα state, σε ένα draw(). */
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  // Κέντρο του πεζού γράμματος στη Tsolakis Display, σε em από την κορυφή του κουτιού (line-height: 1).
  var MID = 0.666;
  var NO_BRACKET = /[.,;:!·'’\-\s]/;

  // Το σπάσιμο σε γράμματα χάνει το kerning. Εδώ διορθώνονται όσα ανοίγουν.
  var KERN = { 'ί': -0.075, 'Τ': -0.05, 'τ': -0.02 };

  function svg(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function split(el, text) {
    el.textContent = '';
    var teeth = [];
    text.split(' ').forEach(function (word, i) {
      if (i) el.appendChild(document.createTextNode(' '));
      var w = document.createElement('span');
      w.className = 'word';
      Array.from(word).forEach(function (ch) {
        var t = document.createElement('span');
        t.className = 'tooth';
        t.textContent = ch;
        if (KERN[ch]) t.style.marginRight = KERN[ch] + 'em';
        w.appendChild(t);
        teeth.push(t);
      });
      el.appendChild(w);
    });
    return teeth;
  }

  // Ομαλή καμπύλη που περνά από όλα τα σημεία (Catmull-Rom σε Bézier).
  function curve(p) {
    var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += 'C' + (b[0] + (c[0] - a[0]) / 6).toFixed(1) + ' ' + (b[1] + (c[1] - a[1]) / 6).toFixed(1) +
        ' ' + (c[0] - (e[0] - b[0]) / 6).toFixed(1) + ' ' + (c[1] - (e[1] - b[1]) / 6).toFixed(1) +
        ' ' + c[0].toFixed(1) + ' ' + c[1].toFixed(1);
    }
    return d;
  }

  function Braces(el, opts) {
    opts = opts || {};
    this.el = el;
    this.colors = opts.colors || ['var(--tang)', 'var(--lime)', 'var(--yellow)', 'var(--sky)', 'var(--pink)'];
    this.wire = { from: 0, to: 0 };
    this.setText(opts.text || el.textContent.trim());
  }

  Braces.prototype.setText = function (text) {
    this.text = text;
    this.teeth = split(this.el, text);
    this.state = this.teeth.map(function () { return { x: 0, y: 0, r: 0, b: 0 }; });
    this.svg = svg('svg', { 'class': 'braces', 'aria-hidden': 'true', focusable: 'false' });
    this.el.appendChild(this.svg);
    this.measure();
  };

  Braces.prototype.measure = function () {
    var self = this;
    var fs = this.fs = parseFloat(getComputedStyle(this.el).fontSize);
    var lines = [], top = null;
    this.pos = this.teeth.map(function (t, i) {
      var y = t.offsetTop;
      if (top === null || Math.abs(y - top) > fs * 0.5) { lines.push([]); top = y; }
      if (!NO_BRACKET.test(t.textContent)) lines[lines.length - 1].push(i);
      return { x: t.offsetLeft + t.offsetWidth / 2, y: y + MID * fs, w: t.offsetWidth };
    });
    this.lines = lines.filter(function (l) { return l.length; });

    this.svg.textContent = '';
    this.svg.setAttribute('width', this.el.offsetWidth);
    this.svg.setAttribute('height', this.el.offsetHeight);
    var bases = svg('g', { 'class': 'b-bases' }), wires = svg('g', { 'class': 'b-wires' }), rings = svg('g', { 'class': 'b-rings' });
    this.nodes = [];
    var n = 0;
    this.lines.forEach(function (line) {
      line.forEach(function (i) {
        var base = svg('g', {}), ring = svg('g', {});
        base.appendChild(svg('rect', { x: -11.5, y: -9.5, width: 23, height: 19, rx: 4.5 }));
        ring.appendChild(svg('circle', { r: 7.6, 'class': 'ring-edge' }));
        var c = svg('circle', { r: 7.6, 'class': 'ring' });
        c.style.stroke = self.colors[n++ % self.colors.length];
        ring.appendChild(c);
        bases.appendChild(base);
        rings.appendChild(ring);
        self.nodes[i] = { base: base, ring: ring, c: c };
      });
    });
    this.paths = this.lines.map(function () {
      var a = svg('path', { 'class': 'wire-edge', pathLength: 1 }), b = svg('path', { 'class': 'wire', pathLength: 1 });
      a.style.strokeWidth = (fs * 0.052).toFixed(2);
      b.style.strokeWidth = (fs * 0.026).toFixed(2);
      wires.appendChild(a);
      wires.appendChild(b);
      return [a, b];
    });
    this.svg.appendChild(bases);
    this.svg.appendChild(wires);
    this.svg.appendChild(rings);
    this.draw();
  };

  Braces.prototype.draw = function () {
    var fs = this.fs, s = this.state, pos = this.pos, self = this;
    this.teeth.forEach(function (t, i) {
      var q = s[i];
      t.style.transform = q.x || q.y || q.r ? 'translate(' + (q.x * fs).toFixed(2) + 'px,' + (q.y * fs).toFixed(2) + 'px) rotate(' + q.r.toFixed(2) + 'deg)' : '';
      var n = self.nodes[i];
      if (!n) return;
      var k = Math.max(q.b, 0) * fs / 100;
      var tr = 'translate(' + (pos[i].x + q.x * fs).toFixed(2) + ' ' + (pos[i].y + q.y * fs).toFixed(2) + ') rotate(' + q.r.toFixed(2) + ') scale(' + k.toFixed(4) + ')';
      n.base.setAttribute('transform', tr);
      n.ring.setAttribute('transform', tr);
    });
    var from = this.wire.from, len = Math.max(this.wire.to - from, 0);
    this.lines.forEach(function (line, li) {
      var pts = line.map(function (i) { return [pos[i].x + s[i].x * fs, pos[i].y + s[i].y * fs]; });
      var a = pts[0], z = pts[pts.length - 1];
      var fw = pos[line[0]].w, lw = pos[line[line.length - 1]].w;
      pts.unshift([a[0] - fw / 2 - fs * 0.1, a[1]]);
      pts.push([z[0] + lw / 2 + fs * 0.1, z[1]]);
      var d = curve(pts);
      self.paths[li].forEach(function (p) {
        p.setAttribute('d', d);
        p.style.visibility = len > 0.001 ? 'visible' : 'hidden';
        p.setAttribute('stroke-dasharray', '0 ' + from.toFixed(4) + ' ' + len.toFixed(4) + ' 2');
      });
    });
  };

  // Στραβώνει τα γράμματα όπως ένας συνωστισμένος φραγμός. Σταθερά νούμερα, ίδια σε κάθε φόρτωση.
  Braces.prototype.crowd = function (amount) {
    var R = [-9, 13, -15, 8, -12, 17, -7, 11, -18, 9, -10, 14, -13, 7, 16, -11, 12, -8, 15, -14, 10, -6, 0];
    var Y = [0.04, -0.09, 0.08, -0.05, 0.1, -0.03, 0.07, -0.1, 0.02, 0.09, -0.07, 0.05, -0.08, 0.06, -0.02, 0.1, -0.06, 0.03, -0.09, 0.07, -0.04, 0.05, 0];
    var X = [0.02, -0.05, 0.05, -0.03, 0.04, -0.05, 0.03, 0.05, -0.04, 0.02, -0.04, 0.05, -0.02, 0.04, -0.05, 0.03, -0.03, 0.05, -0.04, 0.02, 0.03, -0.02, 0];
    var a = amount == null ? 1 : amount;
    this.state.forEach(function (q, i) {
      q.r = R[i % R.length] * a;
      q.y = Y[i % Y.length] * a;
      q.x = X[i % X.length] * a;
    });
    return this;
  };

  Braces.prototype.each = function (fn) {
    this.state.forEach(fn);
    return this;
  };

  Braces.prototype.setColors = function (colors) {
    this.colors = colors;
    var n = 0;
    this.nodes.forEach(function (node) { if (node) node.c.style.stroke = colors[n++ % colors.length]; });
  };

  window.Braces = Braces;
})();
