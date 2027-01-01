// Şablon: 4 plan. Mekânı, planları ve çapaları kendi konuna göre değiştir.
(() => {
const DUVAR = yz('siva', ['#5A5CB0', '#22246A']), AHSAP = yz('tahta', ['#B8643E', '#4E2240']), PIRINC = yz('metal', ['#FFC24A', '#8A4E2A']); // yz: yüzey + [ışık, gölge]
const isik = (S, o = {}) => { S.isik({ yon: [.95, .4, .2], renk: '#FFE6C4', golge: '#4A3A98', gg: .45, m: [0, 1, 0], r: 3, ...o }); S.gok(GOK.gece); S.hacim({ guc: .8, renk: '#FFDCA0', yon: .5, toz: 1.5, uz: 5 }); S.cevre({ ust: '#2A2C66', ufuk: '#FFD9A0', alt: '#4A2A4E' }); S.kenar({ renk: '#FFF2D8', yon: [1, .5], px: 3 }); S.ton({ vin: .65, vr: '#1E1650' }); S.ust(c => FX.toz(c, S.t, { n: 30, renk: '#FFE6C0', a: .6, boy: 4 })); };
window.FILM = { ad: 'sablon', bitis: 8.5, kadro: { ben: 'A' },
  esya: { bardak(y) { y.sil(0, -.05, 0, .035, .1, yz('seramik', ['#CFE6FF', '#5A78B8']), { r2: .045, kal: .005 }); } },
  setler: { oda(y) {
    y.zemin(8, 8, ['#A06A7E', '#48264E'], { m: { doku: DOK.tahta(8) } });
    y.levha(8, 3.2, DUVAR, { p: [0, 1.6, -3], m: { doku: DOK.siva(3) } }); for (const s of [-1, 1]) y.levha(8, 3.2, DUVAR, { p: [s * 3, 1.6, 0], r: [0, -s * Math.PI / 2, 0], golgesiz: 1, m: { doku: DOK.siva(3) } }); // golgesiz: ışık yan duvarın içinden girebilsin
    y.kutu(0, 3.2, 0, 7, .2, 8, DUVAR, { golgesiz: 1 }); for (let i = -2; i < 3; i++) y.kutu(0, 3.0, i * 1.3, 7, .2, .2, AHSAP); y.kutu(0, 0, -2.96, 6, .16, .08, AHSAP);
    y.kutu(-1.7, 0, -2.95, 1.2, 2.3, .06, '#FFE2A0', { m: { parla: .9 } }); y.kutu(-2.36, 0, -2.9, .12, 2.4, .16, AHSAP); y.kutu(-1.04, 0, -2.9, .12, 2.4, .16, AHSAP); y.kutu(-1.7, 2.3, -2.9, 1.44, .14, .16, AHSAP);
    const K = y.grup({ p: [-2.3, 0, -2.85], ad: 'kapi' }); y.kutu(.6, 0, 0, 1.2, 2.3, .06, ['#8A4E3A', '#34182E'], { ana: K, kal: .012, m: { doku: DOK.tahta(4) } }); y.kure(1.08, 1.05, .06, .045, PIRINC, { ana: K, kal: .006 });
    y.kutu(1.1, .72, -1.2, 1.4, .07, .8, AHSAP, { kal: .012, m: { doku: DOK.tahta(5) } }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) y.kutu(1.1 + a * .62, 0, -1.2 + b * .32, .07, .72, .07, AHSAP);
    y.huzme([-1.7, 1.6, -2.9], [-.4, 0, .6], .5, 1.3, '#FFE2A0', .2); return { hazirla: () => { y.n.kapi.rotation.y = 0; } }; } },
  planlar: [
    { on: 0, ad: 'WS: odada tek başına', set: 'oda', ciz(S, u, t, p) { S.kam({ g: [1.6 - p * .3, .6, 3.4 - p * .3], h: [-.3, 1.3, -1.5], fov: 58, r: -4 }); S.onde('kiris', [0, .47, .9], { r: [0, 0, .05], s: .8 }); S.kalip({ tip: 'pencere', olc: .9, yum: .1, guc: .6 }); isik(S, { yon: [-.6, .5, .4] }); S.kar('ben', { x: 0, z: -.4, yaw: .25, poz: POZ.sakin, ifade: 'bos' }); S.net([0, 1.1, -.4], 6, 10); } },
    { on: '1:kapı-.1', ad: 'OTS: kapı açılır', set: 'oda', ciz(S, u, t, p) { S.kam({ g: [.5, 1.5, 1.3 - p * .1], h: [-1.0, 1.2, -2.9], fov: 52, r: 4 }); isik(S); S.n.kapi.rotation.y = -1.5 * E.io(seg(u, .15, 1.2)); S.kar('ben', { x: 0, z: -.1, yaw: 3.0, poz: POZ.dur }); S.net([-1.7, 1.2, -2.9], 10, 9); } },
    { on: '2-.1', ad: 'CU: göz masaya kayar', set: 'oda', ciz(S, u, t, p) { S.kam({ g: [-.12, 1.17, .85 - p * .08], h: [0, 1.27, -.4], fov: 46, r: -4 }); isik(S); S.kar('ben', { x: 0, z: -.4, yaw: .1, poz: POZ.dur, ifade: 'supheli', bak: [k(u, [[0, -.5], [.6, -.5], [.8, .7]]), .2] }); S.net([0, 1.25, -.2], 12, 10); } },
    { on: '2:sadece-.1', ad: 'ECU: bardağı kavrar', set: 'oda', ciz(S, u, t, p) { S.kam({ g: [1.7 - p * .1, 1.05, -.35], h: [1.0, .86, -1.2], fov: 42, r: 6 }); isik(S, { m: [1, .8, -1.2], r: 1.6 }); const a = E.io(seg(u, .2, .8)), al = u > .8, kal = .1 * E.io(seg(u, .9, 1.5)); const b = S.kar('ben', { x: .72, z: -.62, yaw: 2.7, sabit: 1, poz: { ...POZ.dur, egim: .1 * a, SL: [lerp(-.8, -.35, a), lerp(1.9, .72, a) - kal, lerp(.2, 1.5, a)], eSL: a > .6 ? { kavra: .042 } : 'acik', pL: [1, 0, .1], fL: [.25, .1, 1] } }); S.esya('bardak', al ? b.tut(0, 0) : { p: [.98, .84, -1.0] }); S.net([1, .85, -1.1], 12, 10); S.ust(c => FX.gozKapagi(c, 1 - E.io(seg(t, 7.9, 8.45)), '#0D0820')); } },
  ] };
})();
