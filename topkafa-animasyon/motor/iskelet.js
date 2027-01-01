// iskelet.js — üç boyutlu iskelet, pozlar, yürüyüş/koşu döngüleri, poz animasyonu.
// Eksenler: x ekran sağı, y aşağı, z izleyiciye doğru. Birim: kahramanda R (kafa yarıçapı), insanda h (kafa yarı yüksekliği).
// yaw>0 ekran sağına döner; 3.14 sırtı dönük. Kamera eğimi (kp>0: yukarıdan bakış) ve mercek (küçük = abartılı perspektif) iskelete uygulanır.
const RY = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]; };
const RX = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0], p[1] * c + p[2] * s, -p[1] * s + p[2] * c]; }; // öne eğilme +
const RZ = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]]; }; // ekran sağına yatma +
const V3 = { top: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], fark: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], kat: (a, k) => [a[0] * k, a[1] * k, a[2] * k], boy: a => Math.hypot(...a), nok: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], bir: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, ara: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), capraz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
const DER = Math.PI / 180;

// govde: kalça->boyun kökü; bel: kalça->bel; sw: omuz eklemi; ua/fa kol; th/sh bacak; el: el boyu; kesitler [yarı en, yarı derinlik]
const ORAN = {
  kahraman: { govde: 1.95, bel: .5, sw: .6, omDus: .34, hw: .27, boyun: .12, kafaY: 1.0, kafaZ: .06, ua: 1.1, fa: 1.02, el: .66, th: 1.2, sh: 1.12, bilekY: .17, kol: [.205, .185, .15, .168, .108], bacak: [.265, .235, .19, .17, .108], kesit: { boyun: [.28, .26], gogus: [.57, .37], bel: [.5, .34], kalca: [.5, .36] }, omK: .2, ayak: .64, U: 1, B: 1 },
  insan: { govde: 4.5, bel: 1.2, sw: 1.38, omDus: .52, hw: .58, boyun: .5, kafaY: .82, kafaZ: .16, ua: 2.55, fa: 2.2, el: 1.42, th: 3.55, sh: 3.35, bilekY: .42, kol: [.52, .46, .36, .42, .25], bacak: [.78, .66, .47, .5, .28], kesit: { boyun: [.42, .42], gogus: [1.3, .82], bel: [.98, .7], kalca: [1.26, .9] }, omK: .42, ayak: 1.35, U: 2.32, B: 2.95 },
  kadin: { govde: 4.3, bel: 1.25, sw: 1.12, omDus: .5, hw: .56, boyun: .55, kafaY: .82, kafaZ: .16, ua: 2.45, fa: 2.1, el: 1.24, th: 3.6, sh: 3.4, bilekY: .4, kol: [.4, .35, .28, .32, .19], bacak: [.76, .62, .42, .44, .23], kesit: { boyun: [.33, .34], gogus: [1.04, .78], bel: [.74, .58], kalca: [1.2, .88] }, omK: .34, ayak: 1.15, U: 2.24, B: 3.0 },
  cocuk: { govde: 2.7, bel: .8, sw: .84, omDus: .36, hw: .4, boyun: .3, kafaY: .88, kafaZ: .12, ua: 1.45, fa: 1.28, el: .92, th: 1.85, sh: 1.7, bilekY: .28, kol: [.34, .3, .25, .27, .18], bacak: [.5, .43, .33, .32, .2], kesit: { boyun: [.3, .3], gogus: [.8, .56], bel: [.72, .52], kalca: [.76, .56] }, omK: .28, ayak: .9, U: 1.32, B: 1.53 },
};

