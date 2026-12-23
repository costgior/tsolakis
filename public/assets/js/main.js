(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!window.gsap;
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Κεφαλίδα και μενού ---------- */
  var top = $('[data-top]'), burger = $('.burger'), nav = $('#nav'), dock = $('[data-dock]');
  var lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    top.classList.toggle('is-stuck', y > 40);
    if (Math.abs(y - lastY) > 6) {
      top.classList.toggle('is-away', y > lastY && y > 320 && !top.contains(document.activeElement));
      lastY = y;
    }
    var book = $('#rantevou');
    var inBook = book && book.getBoundingClientRect().top < innerHeight * 0.6 && book.getBoundingClientRect().bottom > 80;
    dock.classList.toggle('is-on', y > 480 && !inBook);
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function menu(open) {
    burger.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    top.classList.toggle('is-menu', open);
    document.body.classList.toggle('no-scroll', open);
  }
  burger.addEventListener('click', function () { menu(burger.getAttribute('aria-expanded') !== 'true'); });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { menu(false); burger.focus(); }
  });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  matchMedia('(min-width: 1181px)').addEventListener('change', function (e) { if (e.matches) menu(false); });

  /* ---------- Φόρμα ραντεβού ---------- */
  $$('[data-form]').forEach(function (form) {
    var msg = $('[data-form-msg]', form), btn = $('button[type=submit]', form);
    var rules = {
      name: function (v) { return v.trim().length > 1; },
      tel: function (v) { return v.replace(/^\s*(\+|00)30/, '').replace(/\D/g, '').length === 10; }
    };
    function check(name) {
      var input = form.elements[name], err = $('#' + input.id + '-e');
      var ok = rules[name](input.value);
      err.hidden = ok;
      if (ok) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
      else { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', err.id); }
      return ok;
    }
    Object.keys(rules).forEach(function (n) {
      form.elements[n].addEventListener('input', function () { if (this.getAttribute('aria-invalid')) check(n); });
      form.elements[n].addEventListener('blur', function () { if (this.value) check(n); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = Object.keys(rules).filter(function (n) { return !check(n); });
      if (bad.length) { form.elements[bad[0]].focus(); return; }
      var place = form.elements.place.value;
      if (/\.github\.io$/.test(location.hostname)) { // χωρίς PHP: ανοίγει έτοιμο email
        var lines = [];
        new FormData(form).forEach(function (v, k) {
          var f = form.elements[k], l = f && f.id && $('label[for="' + f.id + '"]');
          if (k === 'place') lines.push('Ιατρείο: ' + v);
          else if (k === 'who') lines.push('Για: ' + v);
          else if (l && v) lines.push(l.textContent.trim() + ': ' + v);
        });
        location.href = 'mailto:tsolakiskos@gmail.com?subject=' + encodeURIComponent('Ραντεβού: ' + form.elements.name.value + ', ' + place) + '&body=' + encodeURIComponent(lines.join('\r\n'));
        msg.textContent = 'Ανοίξαμε ένα έτοιμο email. Πατήστε αποστολή για να φτάσει στο ιατρείο.';
        return;
      }
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Στέλνεται…';
      msg.textContent = '';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (r) {
          if (!r.ok) throw new Error('send');
          form.reset();
          msg.textContent = 'Το λάβαμε. Θα σας καλέσουμε από το ιατρείο ' + (place === 'Φάρσαλα' ? 'στα Φάρσαλα.' : 'στη Λάρισα.');
        })
        .catch(function () {
          msg.textContent = 'Το αίτημα δεν στάλθηκε. Καλέστε μας στο ' + (place === 'Φάρσαλα' ? '24910 28003.' : '2410 533 198.');
        })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  });

  if (!hasGsap || !window.Braces) { $$('.hero__say').forEach(function (e) { e.classList.add('is-on'); }); return; }

  /* ---------- Όλα όσα μετρούν γράμματα περιμένουν τη γραμματοσειρά ---------- */
  var remeasure = [], started = false;
  var font = document.fonts.load('40px "Tsolakis Display"', 'Όλα');
  function again() {
    remeasure.forEach(function (f) { f(); });
    ScrollTrigger.refresh();
  }
  Promise.race([font, new Promise(function (r) { setTimeout(r, 1200); })]).catch(function () {}).then(function () {
    hero(); stage(); minis(); visit(); foot(); lost();
    started = true;
  });
  font.then(function () { if (started) again(); }, function () {}); // αργή σύνδεση: ξαναμετράμε μόλις έρθει

  var t, w = innerWidth;
  addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () {
      if (innerWidth === w) return; // η μπάρα του κινητού αλλάζει μόνο το ύψος
      w = innerWidth;
      again();
    }, 120);
  });

  function speak(el, text) { // τα σπασμένα γράμματα δεν διαβάζονται από αναγνώστες οθόνης
    var sr = document.createElement('span');
    sr.className = 'sr';
    sr.textContent = text;
    el.setAttribute('aria-hidden', 'true');
    el.parentNode.insertBefore(sr, el);
  }

  // Στραβά → μπαίνουν σιδεράκια → περνά το σύρμα → ισιώνουν → βγαίνουν όλα.
  function treatment(b, opts) {
    var draw = function () { b.draw(); };
    var tl = gsap.timeline({ paused: true, onUpdate: draw });
    tl.to(b.state, { b: 1, duration: 0.4, ease: 'back.out(2.2)', stagger: 0.03 }, 0.35)
      .to(b.wire, { to: 1, duration: 1.05, ease: 'power2.inOut' }, 0.6)
      .to(b.state, { x: 0, y: 0, r: 0, duration: 1.5, ease: 'power3.inOut', stagger: { each: 0.022, from: 'center' } }, 1.45);
    if (!opts || !opts.keep) {
      tl.to(b.wire, { from: 1, duration: 0.7, ease: 'power2.in' }, '>0.1')
        .to(b.state, { b: 0, duration: 0.28, ease: 'back.in(1.8)', stagger: 0.018 }, '<0.12')
        .to({}, { duration: 0.15 });
    }
    return tl;
  }

  /* ---------- Τίτλος αρχικής ---------- */
  function hero() {
    var el = $('[data-hero-word]');
    if (!el) return;
    speak(el, el.textContent);
    var b = new Braces(el);
    b.crowd();
    b.draw();
    var tl = treatment(b);
    el.classList.add('is-on');

    var pull = $('[data-pull]'), range = $('input', pull);
    pull.hidden = false;
    tl.eventCallback('onUpdate', function () {
      b.draw();
      if (!touched) range.value = tl.progress() * 100;
    });
    if (calm) tl.progress(1);
    else {
      range.value = 0;
      gsap.from('.hero__doc', { yPercent: 9, duration: 1.1, ease: 'expo.out' });
      gsap.delayedCall(0.35, function () { if (!touched) tl.play(); });
    }
    var touched = false, goal = { p: 1 };
    range.addEventListener('input', function () {
      touched = true;
      tl.pause();
      goal.p = tl.progress();
      gsap.to(goal, { p: range.value / 100, duration: calm ? 0 : 0.35, ease: 'power2.out', overwrite: true, onUpdate: function () { tl.progress(goal.p).pause(); b.draw(); } });
    });
    remeasure.push(function () { b.measure(); });
  }

  /* ---------- Μια λέξη που φοράει κάθε θεραπεία ---------- */
  var MIX = ['var(--tang)', 'var(--lime)', 'var(--sky)', 'var(--pink)', '#fff'];

  function Mouth(word, text) {
    var turn = document.createElement('div');
    turn.className = 'stage__turn';
    word.parentNode.insertBefore(turn, word);
    this.turn = turn;
    this.word = word;
    this.plate = document.createElement('div');
    this.plate.className = 'plate';
    turn.appendChild(this.plate);
    turn.appendChild(word);
    this.b = new Braces(word, { colors: MIX, text: text });
    this.shells = ['shell--edge', 'shell--a', 'shell--b'].map(function (c) {
      var s = document.createElement('div');
      s.className = 'shell ' + c;
      turn.appendChild(s);
      return s;
    });
    this.fill();
  }
  Mouth.prototype.fill = function () {
    var self = this;
    this.shells.forEach(function (s) {
      s.textContent = '';
      Array.from(self.b.text).forEach(function (ch) {
        var g = document.createElement('span');
        g.className = 'tooth';
        g.textContent = ch;
        s.appendChild(g);
      });
    });
  };
  Mouth.prototype.fit = function (width, max) {
    this.turn.style.fontSize = '100px';
    this.word.style.fontSize = '1em';
    var em = this.word.offsetWidth / 100;
    this.turn.style.fontSize = Math.min(width / em, max).toFixed(1) + 'px';
    this.b.measure();
  };
  // Τελική κατάσταση για κάθε θεραπεία. Με anim: ό,τι φορούσε βγαίνει πρώτα.
  Mouth.prototype.wear = function (mode, anim, onSwap) {
    var b = this.b, self = this, d = anim && !calm ? 1 : 0;
    if (this.tl) this.tl.kill();
    var draw = function () { b.draw(); };
    var tl = this.tl = gsap.timeline({ onUpdate: draw });
    tl.to(b.state, { b: 0, duration: 0.18 * d, ease: 'power2.in' }, 0)
      .to(b.wire, { from: 1, duration: 0.25 * d, ease: 'power2.in' }, 0)
      .to(this.shells, { yPercent: -45, autoAlpha: 0, duration: 0.2 * d, ease: 'power2.in' }, 0)
      .to(this.plate, { yPercent: 40, autoAlpha: 0, duration: 0.2 * d, ease: 'power2.in' }, 0)
      .to(this.turn, { rotationY: 0, duration: 0.35 * d, ease: 'power2.inOut' }, 0)
      .add(function () { b.wire.from = 0; b.wire.to = 0; b.svg.style.visibility = ''; if (onSwap) onSwap(); draw(); });
    var fixed = mode === 'metal' || mode === 'clear';
    if (mode === 'lingual') {
      tl.add(function () { b.svg.style.visibility = 'hidden'; })
        .set(b.state, { b: 1 }).set(b.wire, { to: 1 })
        .add(self.turnTo(true, d));
    }
    if (fixed) {
      tl.to(b.state, { b: 1, duration: 0.42 * d, ease: 'back.out(2.2)', stagger: 0.045 * d })
        .to(b.wire, { to: 1, duration: 0.8 * d, ease: 'power2.inOut' }, d ? '<0.12' : '<');
    }
    if (mode === 'aligner') {
      tl.fromTo(this.shells, { yPercent: -60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: function (i) { return [0.62, 0.2, 0.3][i]; }, duration: 0.7 * d, ease: 'back.out(1.5)' });
    }
    if (mode === 'plate') {
      tl.fromTo(this.plate, { yPercent: 50, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6 * d, ease: 'back.out(1.4)' })
        .to(b.wire, { to: 1, duration: 0.7 * d, ease: 'power2.inOut' }, d ? '<0.25' : '<');
    }
    if (!d) tl.progress(1);
    return tl;
  };
  Mouth.prototype.turnTo = function (back, d) {
    var self = this, svg = this.b.svg;
    if (d == null) d = calm ? 0 : 1;
    return gsap.timeline()
      .to(this.turn, { rotationY: 90, duration: 0.35 * d, ease: 'power2.in' })
      .add(function () { svg.style.visibility = back ? 'visible' : 'hidden'; })
      .to(this.turn, { rotationY: back ? 180 : 0, duration: 0.55 * d, ease: 'back.out(1.3)' });
  };

  function stage() {
    var root = $('[data-stage]');
    if (!root) return;
    var mouthEl = $('[data-mouth]', root), m = new Mouth($('[data-stage-word]', root), 'χαμόγελο');
    $('.plate', mouthEl).remove(); // το στατικό, πριν τη JS
    m.turn.insertBefore(m.plate, m.word);
    var tabs = $$('[role=tab]', root), panels = $$('.panel', root);
    var fit = function () { m.fit(mouthEl.clientWidth * 0.985, Math.min(mouthEl.clientHeight * 0.76, 330)); };
    fit();
    remeasure.push(fit);

    var flip = $('[data-flip]', root), back = true;
    flip.hidden = false;
    flip.addEventListener('click', function () {
      back = !back;
      m.turnTo(back);
      flip.textContent = back ? 'Δείτε από μπροστά' : 'Δείτε από μέσα';
    });

    function select(tab, focus) {
      tabs.forEach(function (x) {
        var on = x === tab;
        x.setAttribute('aria-selected', String(on));
        x.tabIndex = on ? 0 : -1;
        $('#' + x.getAttribute('aria-controls')).classList.toggle('is-on', on);
      });
      if (focus) tab.focus();
      if (innerWidth <= 860) tab.parentNode.scrollTo({ left: tab.offsetLeft - 20, behavior: calm ? 'auto' : 'smooth' });
      back = true;
      flip.textContent = 'Δείτε από μπροστά';
      m.wear(tab.dataset.mode, true, function () { root.dataset.mode = tab.dataset.mode; });
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { if (tab.getAttribute('aria-selected') !== 'true') select(tab); });
      tab.addEventListener('keydown', function (e) {
        var to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to == null) return;
        e.preventDefault();
        select(tabs[(to + tabs.length) % tabs.length], true);
      });
    });
    panels[0].classList.add('is-on');

    var ties = $('[data-ties]', root);
    ties.hidden = false;
    ties.addEventListener('change', function (e) {
      m.b.setColors(e.target.value === 'mix' ? MIX : [e.target.value]);
      if (calm) return;
      gsap.fromTo(m.b.state, { b: 0.72 }, { b: 1, duration: 0.45, ease: 'back.out(3)', stagger: 0.035, onUpdate: function () { m.b.draw(); }, overwrite: true });
    });

    var name = $('[data-tryname]', root), input = $('input', name);
    name.hidden = false;
    input.addEventListener('input', function () {
      var mode = $('[aria-selected=true]', root).dataset.mode;
      var text = input.value.replace(/\s+/g, ' ').trim() || 'χαμόγελο';
      if (text === m.b.text) return;
      gsap.killTweensOf(m.b.state);
      m.b.setText(text);
      m.fill();
      fit();
      m.b.wire.from = 0;
      m.wear(mode, false);
    });

    if (calm) { m.wear('metal', false); return; }
    m.b.crowd(0.75);
    m.b.draw();
    ScrollTrigger.create({
      trigger: mouthEl, start: 'top 72%', once: true,
      onEnter: function () {
        if (root.dataset.mode !== 'metal' || m.tl) { m.b.crowd(0); m.b.draw(); return; }
        treatment(m.b, { keep: true }).play();
      }
    });
    // αν κάποιος διαλέξει θεραπεία πριν ισιώσουν, ισιώνουν μαζί
    tabs.forEach(function (x) { x.addEventListener('click', function () { m.b.crowd(0); }); });
  }

  /* ---------- Οι ίδιες λέξεις, σταθερές, στη σελίδα θεραπειών ---------- */
  function minis() {
    $$('[data-mini]').forEach(function (box) {
      var word = $('.stage__word', box), mode = box.dataset.mini;
      var m = new Mouth(word, word.textContent.trim());
      var holder = box.parentNode;
      holder.classList.add('stage-mini');
      var fit = function () { m.fit(holder.clientWidth * 0.8, 190); };
      fit();
      remeasure.push(fit);
      if (calm) { m.wear(mode, false); return; }
      ScrollTrigger.create({ trigger: holder, start: 'top 70%', once: true, onEnter: function () { m.wear(mode, true); } });
    });
  }

  /* ---------- Το σύρμα της πρώτης επίσκεψης ---------- */
  function visit() {
    var root = $('[data-visit]');
    if (!root) return;
    var svg = $('.visit__wire', root), paths = $$('path', svg), steps = $$('.visit__steps li', root);
    var q = { bend: 1, len: 0 };
    var BEND = [-26, 34, -30, 24];
    function layout() {
      var tall = innerWidth <= 860;
      var pts = steps.map(function (li, i) {
        var b = BEND[i] * q.bend * (tall ? 0.45 : 1);
        li.style.setProperty('--shift', b + 'px');
        return tall ? [29 + b, li.offsetTop + 25] : [li.offsetLeft + 29, 25 + b];
      });
      if (tall) { pts.unshift([29, pts[0][1] - 36]); pts.push([29, svg.clientHeight + 30]); }
      else { pts.unshift([-120, 25]); pts.push([root.clientWidth + 60, 25]); }
      var d = 'M' + pts[0];
      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], c = pts[i + 1];
        d += tall ? 'C' + [a[0], (a[1] + c[1]) / 2, c[0], (a[1] + c[1]) / 2, c[0], c[1]] : 'C' + [(a[0] + c[0]) / 2, a[1], (a[0] + c[0]) / 2, c[1], c[0], c[1]];
      }
      paths.forEach(function (p) { p.setAttribute('d', d); p.setAttribute('stroke-dasharray', q.len + ' 2'); });
      svg.dataset.dir = tall ? 'y' : 'x';
    }
    if (calm) { q.bend = 0; q.len = 1; layout(); remeasure.push(layout); return; }
    layout();
    remeasure.push(layout);
    gsap.timeline({ scrollTrigger: { trigger: $('.visit__run', root), start: 'top 82%', end: 'top 26%', scrub: 0.6 }, onUpdate: layout })
      .to(q, { len: 1, duration: 0.6, ease: 'none' }, 0)
      .to(q, { bend: 0, duration: 0.55, ease: 'power2.inOut' }, 0.45);
  }

  /* ---------- Το όνομα στο υποσέλιδο ισιώνει καθώς φτάνεις στο τέλος ---------- */
  function foot() {
    var el = $('[data-foot-word]');
    if (!el) return;
    var b = new Braces(el, { colors: ['var(--tang)', 'var(--lime)', 'var(--sky)', 'var(--yellow)'] });
    remeasure.push(function () { b.measure(); });
    if (calm) return;
    b.crowd();
    b.each(function (q) { q.b = 1; });
    b.wire.to = 1;
    b.draw();
    gsap.to(b.state, {
      x: 0, y: 0, r: 0, ease: 'power1.inOut', stagger: 0.03, onUpdate: function () { b.draw(); },
      scrollTrigger: { trigger: el, start: 'top 98%', end: 'max', scrub: 0.5 }
    });
  }

  /* ---------- 404 ---------- */
  function lost() {
    var el = $('[data-lost]');
    if (!el) return;
    speak(el, el.textContent);
    var b = new Braces(el);
    b.crowd();
    b.each(function (q) { q.b = 1; });
    b.wire.to = 1;
    b.draw();
    remeasure.push(function () { b.measure(); });
  }
})();
