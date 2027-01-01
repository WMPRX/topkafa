// cekirdek.js — çizim çekirdeği: mürekkep kontur, hücre gölge, kenar ışığı, katman/kamera, zaman yardımcıları.
// Koordinatlar: merkez (0,0), x ±960, y ±540 (1920x1080).
const INK = '#17132B';
const W = 1920, H = 1080, TAU = Math.PI * 2;
// Çıktı çözünürlüğü: sahneler hep 1920x1080 birimle yazılır, KAT piksel çarpanıdır (oynatici.html?k=2 → 3840x2160). KAT > 1 iken karakter örgüsü, yüz dokusu ve gölge haritası da incelir.
const KAT = +(new URLSearchParams(location.search).get('k') || 1), FW = Math.round(W * KAT / 16) * 16, FH = Math.round(H * KAT / 4) * 4, INCELIK = +(new URLSearchParams(location.search).get('ince') || (KAT > 1 ? .75 : 1));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / (b - a));
const E = {
  lin: t => t, in: t => t * t * t, out: t => 1 - (1 - t) ** 3, io: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2,
  sine: t => .5 - .5 * Math.cos(Math.PI * t), out5: t => 1 - (1 - t) ** 5,
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,          // hafif taşma ve oturma
  yay: t => t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(11 * t),   // sönümlü yay
};
// k(t, [[0,0],[.3,-10],[.5,80,'out']]) : anahtar kareler
function k(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) {
    const [a, va] = ks[i - 1], [b, vb, e] = ks[i]; const u = (E[e || 'io'])((t - a) / (b - a));
    return Array.isArray(va) ? va.map((x, j) => lerp(x, vb[j], u)) : lerp(va, vb, u);
  }
  return ks[ks.length - 1][1];
}
function rng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const nz = (t, s = 0) => Math.sin(t * 1.7 + s * 12.9) * .5 + Math.sin(t * 2.9 + s * 7.3) * .3 + Math.sin(t * 5.3 + s * 3.1) * .2;
function mix(a, b, t) {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('');
}
const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;

// ---------- Yol (Path2D) üreticileri ----------
const P = {
  ell(x, y, rx, ry = rx, rot = 0) { const p = new Path2D(); p.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); return p; },
  rect(x, y, w, h, r = 0) { const p = new Path2D(); r ? p.roundRect(x, y, w, h, r) : p.rect(x, y, w, h); return p; },
  poly(pts, close = true) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath(); return p; },
  // Noktalardan geçen yumuşak eğri. Noktanın 3. elemanı 1 ise köşe keskin kalır.
  blob(pts, close = true, T = .5) {
    const p = new Path2D(), n = pts.length, g = i => close ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    p.moveTo(pts[0][0], pts[0][1]);
    for (let i = 0; i < (close ? n : n - 1); i++) {
      const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), s = T / 3 * 2;
      const c1 = b[2] ? b : [b[0] + (c[0] - a[0]) * s / 2, b[1] + (c[1] - a[1]) * s / 2];
      const c2 = c[2] ? c : [c[0] - (d[0] - b[0]) * s / 2, c[1] - (d[1] - b[1]) * s / 2];
      p.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], c[0], c[1]);
    }
    if (close) p.closePath(); return p;
  },
  // Değişken kalınlıklı uzuv: pts omurga, ws yarı kalınlıklar. cap: uçlar yuvarlak mı
  limb(pts, ws, cap = [1, 1]) {
    const N = 22, C = [], n = pts.length;
    for (let i = 0; i <= N; i++) {
      const u = i / N * (n - 1), j = Math.min(n - 2, Math.floor(u)), f = u - j;
      const a = pts[Math.max(0, j - 1)], b = pts[j], c = pts[j + 1], d = pts[Math.min(n - 1, j + 2)];
      const cr = q => { const m1 = (c[q] - a[q]) * .32, m2 = (d[q] - b[q]) * .32, f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * b[q] + (f3 - 2 * f2 + f) * m1 + (-2 * f3 + 3 * f2) * c[q] + (f3 - f2) * m2; };
      C.push([cr(0), cr(1), lerp(ws[j], ws[j + 1], f)]);
    }
    const L = [], R = []; let ang = [];
    C.forEach((c, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(N, i + 1)]; const th = Math.atan2(b[1] - a[1], b[0] - a[0]); ang.push(th); L.push([c[0] + Math.sin(th) * c[2], c[1] - Math.cos(th) * c[2]]); R.push([c[0] - Math.sin(th) * c[2], c[1] + Math.cos(th) * c[2]]); });
    const p = new Path2D(); L.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]));
    if (cap[1]) p.arc(C[N][0], C[N][1], C[N][2], ang[N] - Math.PI / 2, ang[N] + Math.PI / 2);
    R.reverse().forEach(q => p.lineTo(q[0], q[1]));
    if (cap[0]) p.arc(C[0][0], C[0][1], C[0][2], ang[0] + Math.PI / 2, ang[0] + Math.PI * 1.5);
    p.closePath(); return p;
  },
  star(x, y, r, n = 5, k = .5, rot = -Math.PI / 2) { const q = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, R = i % 2 ? r * k : r; q.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); } return P.poly(q); },
  line(pts) { return P.blob(pts, false); },
};