// Poz alanları (hepsi isteğe bağlı): egim öne eğilme, yat yana yatma, don göğüs burulması (rad), legen leğen yatması, kalX kalça kayması,
// SL/SG el hedefi boyun köküne göre [x,y,z] (gövdenin baktığı yöne göre) ya da [x,y] (ekrana göre); dL/dG dirsek yönü;
// AL/AG ayak bileği hedefi kalçaya göre [x,y,z,ayakEğimi°]; eSL/eSG el biçimi; aSL/aSG el açısı eki; mL/mG mutlak el açısı; omL/omG omuz kalkması
const POZ = {
  dur: { kalX: -.1, legen: .09, yat: .05, SL: [-.74, 2.2, .1], SG: [.86, 2.0, .34], AL: [-.2, 2.32, .02], AG: [.42, 2.24, .14], omG: .03 },
  sakin: { kalX: .1, legen: -.08, yat: -.05, egim: .03, SL: [-.8, 2.05, .3], SG: [.76, 2.2, .02], AL: [-.4, 2.24, .16], AG: [.2, 2.32, 0], omL: .03 },
  uzan: { egim: .16, don: .25, yat: .03, kalX: .06, SL: [-.72, 1.75, -.25], SG: [.3, .42, 1.98], eSG: 'acik', AL: [-.3, 2.2, -.35, -18], AG: [.3, 2.22, .4], omG: .06 },
  avuc: { kalX: -.08, legen: .07, yat: .06, egim: -.06, SL: [-1.32, .12, .72], SG: [1.18, -.12, .8], eSL: 'acik', eSG: 'acik', mL: -1.75, mG: -1.32, dL: [-.8, 1, -.3], dG: [.8, 1, -.3], AL: [-.26, 2.32, 0], AG: [.44, 2.24, .1], omL: .1, omG: .14 },
  siper: { egim: -.2, yat: -.1, don: -.2, SL: [-.64, -.14, 1.1], SG: [.94, -.22, 1.0], eSL: 'acik', eSG: 'acik', mL: -1.2, mG: -1.6, dL: [-.9, .8, 0], dG: [.9, .7, 0], AL: [-.5, 2.2, -.35, -15], AG: [.42, 2.2, .3], omL: .16, omG: .2 },
  sarkik: { egim: .24, yat: .06, kalX: -.06, SL: [-.6, 2.08, .5], SG: [.7, 2.02, .62], AL: [-.26, 2.3, 0], AG: [.34, 2.26, .1], omL: -.05, omG: -.05, kafa: { pitch: .22, tilt: .06 } },
  otur: { egim: .1, SL: [-.5, 1.5, .85], SG: [.56, 1.42, .95], AL: [-.3, 1.05, 1.1], AG: [.34, 1.1, 1.2], otur: 1 },
  comel: { egim: .55, don: .15, SL: [-.3, 1.5, 1.05], SG: [.62, 1.2, .9], AL: [-.35, 1.0, -.1, -38], AG: [.4, 1.1, .75], kalY: 1.2 },
  sus: { egim: -.12, yat: .12, legen: -.1, SL: [-1.5, -.35, .45], SG: [1.35, -.72, .3], eSL: 'acik', eSG: 'acik', dL: [-.4, 1, -.2], dG: [.4, 1, -.2], AL: [-.55, 2.1, .1, -20], AG: [.4, 1.7, .5, 15], omL: .14, omG: .2 },
  sari: { kalX: .1, legen: -.09, yat: -.05, egim: -.05, SL: [.46, 1.0, .52], SG: [-.4, 1.16, .66], dL: [-1, .7, .1], dG: [1, .7, .1], eSL: 'bitisik', eSG: 'bitisik', AL: [-.36, 2.24, .16], AG: [.22, 2.32, 0], omL: .05, omG: .05 },
  selam: { kalX: -.1, legen: .1, yat: -.06, SL: [-.76, 2.15, .15], SG: [1.12, -.62, .5], eSG: 'acik', mG: -1.35, dG: [1, .9, -.3], AL: [-.2, 2.32, .02], AG: [.44, 2.24, .14], omG: .16 },
  dusun: { kalX: -.1, legen: .08, egim: .05, SL: [.34, 1.18, .56], SG: [.16, .16, .9], eSL: 'bitisik', eSG: 'gevsek', mG: -1.9, dL: [-1, .8, .1], dG: [.7, 1, .1], AL: [-.2, 2.32, .02], AG: [.42, 2.24, .14], kafa: { tilt: .07 } },
  it: { egim: .5, don: .1, SL: [-.42, .5, 1.75], SG: [.44, .34, 1.85], eSL: 'acik', eSG: 'acik', mL: -1.5, mG: -1.5, AL: [-.3, 2.0, -1.15, -30], AG: [.32, 2.05, .2], omL: .1, omG: .1 },
  gogus: { kalX: -.08, legen: .07, egim: .05, SL: [-.76, 2.1, .22], SG: [.02, .82, .56], eSG: 'bitisik', dG: [1, .8, -.1], AL: [-.2, 2.32, .02], AG: [.42, 2.24, .14] },
};
// Sekiz anahtarlı döngü (temas, çöküş, geçiş, yükseliş ×2), periyodik Catmull-Rom
const _dongu = (A, f) => { const n = A.length, u = ((f % 1) + 1) % 1 * n, i = Math.floor(u), t = u - i, g = j => A[(j + n) % n], ar = Array.isArray(A[0]), h = (a, b, c, d) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); return ar ? A[0].map((_, q) => h(g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q])) : h(g(i - 1), g(i), g(i + 1), g(i + 2)); };
const _KOS = { a: [[1.05, 1.92, 14], [.49, 1.8, 0], [-.07, 1.95, -4], [-.86, 2.0, -42], [-1.18, 1.36, -70], [-1.0, .8, -62], [-.1, .74, -30], [.86, 1.16, 0]], e: [[-.72, 1.3], [-.5, 1.42], [.2, 1.36], [1.0, .72], [1.18, .5], [.98, .7], [.3, 1.26], [-.6, 1.36]], y: [2.1, 1.9, 2.1, 2.36, 2.1, 1.9, 2.1, 2.36], l: [.25, .32, .28, .2, .25, .32, .28, .2] };
const _YUR = { a: [[.72, 2.12, 16], [.4, 2.12, 0], [.02, 2.22, 0], [-.36, 2.24, -8], [-.72, 2.06, -34], [-.56, 1.82, -44], [.06, 1.88, -14], [.6, 2.02, 12]], e: [[-.42, 2.02], [-.3, 2.1], [.06, 2.14], [.4, 2.04], [.62, 1.86], [.5, 1.96], [.12, 2.12], [-.26, 2.08]], y: [2.33, 2.26, 2.38, 2.42, 2.33, 2.26, 2.38, 2.42] };
function kosu(f, g = 1, o = {}) {
  const aL = _dongu(_KOS.a, f), aG = _dongu(_KOS.a, f + .5), eL = _dongu(_KOS.e, f - .02), eG = _dongu(_KOS.e, f + .48), tw = Math.cos(f * TAU);
  return { egim: _dongu(_KOS.l, f) * (o.egim ?? 1), don: -.38 * tw * g, legen: .12 * Math.sin(f * TAU * 1), legenY: .2 * tw * g, yat: -.05 * Math.sin(f * TAU), kalY: _dongu(_KOS.y, f),
    SL: [-.62 + .28 * Math.max(0, eL[0]), eL[1], eL[0] * g], SG: [.62 - .28 * Math.max(0, eG[0]), eG[1], eG[0] * g], eSL: 'yumruk', eSG: 'yumruk', dL: [-.5, .25, -1], dG: [.5, .25, -1],
    AL: [-.2, aL[1], aL[0] * g, aL[2]], AG: [.2, aG[1], aG[0] * g, aG[2]], kafa: { pitch: -.12 + .05 * Math.cos(f * TAU * 2 + .8) } };
}
function yuru(f, g = 1, o = {}) {
  const aL = _dongu(_YUR.a, f), aG = _dongu(_YUR.a, f + .5), eL = _dongu(_YUR.e, f - .04), eG = _dongu(_YUR.e, f + .46), tw = Math.cos(f * TAU);
  return { egim: .07 + (o.egim || 0), don: -.13 * tw * g, legenY: .1 * tw * g, legen: .07 * Math.sin(f * TAU), yat: -.045 * Math.sin(f * TAU), kalX: -.06 * Math.sin(f * TAU), kalY: _dongu(_YUR.y, f), SL: [-.74, eL[1], eL[0] * g], SG: [.74, eG[1], eG[0] * g], AL: [-.17, aL[1], aL[0] * g, aL[2]], AG: [.17, aG[1], aG[0] * g, aG[2]], kafa: { pitch: .02 * Math.cos(f * TAU * 2) } };
}
function pozKar(a, b, t) {
  const o = {}, V = { egim: 0, yat: 0, don: 0, legen: 0, legenY: 0, kalX: 0, omL: 0, omG: 0, aSL: 0, aSG: 0 };
  for (const q of new Set([...Object.keys(a), ...Object.keys(b)])) { let x = a[q] ?? V[q], y = b[q] ?? V[q]; if (q === 'kafa') { x ||= {}; y ||= {}; o.kafa = { pitch: lerp(x.pitch || 0, y.pitch || 0, t), tilt: lerp(x.tilt || 0, y.tilt || 0, t), yaw: lerp(x.yaw || 0, y.yaw || 0, t) }; continue; } if (q === 'kalY' && (x === undefined || y === undefined)) { x ??= 2.49; y ??= 2.49; }
    if (q === 'dL' || q === 'dG') { const d = [q === 'dL' ? -.6 : .6, .5, -.8]; x ??= d; y ??= d; } o[q] = x === undefined ? (t > .5 ? y : undefined) : y === undefined ? (t < .5 ? x : undefined) : Array.isArray(x) && x.length === y.length ? x.map((v, i) => lerp(v, y[i], t)) : Array.isArray(x) && Array.isArray(y) ? [0, 1, 2, 3].slice(0, Math.max(x.length, y.length)).map(i => lerp(x[i] || 0, y[i] || 0, t)) : typeof x === 'number' && typeof y === 'number' ? lerp(x, y, t) : t < .5 ? x : y; }
  return o;
}
// Pozlar arası oyunculuk: [[zaman, poz, geçişSüresi, kuvvet]]. Her geçişte önce ters yöne kısa hazırlık, sonra taşma ve oturma; eller gövdeden, baş ellerden geç gelir.
function oyna(A, sec = {}) {
  const f = (t, gec) => { let z = A[0][1]; z = typeof z === 'function' ? z(t) : z; for (let i = 1; i < A.length; i++) { const [t0, hd, d = .32, kv = 1] = A[i], b = typeof hd === 'function' ? hd(t) : hd; const u = t - t0 - gec; if (u <= -d * .45) break; let w; if (u < 0) w = -.09 * kv * Math.sin((u / (d * .45) + 1) * Math.PI * .5) ** 2; else { const x = u / d; w = x < 1 ? -.09 * kv + (1.09 * kv + 1 - kv + .09 * (kv - 0)) * E.out(x) * 1 : 1; w = x < 1 ? lerp(-.09 * kv, 1 + .07 * kv, E.io(x) * .35 + E.out(x) * .65) : 1 + .07 * kv * Math.exp(-(u - d) * 9) * Math.cos((u - d) * 15); } z = pozKar(z, b, w); } return z; };
  const cok = (v, t) => { let u = -1; for (let i = 1; i < A.length; i++) if (t > A[i][0] + (A[i][2] ?? .32)) u = t - A[i][0] - (A[i][2] ?? .32); if (!v || u < 0 || sec.cok === 0) return v; const w = v.slice(); w[1] += (sec.cok ?? .055) * (1 - Math.exp(-u * 1.6)) * (v[1] < 1.6 ? 1 : .2); return w; }; // jest bitince kol ağırlıkla yavaşça iner
  return t => { const a = f(t, 0), b = f(t, sec.gecikme ?? .05), c = f(t, (sec.gecikme ?? .05) * 1.8); return { ...a, SG: cok(b.SG, t), SL: cok(c.SL, t), omL: b.omL, omG: b.omG, eSL: c.eSL, eSG: b.eSG, mL: c.mL, mG: b.mG, dL: c.dL, dG: b.dG, kafa: b.kafa }; };
}

