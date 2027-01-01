// uctel.js — Üç Tel: baş kahraman (kadro 'A'). Kel kafa, küçük kulaklar, ifadeyi izleyen üç tel saç, yeşil tişört, mor pantolon, iki iş botu.
const UT = { ten: ['#F4E6D6', '#9C83A0'], tisort: ['#2FB59C', '#1B4A6C'], yaka: ['#1E8C86', '#163A5C'], krem: ['#FBEBC8', '#A88AA0'], pantolon: ['#54407A', '#231A44'], paca: ['#6A5494', '#2C2156'], bot: ['#C98A2E', '#5E2E2A'], taban: ['#3A2230', '#160A18'], sac: ['#3A3160', '#15112C'] };
// Saç duruşları: her telin kökten sonraki noktaları (sol, orta, sağ); birim kafa yarıçapı
const SAC_BICIM = {
  bos: [[[-.2, .2, .05], [-.34, .36, .05], [-.52, .36, .05]], [[.03, .24, -.06], [-.02, .46, -.05], [.06, .64, -.04]], [[.21, .19, .04], [.35, .33, .04], [.5, .3, .04]]],
  mutlu: [[[-.22, .22, .05], [-.35, .42, .05], [-.5, .57, .05], [-.67, .58, .05], [-.74, .46, .05], [-.66, .39, .05]], [[-.02, .28, -.06], [.04, .54, -.05], [.0, .76, -.04], [.1, .88, -.04], [.2, .8, -.04], [.14, .7, -.04]], [[.23, .22, .04], [.36, .42, .04], [.51, .56, .04], [.68, .56, .04], [.75, .44, .04], [.67, .37, .04]]],
  uzgun: [[[-.24, .13, .06], [-.46, .1, .08], [-.66, -.08, .1], [-.74, -.3, .12]], [[.0, .18, .02], [-.06, .24, .2], [-.14, .14, .42], [-.18, -.04, .6]], [[.27, .12, .05], [.48, .08, .08], [.68, -.1, .1], [.77, -.32, .12]]],
  saskin: [[[-.24, .28, .05], [-.33, .56, .05], [-.41, .82, .05]], [[.01, .3, -.06], [.01, .62, -.06], [.01, .95, -.06]], [[.25, .28, .04], [.34, .56, .04], [.42, .82, .04]]],
  sert: [[[-.3, .17, .05], [-.24, .3, .05], [-.46, .4, .05], [-.4, .52, .05], [-.6, .66, .05]], [[-.09, .2, -.06], [.09, .36, -.06], [-.08, .5, -.06], [.08, .66, -.06], [.0, .84, -.06]], [[.31, .17, .04], [.25, .3, .04], [.47, .4, .04], [.41, .52, .04], [.61, .66, .04]]],
  supheli: [[[-.21, .16, .05], [-.38, .26, .05], [-.56, .2, .05]], [[.02, .24, -.06], [.0, .46, -.05], [.12, .62, -.04], [.27, .58, -.04], [.27, .44, -.04], [.17, .42, -.04]], [[.23, .15, .04], [.38, .22, .04], [.54, .14, .04]]],
  kosu: [[[-.15, .22, -.14], [-.17, .36, -.36], [-.18, .4, -.62]], [[.01, .28, -.2], [.01, .46, -.46], [.01, .48, -.76]], [[.17, .22, -.14], [.19, .36, -.36], [.2, .4, -.62]]] };
