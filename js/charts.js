/* MMCM charts: HTML/CSS bars and a single SVG line, so type stays real and responsive.
   Source numbers come straight from the deck's embedded chart data. */
(function () {
  var fmt = function (n) { return n.toLocaleString('en-IN'); };
  var C = {
    copper: '#007AFF', cream: '#ffffff', mute: '#595959', forest: '#007C2E', ink: '#0A0A0A', dim: 'rgba(255,255,255,.3)',
    brown: '#0062D6'
  };

  var DATA = {
    elv: { x: [2025, 2026, 2027, 2028, 2030, 2032, 2035], y: [87, 93, 100, 104, 128, 174, 201] },
    sales: { l: ["FY'00", "FY'05", "FY'10", "FY'15", "FY'20", "FY'23", "FY'25"], v: [48, 79, 123, 198, 216, 212, 256] },
    age: [['India', 20], ['Canada', 17], ['Portugal', 15], ['Austria', 15], ['Japan', 12], ['UK', 10], ['Spain', 10], ['Slovakia', 10], ['Russia', 10], ['Romania', 10], ['Luxembourg', 10], ['Ireland', 10], ['France', 10], ['Germany', 8]],
    organised: {
      l: ['2026', '2027', '2028', '2030', '2032', '2035'],
      s: [
        { n: 'Two wheeler', c: C.copper, v: [0, 2, 4, 12, 33, 45] },
        { n: 'Passenger vehicles', c: C.cream, v: [4, 5, 8, 11, 16, 15] },
        { n: 'Commercial vehicle', c: '#0ADADA', v: [0, 0, 0, 1, 1, 2] },
        { n: 'Three wheeler', c: C.forest, v: [0, 0, 0, 0, 0, 1] }
      ],
      tot: [4, 7, 12, 24, 50, 64], pct: ['4%', '7%', '12%', '19%', '29%', '32%']
    },
    fy: ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'],
    gmv: [20.95, 264.41, 490],
    cds: [{ n: 'Generated on Vahan', c: C.ink, v: [62487, 214444, 350188] }, { n: 'Coming on DigiELV', c: C.brown, v: [18001, 133355, 253846] }],
    trades: [25163, 200264, 330000],
    industry: [{ n: 'Private', c: C.ink, v: [62487, 214444, 350188] }, { n: 'Government', c: C.brown, v: [12946, 28631, 24756] }, { n: 'Defence and impound', c: '#8c8c8c', v: [41442, 89314, 69671] }],
    revenue: [2.13, 15.45, 30]
  };

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* generic vertical bars. groups: [{label, vals:[...], proj}] ; series colors; stacked | grouped */
  function bars(host, o) {
    var max = o.max, wrap = el('div', 'bars');
    o.groups.forEach(function (g, gi) {
      var col = el('div', 'bar');
      var total = g.vals.reduce(function (a, b) { return a + b; }, 0);
      var h = (o.stacked ? total : Math.max.apply(null, g.vals)) / max * 100;
      if (o.stacked) {
        var st = el('div', 'bar__stack'); st.style.height = h + '%';
        g.vals.forEach(function (v, si) {
          if (!v) return;
          var seg = el('div', 'bar__seg' + (g.proj && o.projPattern ? '' : ''), '');
          seg.style.flex = v + ' 0 0'; seg.style.backgroundColor = o.colors[si];
          seg.style.borderTop = '1px solid ' + (o.gap || '#0A0A0A');
          st.appendChild(seg);
        });
        col.appendChild(st);
        var lab = el('span', 'bar__v num', g.top != null ? g.top : fmt(total)); lab.style.bottom = 'calc(' + h + '% + .2rem)'; col.appendChild(lab);
      } else {
        var row = el('div', ''); row.style.cssText = 'display:flex;align-items:flex-end;gap:3px;height:100%;width:100%;position:relative';
        g.vals.forEach(function (v, si) {
          var hh = v / max * 100;
          var b = el('div', 'bar__seg' + (g.proj ? ' proj' : '')); b.style.height = hh + '%'; b.style.flex = '1 1 0'; b.style.backgroundColor = o.colors[si];
          b.style.position = 'relative';
          var lv = el('span', 'bar__v num', o.fmt ? o.fmt(v) : fmt(v)); lv.style.bottom = '100%'; lv.style.fontSize = 'var(--font-size-2xs)';
          if (o.rotate) { lv.style.transform = 'none'; }
          b.appendChild(lv);
          row.appendChild(b);
        });
        col.appendChild(row);
      }
      col.appendChild(el('span', 'bar__x', g.label));
      wrap.appendChild(col);
    });
    host.appendChild(wrap);
  }

  function legend(host, items) {
    host.innerHTML = items.map(function (i) { return '<span><i style="background:' + i.c + '"></i>' + i.n + '</span>'; }).join('');
  }

  function line(host) {
    var d = DATA.elv, minX = 2025, maxX = 2035, maxY = 220;
    var W = 1000, H = 400;
    var pts = d.x.map(function (x, i) { return [(x - minX) / (maxX - minX) * W, H - d.y[i] / maxY * H]; });
    var path = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var area = path + ' L' + W + ' ' + H + ' L0 ' + H + ' Z';
    var wrap = el('div', 'line');
    var grid = [0, 1, 2, 3].map(function (i) { return '<line class="gl" x1="0" x2="' + W + '" y1="' + (H / 4 * i) + '" y2="' + (H / 4 * i) + '"/>'; }).join('') + '<line class="gl" style="stroke:var(--ink)" x1="0" x2="' + W + '" y1="' + H + '" y2="' + H + '"/>';
    wrap.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#007AFF" stop-opacity=".38"/><stop offset="1" stop-color="#007AFF" stop-opacity="0"/></linearGradient></defs>' + grid + '<path class="ar" d="' + area + '"/><path class="ln" pathLength="1" d="' + path + '"/></svg>';
    pts.forEach(function (p, i) {
      var pt = el('span', 'pt'); pt.style.left = (p[0] / W * 100) + '%'; pt.style.top = (p[1] / H * 100) + '%'; wrap.appendChild(pt);
      var x = el('span', 'xs num', d.x[i]); x.style.left = (p[0] / W * 100) + '%'; wrap.appendChild(x);
    });
    var first = el('span', 'tag', '<b class="num">87</b>lakh, 2025'); first.style.left = '1rem'; first.style.top = (pts[0][1] / H * 100 - 24) + '%'; wrap.appendChild(first);
    var last = el('span', 'tag', '<b class="num">201</b>lakh, 2035'); last.style.right = '1.6rem'; last.style.top = '.2rem'; last.style.textAlign = 'right'; wrap.appendChild(last);
    host.appendChild(wrap);
  }

  function hbars(host) {
    var w = el('div', 'hbars');
    DATA.age.forEach(function (r) {
      var row = el('div', 'hb' + (r[0] === 'India' ? ' hb--in' : ''));
      row.innerHTML = '<span>' + r[0] + '</span><span class="hb__t"><span class="hb__f" style="width:' + (r[1] / 20 * 100) + '%"></span></span><span class="hb__v num">' + r[1] + '</span>';
      w.appendChild(row);
    });
    host.appendChild(w);
  }

  function render() {
    document.querySelectorAll('[data-chart]').forEach(function (h) {
      var k = h.getAttribute('data-chart');
      if (k === 'elv-line') line(h);
      else if (k === 'age') hbars(h);
      else if (k === 'sales') {
        bars(h, { max: 270, colors: [C.cream], gap: 'transparent', stacked: true,
          groups: DATA.sales.l.map(function (l, i) { return { label: l, vals: [DATA.sales.v[i]] }; }) });
        var segs = h.querySelectorAll('.bar__seg'); segs[segs.length - 1].style.backgroundColor = C.copper;
      }
      else if (k === 'organised') {
        var o = DATA.organised;
        bars(h, { max: 66, stacked: true, colors: o.s.map(function (s) { return s.c; }),
          groups: o.l.map(function (l, i) { return { label: l, vals: o.s.map(function (s) { return s.v[i]; }), top: String(o.tot[i]) }; }) });
        var xs = h.querySelectorAll('.bar__x');
        o.pct.forEach(function (p, i) { xs[i].innerHTML = o.l[i] + '<br><span style="color:var(--color-border-strong)" class="num">' + p + ' in RVSFs</span>'; xs[i].style.textAlign = 'center'; });
        h.querySelector('.bars').style.marginBottom = '2.2rem';
      }
      else if (k === 'gmv') bars(h, { max: 540, stacked: true, colors: [C.ink], gap: 'transparent', fmt: fmt,
        groups: DATA.fy.map(function (l, i) { return { label: l + (i === 2 ? ' (projected)' : ''), vals: [DATA.gmv[i]], proj: i === 2, top: i === 2 ? '~490' : String(DATA.gmv[i]) }; }) });
      else if (k === 'revenue') bars(h, { max: 34, stacked: true, colors: [C.ink], gap: 'transparent',
        groups: DATA.fy.map(function (l, i) { return { label: l + (i === 2 ? ' (projected)' : ''), vals: [DATA.revenue[i]], proj: i === 2, top: i === 2 ? '~30' : String(DATA.revenue[i]) }; }) });
      else if (k === 'cds') bars(h, { max: 400000, colors: DATA.cds.map(function (s) { return s.c; }), rotate: false,
        groups: DATA.fy.map(function (l, i) { return { label: l + (i === 2 ? ' (proj.)' : ''), vals: DATA.cds.map(function (s) { return s.v[i]; }), proj: i === 2 }; }) });
      else if (k === 'trades') bars(h, { max: 370000, stacked: true, colors: [C.ink], gap: 'transparent',
        groups: DATA.fy.map(function (l, i) { return { label: l + (i === 2 ? ' (proj.)' : ''), vals: [DATA.trades[i]], proj: i === 2 }; }) });
      else if (k === 'industry') bars(h, { max: 480000, stacked: true, colors: DATA.industry.map(function (s) { return s.c; }), gap: '#ffffff',
        groups: DATA.fy.map(function (l, i) { return { label: l + (i === 2 ? ' (proj.)' : ''), vals: DATA.industry.map(function (s) { return s.v[i]; }) }; }) });
    });
    document.querySelectorAll('[data-legend]').forEach(function (h) {
      var k = h.getAttribute('data-legend');
      if (k === 'organised') legend(h, DATA.organised.s);
      if (k === 'cds') legend(h, DATA.cds);
      if (k === 'industry') legend(h, DATA.industry);
    });
    /* projected bars get a hatch overlay */
    document.querySelectorAll('[data-chart="gmv"] .bar:last-child .bar__seg, [data-chart="revenue"] .bar:last-child .bar__seg, [data-chart="trades"] .bar:last-child .bar__seg').forEach(function (s) { s.classList.add('proj'); });
  }
  window.MMCMCharts = { render: render };
})();
