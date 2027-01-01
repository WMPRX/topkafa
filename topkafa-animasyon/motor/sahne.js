// sahne.js — zaman çizelgesi. Plan: {on:'satirId[:kelime|:%|+sn]', set:'mekan', ciz(S, u, t, p, L)} üç boyutlu; {duz(c, u, t, p, L)} yalnız iki boyutlu ek kare. u: plan başından sn, p: 0..1, t: film sn, L: plan süresi.
const katla = s => s.toLocaleLowerCase('tr').normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '');
function kur(F, ses) {
  const S1 = {}; let son = 0; (ses?.satirlar || []).forEach(l => { S1[l.id] = l; son = Math.max(son, l.bit); }); F.ses = ses;
  const an = q => { if (typeof q === 'number') return q; let ek = 0; const m = q.match(/^(.*?)([+-]\d*\.?\d+)$/); if (m) { q = m[1]; ek = +m[2]; } const [id, w] = q.split(':'), l = S1[id]; if (!l) throw Error('satır yok: ' + id); if (!w) return l.bas + ek; if (w === 'son') return l.bit + ek; if (w.endsWith('%')) return lerp(l.bas, l.bit, parseFloat(w) / 100) + ek; const [kel, n] = w.split('#'), b = l.kelimeler.filter(x => katla(x[0]).startsWith(katla(kel))); if (!b[(n || 1) - 1]) throw Error(`kelime yok: ${q} -> ${l.metin}`); return b[(n || 1) - 1][1] + ek; };
  F.an = an; F.planlar.forEach((p, i) => { p.bas = i ? an(p.on) : 0; }); F.sure = F.bitis !== undefined ? an(F.bitis) : son + 1.5;
  F.planlar.forEach((p, i) => { p.bit = i + 1 < F.planlar.length ? F.planlar[i + 1].bas : F.sure; if (p.bit - p.bas < .06) throw Error(`plan ${i} (${p.on}) süresi ${(p.bit - p.bas).toFixed(2)} sn`); });
}
// Bir satırın o andaki konuşma açıklığı (ağız oynatma) 0..1
function agizAc(F, id, t) { const l = (F.ses?.satirlar || []).find(x => x.id === id); if (!l || t < l.bas || t > l.bit) return 0; const w = l.kelimeler.find(x => t >= x[1] && t <= x[2]); return w ? .35 + .5 * Math.abs(Math.sin((t - w[1]) * 21)) : 0; }
function cizKare(c, F, t) {
  const p = F.planlar.find(q => t >= q.bas && t < q.bit) || F.planlar[F.planlar.length - 1], u = t - p.bas;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.shadowBlur = 0; c.fillStyle = '#0B0820'; c.fillRect(0, 0, W, H);
  c.save(); if (p.duz) p.duz(c, u, t, clamp(u / (p.bit - p.bas)), p.bit - p.bas); else { S.t = t; S.basla(F, p); p.ciz(S, u, t, clamp(u / (p.bit - p.bas)), p.bit - p.bas); S.bitir(c); if (p.son) p.son(S); } c.restore();
}
// Plan içi ekran uzayı (efektler kameradan bağımsız)
function ekran(c, fn) { c.save(); c.setTransform(1, 0, 0, 1, W / 2, H / 2); fn(c); c.restore(); }