// Durağan poza can: plan başında yerine oturur (taşmalı), sonra ağırlık öbür bacağa geçer, baş ayrı zamanda döner. Bir şey tutan/gösteren el oynatılmaz.
function canli(z, u, tm) {
  const s = Math.sin(tm * 7.3) > 0 ? 1 : -1, d = u < 0 ? 1 : Math.exp(-u * 3.6) * Math.cos(u * 6), b0 = .62 + .3 * Math.abs(Math.sin(tm * 3.1)), dn = x => E.io(clamp((x - b0) / .6)) - E.io(clamp((x - b0 - 1.5) / .7)), b = dn(u), bk = dn(u + .14), be = dn(u - .1), o = !!z.otur, kf = z.kafa || {};
  const r = { ...z, egim: (z.egim || 0) + .055 * d - .03 * b, yat: (z.yat || 0) + s * (.045 * d + .04 * b), don: (z.don || 0) + s * (.11 * d - .09 * b), kafa: { pitch: (kf.pitch || 0) + .09 * d - .045 * bk, tilt: (kf.tilt || 0) + s * (.05 * d + .075 * bk), yaw: (kf.yaw || 0) + s * (.1 * d - .12 * bk) } };
  if (!o) { r.kalX = (z.kalX || 0) + s * (-.07 * d + .085 * b); r.legen = (z.legen || 0) + s * (.05 * d - .06 * b); }
  for (const [y, i] of [['L', -1], ['G', 1]]) if (!z['eS' + y] || z['eS' + y] === 'gevsek') { const v = z['S' + y] || POZ.dur['S' + y]; if (v.length > 2) r['S' + y] = [v[0] + i * s * .06 * be, v[1] - .05 * d - .07 * be * (i === s ? 1 : .3), v[2] + .14 * d * i * s + .1 * be * (i === s ? 1 : -.5)]; }
  return r;
}