const SAC_KOK = [[-.15, .05], [.01, -.06], [.16, .04]];
// ifade -> saç: ad ya da [ad, ad, oran]
const SAC_IFADE = { notr: 'bos', bos: 'bos', kapali: 'bos', supheli: 'supheli', merak: 'supheli', gulum: 'mutlu', mutlu: 'mutlu', uzgun: 'uzgun', endise: ['bos', 'uzgun', .6], sert: 'sert', bagir: 'sert', saskin: 'saskin', korku: 'saskin', dalga: ['bos', 'saskin', .7], yutkun: ['bos', 'saskin', .35] };
// saç biçimleri arasında yaylanarak geçer; Üç Tel ve Bulut ortak kullanır. bicim(ad) → { p, n } (bütün biçimler aynı örgü), kay(x,y,z,i) salınım
function sacGecis() {
  const coz = s => typeof s === 'string' ? { [s]: 1 } : { [s[0]]: 1 - s[2], [s[1]]: s[2] + (s[0] === s[1] ? 1 - s[2] : 0) };
  let hedef = null, es = null, sim = null, t0 = 0, tS = 0, pl = null;
  return (G, bicim, o, t, kay) => {
    const s = o.sac || SAC_IFADE[typeof o.ifade === 'object' ? o.ifade.temel : o.ifade || 'notr'] || 'bos', an = JSON.stringify(s), ard = o.pl === pl && t >= tS && t - tS < .1;
    if (!ard) { es = sim = coz(s); t0 = -9; } else if (an !== hedef && typeof s === 'string') { es = sim; t0 = t; } hedef = an; tS = t; pl = o.pl;
    // geçiş: hedefi biraz aşıp yerine oturur
    const d = t - t0, q = d > .7 ? 1 : 1 - Math.exp(-9 * d) * Math.cos(15 * d), H = coz(s); sim = {}; for (const a in es) sim[a] = es[a] * (1 - q); for (const a in H) sim[a] = (sim[a] || 0) + H[a] * q;
    const A = Object.entries(sim).filter(x => Math.abs(x[1]) > .002).map(([a, w]) => [bicim(a), w]), P = G.position.array, Q = G.normal.array, N = P.length / 3;
    for (let i = 0; i < N; i++) { const j = i * 3; let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; for (const [B, w] of A) { x += B.p[j] * w; y += B.p[j + 1] * w; z += B.p[j + 2] * w; a += B.n[j] * w; b += B.n[j + 1] * w; c += B.n[j + 2] * w; } const l = Math.hypot(a, b, c) || 1, v = kay(x, y, z, i); P[j] = v[0]; P[j + 1] = v[1]; P[j + 2] = v[2]; Q[j] = a / l; Q[j + 1] = b / l; Q[j + 2] = c / l; }
    G.position.needsUpdate = G.normal.needsUpdate = true;
  };
}
function ucTelSac(K, k) {
  const dar = k.sp.sacSinir, kv = new THREE.Group(); kv.position.set(0, .97, 0); K.g.add(kv);
  // kask gibi dar yerde teller kısalır, cama değen uç cam boyunca yana yatar
  const sigdir = ([x, y, z], i, sinir) => { if (!sinir) return [x, y, z]; const [a0, c0] = SAC_KOK[i]; x = a0 + (x - a0) * .55; y *= .5; z = c0 + (z - c0) * .55; const Y = y + .97, r = Math.hypot(x, Y, z); if (r <= sinir) return [x, y, z]; const yon = Math.sign(SAC_KOK[i][0]), a = Math.atan2(x, Y) + yon * (r - sinir) / sinir, R = Math.sqrt(Math.max(.01, sinir * sinir - z * z)); return [Math.sin(a) * R, Math.cos(a) * R - .97, z]; };
  const ag = {}, bicim = (ad, sinir) => ag[ad + (sinir || '')] ||= agBirles(SAC_BICIM[ad].map((P, i) => { const [x, z] = SAC_KOK[i], y = Math.sqrt(1 - x * x - z * z) - .97; return tup([[x * .96, y - .07, z], [x, y + .03, z], ...P.map(p => sigdir(p, i, sinir))], t => .034 * (1 - .8 * t ** 1.5), { n: 60, m: 10 }); }));
  const T = bicim('bos'), me = K.ag({ ...T, p: T.p.slice(), n: T.n.slice() }, CEL.mal(k.sp.sacR || UT.sac, { ciz: 0, yuz: 'sac' }), .017, { ana: kv }), G = me.geometry.attributes, N = T.p.length / 3; G.position.setUsage(THREE.DynamicDrawUsage); G.normal.setUsage(THREE.DynamicDrawUsage);
  const g = sacGecis();
  return (sal, t, o) => { const sinir = o.kasksiz ? 0 : dar, sg = (sinir ? .25 : 1) * (clamp(-sal * .5, -.5, .5) + nz(t * 1.1, 3) * .05); g(G, a => bicim(a, sinir), o, t, (x, y, z) => { const h = Math.max(0, y) / .9; return [x - sg * h * h * .8, y, z]; }); };
}
function ucTelKafa(K, k) {
  const ten = CEL.mal(k.sp.ten, { ciz: 0, yuz: 'ten', nor: .07, nyum: .4 });
  for (const s of [-1, 1]) { const f = p => { const x = p[0] * s, y = p[1], z = p[2]; const d = S3.ell(x - 1.0, y + .04, z + .06, .15, .2, .11); return S3.smax(d, -S3.ell(x - 1.09, y + .03, z - .05, .075, .11, .07), .04); }; K.ag(yuzeyAg(f, s > 0 ? [.7, -.4, -.35] : [-1.3, -.4, -.35], s > 0 ? [1.3, .35, .3] : [-.7, .35, .3], .03), ten, .036); }
  K.sac = ucTelSac(K, k); K.sac.bicim = 1;
}
// ucTel() ana kılık. Başka kılık: ucTel({ giysi:[…], pantolon:{…}, ayak:{…} }) — kafa ve saç kalır, verilen parçanın aksesuarı kalkar.
const ucTel = (o = {}) => { const D = KADRO; return { tip: 'kahraman', boy: .232 * D.OLC, oran: D.beden.KAHR, ten: UT.ten, kafaEk: (K, k) => { ucTelKafa(K, k); K.g.scale.setScalar(.84); },
  giysi: [{ renk: UT.tisort, alt: -.47, kol: .7, koluc: .1, yaka: 'yuvarlak', bol: .55, kalin: .05, etek: .5, serbest: 3, kivrim: 0 }], pantolon: { renk: UT.pantolon, boy: .86, uc: .03, kalin: .055 }, ayak: { renk: UT.bot, boy: .34, taban: UT.taban }, ...o,
  ek: k => { if (!o.giysi) { const f = k.sp.giysi[0].f; if (!o.pantolon) k.kirp(4, 6, [p => p[1] > (Math.abs(p[0]) < .26 ? -.16 : -.34) ? -1 : 1]); k.kirp(0, 2, [f, p => p[1] > -1.1 && p[1] < 1.5 && (p[1] < .1 || k.govdeA(p, k.TK) < .1) ? -1 : 1]); D.kabuk(k, f, p => Math.abs(Math.abs(p[1] - 1.12) - .075) - .028, UT.krem, { e: .008, lo: [-.72, .9, -.7], hi: [.72, 1.34, .7], h: .024, kontur: 0 }); D.yakaH(k, UT.yaka, { r0: .04 }); } if (!o.pantolon) D.paca(k, .84, UT.paca, .07); if (o.ek) o.ek(k); } }; };
TIPLER.A = ucTel;
