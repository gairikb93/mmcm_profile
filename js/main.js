/* MMCM motion engine. One clock (gsap.ticker), one smooth-scroll (Lenis), one driver for the concept.
   Concept: "the closed loop, certified". The ring is the loop; scroll and time both turn it. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = doc.classList.contains('reduce');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  window.MMCMCharts.render();
  var hasGSAP = typeof gsap !== 'undefined';
  if (!hasGSAP) { doc.classList.add('reduce'); return; }
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'expo.out' });

  /* ---------- shared state: the single driver ---------- */
  var drive = { scroll: 0, vel: 0, t: 0 };

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (!reduce && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  function goTo(target, instant) {
    var node = typeof target === 'string' ? $(target) : target; if (!node) return;
    var off = node.id === 'top' ? 0 : -72;
    if (lenis) lenis.scrollTo(node, { offset: off, duration: instant ? 0 : 1.6, immediate: !!instant });
    else node.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    var h = node.id; if (h) history.replaceState(null, '', '#' + h);
    if (node.id && node.id !== 'top') { node.setAttribute('tabindex', '-1'); node.focus({ preventScroll: true }); }
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var t = $(id); if (!t) return; e.preventDefault();
      closeMenu(); goTo(t);
    });
  });

  /* ---------- nav ---------- */
  var nav = $('#nav'), progress = $('#progress');
  var menu = $('#menu'), menuBtn = $('#menuBtn');
  function closeMenu() { menu.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; if (lenis) lenis.start(); document.body.style.overflow = ''; }
  menuBtn.addEventListener('click', function () {
    var open = menuBtn.getAttribute('aria-expanded') !== 'true';
    menu.classList.toggle('is-open', open); menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.textContent = open ? 'Close' : 'Menu';
    nav.classList.remove('is-hidden'); nav.classList.add('is-solid');
    if (lenis) open ? lenis.stop() : lenis.start(); document.body.style.overflow = open ? 'hidden' : '';
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) { closeMenu(); menuBtn.focus(); } });

  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: function (self) {
      var y = self.scroll(), d = self.direction;
      drive.scroll = self.progress; drive.vel = self.getVelocity();
      progress.style.transform = 'scaleX(' + self.progress + ')';
      nav.classList.toggle('is-solid', y > 40);
      if (menu.classList.contains('is-open')) return;
      if (y > 480 && d === 1) nav.classList.add('is-hidden'); else if (d === -1 || y <= 480) nav.classList.remove('is-hidden');
    }
  });
  /* focus inside nav keeps it visible */
  nav.addEventListener('focusin', function () { nav.classList.remove('is-hidden'); });

  /* current chapter */
  var navLinks = $$('.nav__links a');
  $$('main > section[id]').forEach(function (s) {
    ScrollTrigger.create({
      trigger: s, start: 'top 55%', end: 'bottom 55%',
      onToggle: function (self) {
        if (!self.isActive) return;
        var id = s.id === 'capability' || s.id === 'value' || s.id === 'opportunity' ? 'market' : s.id === 'moat' ? 'traction' : s.id === 'partners' ? 'recognition' : s.id;
        navLinks.forEach(function (a) { a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
      }
    });
  });

  /* ---------- word split (keeps real text in the DOM) ---------- */
  function split(elm) {
    var walker = document.createTreeWalker(elm, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) if (n.nodeValue.trim()) nodes.push(n);
    var words = [];
    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      node.nodeValue.split(/(\s+)/).forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span'); w.className = 'w';
        var i = document.createElement('span'); i.className = 'wi'; i.textContent = p; w.appendChild(i); frag.appendChild(w); words.push(i);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return words;
  }
  var splits = new Map();
  $$('[data-split]').forEach(function (h) { splits.set(h, split(h)); });

  /* ---------- count-ups ---------- */
  function countTo(node, dur) {
    var to = parseFloat(node.dataset.count), dec = +node.dataset.dec || 0, suf = node.dataset.suffix || '';
    var o = { v: 0 };
    gsap.to(o, { v: to, duration: dur || 1.8, ease: 'power3.out', onUpdate: function () {
      node.textContent = o.v.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    } });
  }

  /* ---------- hero ring: idle clock + scroll ---------- */
  var ringSpin = $('#ringSpin'), ringArc = $('#ringArc'), ringArrow = $('#ringArrow'), ticks = $('#ringTicks');
  (function () {
    var s = '';
    for (var i = 0; i < 120; i++) {
      var a = i / 120 * Math.PI * 2, long = i % 10 === 0, r1 = 352, r2 = long ? 336 : 344;
      s += '<line x1="' + (400 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (400 + Math.sin(a) * r1).toFixed(1) + '" x2="' + (400 + Math.cos(a) * r2).toFixed(1) + '" y2="' + (400 + Math.sin(a) * r2).toFixed(1) + '"' + (long ? ' stroke-opacity=".9"' : '') + '/>';
    }
    ticks.innerHTML = s;
  })();
  var ringRot = 0;
  var heroRing = $('.hero__ring');
  if (!reduce) {
    gsap.ticker.add(function (t, dt) {
      drive.t = t;
      ringRot += dt * 0.004 + drive.vel * 0.00002 * dt * 0.06;
      var deg = t * 3 + drive.scroll * 540;
      ringSpin.style.transform = 'rotate(' + deg + 'deg)';
      ticks.style.transformOrigin = '50% 50%'; ticks.style.transform = 'rotate(' + (-deg * 0.5) + 'deg)';
    });
    gsap.to(heroRing, { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
  var ringLen = 1;
  gsap.set(ringArc, { strokeDasharray: 1, strokeDashoffset: reduce ? 0 : 1 });
  gsap.set(ringArrow, { opacity: reduce ? 1 : 0 });

  /* ---------- wheels (decode): idle + scroll velocity ---------- */
  var hubs = $$('.hubg');
  if (!reduce) gsap.ticker.add(function (t) {
    var d = t * 40 + drive.scroll * 4000;
    hubs.forEach(function (h) { h.style.transformOrigin = 'center'; h.style.transformBox = 'fill-box'; h.style.transform = 'rotate(' + d + 'deg)'; });
  });

  /* ---------- loader + hero intro ---------- */
  var loader = $('#loader');
  var introEls = $$('[data-intro]'), h1 = $('#h1'), h1w = splits.get(h1);
  function introPrep() {
    gsap.set(introEls, { autoAlpha: 0, y: 24 });
    gsap.set(h1w, { yPercent: 115 });
  }
  function introPlay() {
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(ringArc, { strokeDashoffset: 0, duration: 2.4, ease: 'power3.inOut' }, 0)
      .to(ringArrow, { opacity: 1, duration: .4 }, 1.7)
      .to(h1w, { yPercent: 0, duration: 1.3, stagger: .07 }, 0.05)
      .to(introEls, { autoAlpha: 1, y: 0, duration: 1.1, stagger: .09 }, 0.35)
      .add(function () { $$('.hero [data-count]').forEach(function (n) { countTo(n, 2.2); }); }, 0.5);
    return tl;
  }
  var seen = false; try { seen = sessionStorage.getItem('mmcm-seen') === '1'; } catch (e) {}
  if (reduce) {
    loader.remove();
  } else {
    introPrep();
    var bar = $('.loader__bar i'), logo = $('.loader__logo'), meta = $('.loader__meta');
    gsap.set([logo, meta], { opacity: 0, y: 10 });
    var lt = gsap.timeline({ defaults: { ease: 'power3.out' } });
    var dur = seen ? 0.55 : 1.25;
    lt.to([logo, meta], { opacity: 1, y: 0, duration: .55, stagger: .08 }, 0)
      .to(bar, { scaleX: 1, duration: dur, ease: 'power2.inOut' }, 0.1)
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: .95, ease: 'expo.inOut' }, '+=0.12')
      .add(function () { introPlay(); try { sessionStorage.setItem('mmcm-seen', '1'); } catch (e) {} }, '-=0.55')
      .add(function () { loader.remove(); });
    if (lenis) { lenis.stop(); lt.add(function () { lenis.start(); }, '-=0.3'); }
  }

  /* ---------- section reveals ---------- */
  function setup() {
    if (!reduce) {
      splits.forEach(function (words, h) {
        if (h === h1) return;
        gsap.set(words, { yPercent: 112 });
        ScrollTrigger.create({ trigger: h, start: 'top 86%', once: true, onEnter: function () {
          gsap.to(words, { yPercent: 0, duration: 1.15, stagger: .045 });
        } });
      });
      ScrollTrigger.batch('[data-rv]', {
        start: 'top 90%', once: true,
        onEnter: function (els) { gsap.fromTo(els, { y: 36 }, { opacity: 1, y: 0, duration: 1.2, stagger: .08, overwrite: true }); }
      });
      /* chapter rule draws in */
      $$('.chapter').forEach(function (c) {
        gsap.fromTo(c, { '--line-in': 0 }, { '--line-in': 1, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: c, start: 'top 92%', once: true } });
      });
      /* count-ups outside hero */
      $$('[data-count]').forEach(function (n) {
        if (n.closest('.hero')) return;
        var final = n.textContent; n.textContent = '0';
        ScrollTrigger.create({ trigger: n, start: 'top 90%', once: true, onEnter: function () { countTo(n, 1.9); } });
      });

      /* charts */
      $$('.bars').forEach(function (b) {
        var parts = $$('.bar__stack, .bar__seg', b).filter(function (x) { return !x.parentNode.classList.contains('bar__stack'); });
        var labels = $$('.bar__v', b);
        gsap.set(parts, { scaleY: 0 }); gsap.set(labels, { opacity: 0 });
        ScrollTrigger.create({ trigger: b, start: 'top 85%', once: true, onEnter: function () {
          gsap.to(parts, { scaleY: 1, duration: 1.5, stagger: .09, ease: 'expo.out' });
          gsap.to(labels, { opacity: 1, duration: .8, delay: .8, stagger: .08 });
        } });
      });
      $$('.hb__f').forEach(function (f) { gsap.set(f, { scaleX: 0 }); });
      $$('.hbars').forEach(function (h) {
        ScrollTrigger.create({ trigger: h, start: 'top 85%', once: true, onEnter: function () {
          gsap.to($$('.hb__f', h), { scaleX: 1, duration: 1.4, stagger: .05 });
        } });
      });
      $$('.line').forEach(function (l) {
        var ln = $('.ln', l), ar = $('.ar', l), pts = $$('.pt, .tag, .xs', l);
        gsap.set(ln, { strokeDasharray: 1, strokeDashoffset: 1 }); gsap.set(ar, { opacity: 0 }); gsap.set(pts, { opacity: 0 });
        ScrollTrigger.create({ trigger: l, start: 'top 80%', once: true, onEnter: function () {
          gsap.to(ln, { strokeDashoffset: 0, duration: 2.2, ease: 'power3.inOut' });
          gsap.to(ar, { opacity: .9, duration: 1.6, delay: .8 });
          gsap.to(pts, { opacity: 1, duration: .7, stagger: .18, delay: .4 });
        } });
      });
      /* policy rows nudge */
      $$('.pol li').forEach(function (li) {
        li.addEventListener('pointerenter', function () { gsap.to(li, { paddingLeft: 14, duration: .6 }); });
        li.addEventListener('pointerleave', function () { gsap.to(li, { paddingLeft: 0, duration: .6 }); });
      });
    }
  }
  setup();

  /* ---------- the signature: decode one vehicle ---------- */
  (function () {
    var pin = $('#decodePin'); if (!pin) return;
    var segs = [0, 1, 2, 3].map(function (i) { return $('#seg' + i); });
    var vals = [14000, 2000, 9500, 30000];
    var streams = $$('#streams .stream');
    var total = $('#carTotal');
    var fills = [0, 0, 0, 0];
    function apply(p) {
      var stage = p * 4, sum = 0;
      for (var i = 0; i < 4; i++) {
        var f = Math.max(0, Math.min(1, stage - i)); fills[i] = f;
        segs[i].style.transform = 'scaleX(' + f + ')';
        sum += vals[i] * f;
        streams[i].classList.toggle('is-on', f > 0.02);
      }
      total.textContent = '\u20B9' + (Math.round(sum / 500) * 500).toLocaleString('en-IN');
      if (p >= 0.999) total.textContent = '\u20B955,500';
    }
    var mm = gsap.matchMedia();
    mm.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', function () {
      apply(0);
      var st = ScrollTrigger.create({
        trigger: pin, start: 'top top', end: '+=240%', pin: true, scrub: true, invalidateOnRefresh: true,
        onUpdate: function (self) { apply(self.progress); }
      });
      return function () { st.kill(); };
    });
    mm.add('(max-width: 900px), (prefers-reduced-motion: reduce)', function () {
      segs.forEach(function (s) { s.style.transform = 'none'; });
      streams.forEach(function (s) { s.classList.add('is-on'); });
      total.textContent = '\u20B955,500';
    });
  })();

  /* ---------- platforms accordion ---------- */
  (function () {
    var pnls = $$('#plat .pnl');
    function open(p) {
      pnls.forEach(function (x) { var on = x === p; x.classList.toggle('is-open', on); $('.pnl__hit', x).setAttribute('aria-expanded', String(on)); });
    }
    pnls.forEach(function (p) {
      var b = $('.pnl__hit', p);
      b.addEventListener('click', function () { open(p); });
      p.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && window.innerWidth > 900) open(p); });
    });
    open(pnls[1]);
  })();

  /* ---------- tabs (arrow keys, home, end) ---------- */
  (function () {
    var tabs = $$('.tab'), panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    function sel(i, focus) {
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; panels[j].hidden = i !== j; });
      if (focus) tabs[i].focus();
      var ch = panels[i].querySelectorAll('.bar__stack, .bar__seg');
      if (!reduce) { var parts = Array.prototype.filter.call(ch, function (x) { return !x.parentNode.classList.contains('bar__stack'); }); gsap.fromTo(parts, { scaleY: 0 }, { scaleY: 1, duration: 1.1, stagger: .07, overwrite: true }); gsap.fromTo(panels[i].querySelectorAll('.bar__v'), { opacity: 0 }, { opacity: 1, duration: .6, delay: .5, overwrite: true }); }
      ScrollTrigger.refresh();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { sel(i); });
      t.addEventListener('keydown', function (e) {
        var n = i; if (e.key === 'ArrowRight') n = (i + 1) % tabs.length; else if (e.key === 'ArrowLeft') n = (i + tabs.length - 1) % tabs.length; else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = tabs.length - 1; else return;
        e.preventDefault(); sel(n, true);
      });
    });
  })();

  /* ---------- partner marquees ---------- */
  (function () {
    var host = $('#marquees');
    var names = { 10: 'MoRTH', 11: 'NITI Aayog', 12: 'MRAI', 13: 'FADA', 14: 'EcoRegistry', 15: 'Cercarbono', 16: 'International Automobile Centre of Excellence', 17: 'IIT Bombay', 18: 'Tata Motors Re.Wire', 19: 'CERO', 20: 'TVS', 21: 'Rosmerta Recycling', 22: 'Automotive Manufacturers Pvt. Ltd.', 23: 'MKP Kataria', 24: 'Jeep', 25: 'Maruti Suzuki', 26: 'Renault', 27: 'MG', 28: 'BMW', 29: 'Mahindra', 30: 'Kia', 31: 'Toyota', 32: 'Tata', 33: 'Volkswagen', 34: 'Volvo', 35: 'Mercedes-Benz', 36: 'Land Rover', 37: 'Skoda', 38: 'Audi', 39: 'Honda' };
    var ids = Object.keys(names);
    var rows = [ids.slice(0, 15), ids.slice(15)];
    rows.forEach(function (row, ri) {
      var mq = document.createElement('div'); mq.className = 'mq';
      var tr = document.createElement('div'); tr.className = 'mq__track';
      function tile(id, hidden) { var d = document.createElement('div'); d.className = 'logo'; var im = document.createElement('img'); im.src = 'assets/partners/p' + id + '.png'; im.alt = hidden ? '' : names[id]; im.loading = 'lazy'; im.width = 180; im.height = 100; d.appendChild(im); if (hidden) d.setAttribute('aria-hidden', 'true'); return d; }
      row.forEach(function (id) { tr.appendChild(tile(id, false)); });
      if (!reduce) row.forEach(function (id) { tr.appendChild(tile(id, true)); });
      mq.appendChild(tr); host.appendChild(mq);
      if (!reduce) {
        var tw = gsap.fromTo(tr, { xPercent: ri ? -50 : 0 }, { xPercent: ri ? 0 : -50, duration: 70, ease: 'none', repeat: -1 });
        ScrollTrigger.create({ trigger: mq, start: 'top bottom', end: 'bottom top', onUpdate: function (s) { tw.timeScale(1 + Math.min(6, Math.abs(s.getVelocity()) / 500)); }, onToggle: function (s) { s.isActive ? tw.resume() : tw.pause(); } });
        mq.addEventListener('pointerenter', function () { gsap.to(tw, { timeScale: 0.15, duration: .6 }); });
        mq.addEventListener('pointerleave', function () { gsap.to(tw, { timeScale: 1, duration: .6 }); });
      }
    });
    var wrap = $('.wrap', $('#partners'));
    var p = document.createElement('p'); p.className = 'partners__list';
    p.innerHTML = '<span class="sr-only">Partners include: </span>' + ids.map(function (i) { return names[i]; }).join(', ') + '.';
    p.className = 'sr-only'; wrap.appendChild(p);
  })();

  /* ---------- magnetic CTA ---------- */
  if (!reduce && window.matchMedia('(hover:hover)').matches) {
    $$('.btn--solid').forEach(function (b) {
      var xt = gsap.quickTo(b, 'x', { duration: .6, ease: 'power3' }), yt = gsap.quickTo(b, 'y', { duration: .6, ease: 'power3' });
      b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); xt((e.clientX - r.left - r.width / 2) * .2); yt((e.clientY - r.top - r.height / 2) * .35); });
      b.addEventListener('pointerleave', function () { xt(0); yt(0); });
    });
  }


  /* ---------- paged scroll: one gesture = one screen or one section ---------- */
  (function () {
    var mq = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)');
    if (reduce || !lenis) return;
    var lockUntil = 0, lastWheel = 0, ACC = 0, needFresh = false;
    function isBusy() { return performance.now() < lockUntil; }
    var DUR = 1.05;
    function maxScroll() { return document.documentElement.scrollHeight - window.innerHeight; }
    function stops() {
      var vh = window.innerHeight, max = maxScroll(), out = [];
      $$('main > section, footer.foot').forEach(function (sec) {
        var T = Math.round(sec.getBoundingClientRect().top + window.scrollY), B = T + sec.offsetHeight;
        var first = T;
        if (sec.dataset.fit) { var fe = sec.querySelector(sec.dataset.fit); if (fe) { var fr = fe.getBoundingClientRect(); first = Math.max(T, Math.round(fr.bottom + window.scrollY + 28 - vh)); } }
        out.push(first);
        var step = sec.id === 'value' ? vh * 0.6 : vh * 0.92, y = first;
        while (B - vh - y > vh * 0.3) { y += step; out.push(Math.round(y)); }
        if (B - vh > y + 40) out.push(Math.round(B - vh));
      });
      out = out.map(function (v) { return Math.max(0, Math.min(max, v)); }).sort(function (a, b) { return a - b; });
      return out.filter(function (v, i) { return i === 0 || v - out[i - 1] > 40; });
    }
    function go(dir) {
      var st = stops(), y = window.scrollY, target = null, i;
      if (dir > 0) { for (i = 0; i < st.length; i++) if (st[i] > y + 60) { target = st[i]; break; } }
      else { for (i = st.length - 1; i >= 0; i--) if (st[i] < y - 60) { target = st[i]; break; } }
      if (target == null) return;
      lockUntil = performance.now() + DUR * 1000 + 120; needFresh = true;
      lenis.scrollTo(target, { duration: DUR, easing: function (t) { return t === 1 ? 1 : 1 - Math.pow(2, -9 * t); }, lock: true });
    }
    window.addEventListener('wheel', function (e) {
      if (doc.classList.contains('is-locked')) { e.preventDefault(); return; }
      if (!mq.matches || e.ctrlKey || menu.classList.contains('is-open')) return;
      if (e.target.closest && e.target.closest('[data-native-scroll]')) return;
      e.preventDefault();
      if (document.getElementById('loader')) return;
      var now = performance.now(), gap = now - lastWheel; lastWheel = now;
      if (isBusy()) return;
      if (needFresh) { if (gap > 160) needFresh = false; else return; }
      if (gap > 160) ACC = 0;
      ACC += e.deltaY;
      if (Math.abs(ACC) >= 20) { var d = ACC > 0 ? 1 : -1; ACC = 0; go(d); }
    }, { passive: false });
    window.addEventListener('keydown', function (e) {
      if (doc.classList.contains('is-locked')) return;
      if (!mq.matches) return;
      var t = e.target, tag = (t && t.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || (t && t.getAttribute && t.getAttribute('role') === 'tab') || menu.classList.contains('is-open')) return;
      var k = e.key, d = 0;
      if (k === 'ArrowDown' || k === 'PageDown') d = 1; else if (k === 'ArrowUp' || k === 'PageUp') d = -1;
      else if (k === ' ' && !/BUTTON|A/.test(tag)) d = e.shiftKey ? -1 : 1;
      else if (k === 'Home') { e.preventDefault(); if (!isBusy()) { lockUntil = performance.now() + 1500; lenis.scrollTo(0, { duration: 1.4, lock: true }); } return; }
      else if (k === 'End') { e.preventDefault(); if (!isBusy()) { lockUntil = performance.now() + 1500; lenis.scrollTo(maxScroll(), { duration: 1.4, lock: true }); } return; }
      if (!d) return;
      e.preventDefault(); if (!isBusy()) go(d);
    });
  })();

  window.addEventListener('load', function () { ScrollTrigger.refresh(); if (!doc.classList.contains('is-locked') && location.hash && $(location.hash)) setTimeout(function () { goTo(location.hash, true); }, 50); });
})();