// İki kemikli üç boyutlu ters kinematik
function ik3(a, b, l1, l2, kutup) {
  let v = V3.fark(b, a), d = V3.boy(v); const m = (l1 + l2) * .998, mn = Math.abs(l1 - l2) + .04 * l1; if (d > m) { v = V3.kat(v, m / d); d = m; } if (d < mn) { v = d < .001 ? [0, mn, 0] : V3.kat(v, mn / d); d = mn; } b = V3.top(a, v);
  const n = V3.kat(v, 1 / d), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let p = V3.fark(kutup, V3.kat(n, V3.nok(kutup, n))); if (V3.boy(p) < .02) p = V3.fark([0, 0, -1], V3.kat(n, -n[2])); p = V3.bir(p);
  return [V3.top(a, V3.top(V3.kat(n, x), V3.kat(p, h))), b];
}

function iskelet(o, tip = 'kahraman') {
  const R = o.R, q = { ...ORAN[tip], ...(o.oran || {}) }, t = o.t || 0, tm = o.tohum || 0, pz = d => typeof o.poz === 'function' ? o.poz(t - d) : (o.poz || POZ.dur), z = pz(0), zk = pz(.05), can = o.can ?? 1, U = q.U, B = q.B;
  const nef = Math.sin(t * TAU / 3.3 + tm * 2.1) * can, sal = nz(t * .45, tm + 2) * can, yaw = o.yaw || 0, yb = o.yawG ?? (Math.abs(yaw) > 1.7 ? yaw : yaw * .82), e = (z.egim || 0) + (o.egim || 0) + sal * .012;
  const dik = z.kalY === undefined && !z.otur ? can : 0, ag = Math.sin(t * .85 + tm * 1.7) * dik; // ağırlık bacaktan bacağa geçer; omuzlar leğene ters döner
  const Rp = v => RY(RZ(RX(v, (z.legenX || 0) + e * .25), (z.legen || 0) - .035 * ag), yb + (z.legenY || 0) + .03 * ag), Rb = v => RY(RZ(RX(v, e * .72), (z.yat || 0) * .5 + (z.legen || 0) * .4), yb + (z.don || 0) * .4), Rc = v => RY(RZ(RX(v, e * 1.12), (z.yat || 0) - (z.legen || 0) * .5 + sal * .012 + .022 * ag), yb + (z.don || 0) - .035 * ag);
  const J = {}; J.kal = [((z.kalX || 0) + sal * .025 + .05 * ag) * (B > 1.4 ? B * .8 : 1), 0, 0]; J.kal = RY(J.kal, yb); J.bel = V3.top(J.kal, Rb([0, -q.bel, 0])); const cl = q.govde - q.bel; J.boy = V3.top(J.bel, Rc([0, -cl - .022 * nef * q.govde * .5, 0])); J.gogus = V3.top(J.bel, Rc([0, -cl * .5, 0]));
  for (const [y, s] of [['L', -1], ['G', 1]]) { const v = z['S' + y] || POZ.dur['S' + y], kx = v[0] * s * U - q.sw, ky = v[1] * U - q.omDus, kz = (v.length > 2 ? v[2] : .42) * U, L = Math.hypot(kx, ky, kz) || 1, kalk = clamp((Math.acos(clamp(ky / L, -1, 1)) - .52) / 2.2, 0, 1), one = clamp(kz / (q.ua + q.fa), -.35, 1); J['o' + y] = V3.top(J.bel, Rc([s * (q.sw * (1 + .012 * nef) - .22 * q.kol[0] * Math.abs(one) - .5 * q.kol[0] * kalk * kalk - .35 * q.kol[0] * Math.max(0, -kx / L)), -cl + q.omDus * (1 - (z['om' + y] || 0) * 2.2) - .95 * q.kol[0] * kalk - .02 * nef * q.govde * .5, .02 + .75 * q.kol[0] * one])); J['k' + y] = V3.top(J.kal, Rp([s * q.hw, 0, 0])); }
  const kf = zk.kafa || {}, kyaw = yaw + (kf.yaw || 0) + (o.kafaYaw || 0) + sal * .02, kpit = (o.pitch || 0) + (kf.pitch || 0), kt = (o.tilt || 0) + (kf.tilt || 0) + (z.yat || 0) * .35 + nz(t * .6, tm + 5) * .018 * can;
  const bn = Rc([0, -q.boyun * .6, q.boyun * .2]); J.kafa = V3.top(V3.top(J.boy, V3.top(bn, [0, -q.boyun * .4, 0])), RY(RZ(RX([0, -q.kafaY, q.kafaZ], clamp(kpit * .5 + e * .55, -.7, .9)), kt), kyaw));
  const hed = (v, s, u, taban, y0) => v.length > 2 ? V3.top(taban, RY([v[0] * u, v[1] * u, v[2] * u], y0)) : V3.top(taban, [v[0] * u, v[1] * u, .42 * u]);
  for (const [y, s] of [['L', -1], ['G', 1]]) {
    const v = z['S' + y] || POZ.dur['S' + y]; const wob = 1 * can; let h = hed(v, s, U, J.boy, yb + (z.don || 0) * .5); h = V3.top(h, [(nz(t * .7, tm + s) * .032 + .03 * Math.sin((t - .18) * .85 + tm * 1.7) * dik) * U * wob, (nz(t * .9, tm + s * 3) * .026 - .016 * nef) * U * wob, nz(t * .6, tm + s * 5) * .03 * U * wob]);
    const kut_ = RY(z['d' + y] || [s * .6, .5, -.8], yb + (z.don || 0) * .5); [J['d' + y], J['e' + y]] = ik3(J['o' + y], h, q.ua, q.fa, kut_);
    const w = z['A' + y] || POZ.dur['A' + y], a = w.length > 2 ? RY([w[0] * (B > 1.4 ? B * .85 : 1), w[1] * B, (w[2] || 0) * B], yb) : [w[0] * B, w[1] * B, 0], hiz = z.kalY === undefined && !z.otur ? 0 : 0; a[1] += hiz;
    const dp = RY([s * .16, 0, 1], yb + (z.legenY || 0)); [J['z' + y], J['a' + y]] = ik3(J['k' + y], a, q.th, q.sh, dp);
    const ae = (w[3] || 0) * DER, ay = yb + (z.legenY || 0) * .4 + s * (z.acikAyak ?? .22) * (1 - .6 * Math.min(1, Math.abs(Math.sin(yb)))), ff = RY([0, -Math.sin(ae), Math.cos(ae)], ay), up = RY([0, Math.cos(ae), Math.sin(ae)], ay); J['t' + y] = V3.top(V3.top(J['a' + y], V3.kat(up, q.bilekY * .72)), V3.kat(ff, q.ayak * .76)); J['p' + y] = V3.top(V3.top(J['a' + y], V3.kat(up, q.bilekY * .62)), V3.kat(ff, -q.ayak * .2));
  }
  // kamera eğimi, dönme ve mercek
  const kp = o.kp || 0, D = o.mercek ? o.mercek * q.govde / 1.95 : 22 * q.govde / 1.95, X = {}, Z = {}, K = {}; for (const n in J) { let p = RX(J[n], kp); if (o.yatik) p = RZ(p, o.yatik); const k = D / Math.max(D * .25, D - p[2]); X[n] = [p[0] * k * R, p[1] * k * R]; Z[n] = p[2]; K[n] = k; }
  const an = o.bag || 'bas', yer = o.at || [0, 0]; let ref; if (an === 'bas') ref = X.kafa; else if (an === 'kalca') ref = X.kal; else { let y = -1e9; for (const s of ['tL', 'tG', 'pL', 'pG']) y = Math.max(y, X[s][1]); if (z.kalY !== undefined) { const g = RX([0, z.kalY * B, 0], kp); y = g[1] * R; } ref = [X.kal[0] * .0, y]; }
  const s = { R, q, z, tip, yaw, yb, kyaw, kpit: kpit + e * .12 + kp * .8, te: kt + (o.yatik || 0), e, J, Z, K, nef, zemin: 0 }; for (const n in X) s[n] = [X[n][0] + yer[0] - ref[0], X[n][1] + yer[1] - ref[1]]; s.zemin = yer[1];
  // hız (gecikmeli saç, kıvrım, etek için): bir önceki anın başı
  if (typeof o.poz === 'function' || o.hiz) { const zz = pz(.09), f = x => (x.egim || 0) * 1.4 + (x.yat || 0); s.sal = clamp((f(z) - f(zz)) * 3 + (o.hiz || 0), -1.2, 1.2); } else s.sal = o.hiz || 0;
  if (typeof o.poz === 'function') { const kY = x => x.kalY ?? 0; s.gec = d => { const a = pz(d), b = pz(d + .07); return [clamp((Math.sin(b.don || 0) - Math.sin(a.don || 0)) * 2.2 + ((b.kalX || 0) - (a.kalX || 0)) * 2 + ((b.yat || 0) - (a.yat || 0)) * 2, -.6, .6), clamp((kY(b) - kY(a)) * 1.5, -.35, .35), clamp(((b.egim || 0) - (a.egim || 0)) * 2.4, -.6, .6)]; }; }
  s.gog = s.boy; s.Q = { leg: Rp, bel: Rb, gog: Rc }; s.kt = kt; s.kp2 = clamp(kpit * .9 + e * .35, -1.3, 1.3); return s;
}
