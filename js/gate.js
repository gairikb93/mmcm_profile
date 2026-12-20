/* Password gate. Client-side only: it hides the page from casual visitors, it is not server security.
   The password is never stored in plain text here, only its SHA-256 digest. */
(function () {
  'use strict';
  var HASH = '477fd4d98a9e4596261cc60f195b59c7ce2be5042d428ede41761f5aa1c3ba38';
  var doc = document.documentElement;
  var gate = document.getElementById('gate');
  if (!gate) return;
  var form = document.getElementById('gateForm'), input = document.getElementById('gatePw'), err = document.getElementById('gateErr');
  var eye = document.getElementById('gateEye'), go = document.getElementById('gateGo');
  var fails = 0, locked = doc.classList.contains('is-locked');
  var inertNodes = ['main', '.nav', '.menu', 'footer.foot', '.skip'].map(function (s) { return document.querySelector(s); }).filter(Boolean);

  function setInert(on) { inertNodes.forEach(function (n) { if (on) { n.setAttribute('inert', ''); n.setAttribute('aria-hidden', 'true'); } else { n.removeAttribute('inert'); n.removeAttribute('aria-hidden'); } }); }

  /* compact SHA-256 fallback for non-secure contexts (plain http) where crypto.subtle is missing */
  function sha256js(msg) {
    function r(n, x) { return (x >>> n) | (x << (32 - n)); }
    var K = [], P = [], i, j, c = 0, isP = {};
    for (var q = 2; c < 64; q++) if (!isP[q]) { for (i = 0; i < 313; i += q) isP[i] = q; K[c] = (Math.pow(q, .5) * 4294967296) | 0; P[c++] = (Math.pow(q, 1 / 3) * 4294967296) | 0; }
    var H = K.slice(0, 8), bytes = unescape(encodeURIComponent(msg)), l = bytes.length * 8, w = [];
    bytes += '\x80'; while (bytes.length % 64 - 56) bytes += '\x00';
    for (i = 0; i < bytes.length; i++) { j = bytes.charCodeAt(i); w[i >> 2] |= j << ((3 - i) % 4) * 8; }
    w[w.length] = (l / 4294967296) | 0; w[w.length] = l | 0;
    for (j = 0; j < w.length;) {
      var W = w.slice(j, j += 16), h = H.slice(0);
      for (i = 0; i < 64; i++) {
        var w15 = W[i - 15], w2 = W[i - 2];
        var a = h[0], e = h[4];
        var t1 = h[7] + (r(6, e) ^ r(11, e) ^ r(25, e)) + ((e & h[5]) ^ (~e & h[6])) + P[i] + (W[i] = i < 16 ? W[i] | 0 : (W[i - 16] + (r(7, w15) ^ r(18, w15) ^ (w15 >>> 3)) + W[i - 7] + (r(17, w2) ^ r(19, w2) ^ (w2 >>> 10))) | 0);
        var t2 = (r(2, a) ^ r(13, a) ^ r(22, a)) + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
        h = [(t1 + t2) | 0].concat(h); h[4] = (h[4] + t1) | 0; h.pop();
      }
      for (i = 0; i < 8; i++) H[i] = (H[i] + h[i]) | 0;
    }
    var out = ''; for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (H[i] >> (j * 8)) & 255; out += (b < 16 ? '0' : '') + b.toString(16); }
    return out;
  }
  function digest(str) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    }
    return Promise.resolve(sha256js(str));
  }

  function showError(msg) {
    err.textContent = msg; gate.classList.add('has-error'); input.setAttribute('aria-invalid', 'true');
    gate.classList.remove('shake'); void gate.offsetWidth; gate.classList.add('shake');
  }
  function clearError() { err.textContent = ''; gate.classList.remove('has-error'); input.removeAttribute('aria-invalid'); }

  function unlock() {
    try { sessionStorage.setItem('mmcm-unlocked', '1'); } catch (e) {}
    gate.classList.add('is-leaving');
    setInert(false);
    window.setTimeout(function () {
      doc.classList.remove('is-locked'); gate.classList.remove('is-leaving');
      if (window.ScrollTrigger) ScrollTrigger.refresh();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    }, 1000);
  }

  if (!locked) { gate.remove(); return; }
  setInert(true);
  window.setTimeout(function () { input.focus(); }, 60);

  eye.addEventListener('click', function () {
    var show = input.type === 'password'; input.type = show ? 'text' : 'password';
    eye.textContent = show ? 'Hide' : 'Show'; eye.setAttribute('aria-pressed', String(show)); input.focus();
  });
  input.addEventListener('input', clearError);

  /* keep Tab inside the dialog */
  gate.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    var f = [input, eye, go], i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (go.getAttribute('aria-busy') === 'true') return;
    var v = input.value;
    if (!v) { showError('Enter the password to continue.'); input.focus(); return; }
    go.setAttribute('aria-busy', 'true');
    var wait = Math.min(400 + fails * 500, 2500);
    Promise.all([digest(v), new Promise(function (r) { setTimeout(r, wait); })]).then(function (res) {
      go.removeAttribute('aria-busy');
      if (res[0] === HASH) { clearError(); unlock(); }
      else { fails++; showError(fails >= 3 ? 'That password is not right. Check with the person who invited you.' : 'That password is not right. Try again.'); input.select(); }
    });
  });
})();