// ---------- Kontur grubu ----------
// Bir karakterin/nesnenin bütün parçaları tek grupta: önce ortak kalın dış kontur, sonra dolgular.
class Grup {
  constructor(o = {}) { this.s = []; this.ow = o.ow ?? 6; this.ink = o.ink || INK; this.isik = o.isik || [-.6, -.8]; this.rim = o.rim; this.karart = o.karart; }
  // o: dolgu, golge (renk), cel (gölge kaydırma px), sep (kendi konturu, yarı kalınlık), cizgi (stroke kalınlığı: yol çizgi olarak), detay(ctx), dis:false (dış kontura katılma)
  ekle(p, o = {}) { this.s.push({ p, ...o }); return this; }
  _yol(c, q, ex, col) { c.strokeStyle = col; c.fillStyle = col; c.lineJoin = c.lineCap = 'round'; c.lineWidth = (q.cizgi || 0) + ex * 2; if (!q.cizgi) c.fill(q.p); if (c.lineWidth > 0) c.stroke(q.p); }
  ciz(c) {
    const D = this.s.filter(q => q.dis !== false);
    if (this.rim) {
      const r = this.rim; c.save(); c.translate(r.dx ?? -4, r.dy ?? -3);
      if (r.parla) { c.shadowColor = r.renk; c.shadowBlur = r.parla; }
      D.forEach(q => this._yol(c, q, this.ow + (r.w ?? 1), r.renk)); this.s.filter(q => q.rimle).forEach(q => this._yol(c, q, 0, r.renk)); c.restore();
    }
    D.forEach(q => this._yol(c, q, this.ow, this.ink));
    this.s.forEach(q => {
      if (q.sep) this._yol(c, q, q.sep, this.ink);
      if (q.cizgi) { this._yol(c, q, 0, q.dolgu); return; }
      if (q.dolgu) {
        c.save(); c.fillStyle = q.golge && q.cel ? q.golge : q.dolgu; c.fill(q.p);
        if ((q.golge && q.cel) || q.detay) {
          c.clip(q.p);
          if (q.golge && q.cel) { c.save(); c.translate(this.isik[0] * q.cel, this.isik[1] * q.cel); c.fillStyle = q.dolgu; c.fill(q.p); c.restore(); }
          if (q.detay) q.detay(c);
        }
        c.restore();
      } else if (q.detay) { c.save(); q.detay(c); c.restore(); }
    });
    return this;
  }
}
const cz = (c, p, col, w = 3) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(p); };
const df = (c, p, col) => { c.fillStyle = col; c.fill(p); };
const kut = (c, p, dolgu, w = 2.5, col = INK) => { df(c, p, dolgu); if (w) cz(c, p, col, w); };
const grad = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const rgrad = (c, x, y, r0, r1, st) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };

// ---------- Kamera ve katmanlar ----------
// kam: {x,y,z,r}. derinlik d: 0 sonsuz uzak, 1 karakter düzlemi, >1 ön plan.
function katman(c, kam, d, fn) {
  c.save(); c.translate(W / 2, H / 2); c.rotate(kam.r || 0);
  const z = 1 + ((kam.z || 1) - 1) * (d < 1 ? .35 + .65 * d : d); c.scale(z, z); c.translate(-(kam.x || 0) * d, -(kam.y || 0) * d);
  fn(c); c.restore();
}
const _cache = new Map();
// Durağan arka plan: bir kez çizilir, istenirse bulanıklaştırılır (alan derinliği), sonra kamerayla kaydırılır.
function arka(c, kam, ad, blur, d, fn, o = {}) {
  const key = ad + '|' + blur, m = o.pay ?? 1.35, cw = Math.round(W * m), ch = Math.round(H * m);
  if (!_cache.has(key)) {
    if (_cache.size > 14) _cache.delete(_cache.keys().next().value);
    const a = new OffscreenCanvas(cw, ch), x = a.getContext('2d'); x.translate(cw / 2, ch / 2); fn(x);
    if (blur) { const b = new OffscreenCanvas(cw, ch), y = b.getContext('2d'); y.filter = `blur(${blur}px)`; y.drawImage(a, 0, 0); if (o.opak !== false) { y.filter = 'none'; y.globalCompositeOperation = 'destination-over'; y.drawImage(a, 0, 0); } _cache.set(key, b); } else _cache.set(key, a);
  }
  katman(c, kam, d, x => x.drawImage(_cache.get(key), -cw / 2, -ch / 2));
}
// Hareketli bulanık katman (ön plan nesneleri, kalabalık)
let _tmp;
function bulanik(c, px, fn) { _tmp ||= new OffscreenCanvas(W, H); const x = _tmp.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); fn(x); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = `blur(${px * KAT}px)`; c.drawImage(_tmp, 0, 0); c.restore(); }
const sarsinti = (t, t0, g = 34, sure = .35) => { const u = t - t0; if (u < 0 || u > sure) return [0, 0]; const a = g * (1 - u / sure) ** 2; return [Math.sin(u * 95) * a, Math.cos(u * 78) * a * .7]; };
