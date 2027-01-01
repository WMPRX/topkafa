# sahne.js başvurusu

```js
window.FILM = {
  ad: 'kisa-ad', bitis: '11:son+2',              // saniye ya da çapa
  kadro: { ben: 'A', usta:'KAPTAN' },                 // hazır adlar ve yeni kişi: karakter.md
  esya:  { bardak(y) { … } },                     // elde ya da yerde gezen nesne; yerel sıfır = tutulan nokta
  setler:{ oda(y) { … return { hazirla(){…} }; } },
  planlar:[
    { on: 0, ad:'WS: …', set:'oda', ciz(S, u, t, p, L) { … } },   // u: plan içi sn, t: film sn, p: 0..1, L: plan süresi
    { on: '3:üç-.1', ad:'darbe', duz(c, u, t, p, L) { … } } ] };  // yalnız iki boyutlu, tuval 1920×1080, sıfır sol üst
```
Bütün ölçüler her çözünürlükte 1920×1080 birimdir; gerçek boyu `render.mjs --kalite` belirler (film 1440, denetim kareleri 1080). 1080'in üstünde karakter örgüsü, yüz dokusu ve gölge haritası da incelir. Önizleme: `motor/oynatici.html?k=2` 4K.
Çapa: `'id'`, `'id:kelime'`, `'id:kelime#2'`, `'id:65%'`, `'id:son'`, sonuna `±saniye`. Aynı değeri kodda `FILM.an('6:yıl')` verir. Dosyayı `(() => { … })()` içine al.

## Yapi (y)
`kutu(x,y,z,w,h,d,m)` (y taban) · `sil(x,y,z,r,h,m,{r2})` · `kure(x,y,z,r,m)` · `levha(w,h,m,{p,r})` · `zemin(w,d,m)` · `torna(profil,m)` · `boru(noktalar,r,m)` · `halka(x,y,z,R,r,m)` · `cik(noktalar,derinlik,m)` · `kaya(x,y,z,r,m)` · `koy(geometri,m,{p,r,s})` · `serp(geometri,m,[{p,r,s,c}])` çoğaltma · `icYuz(geometri,m)` içten görünen kabuk · `grup({p,r,ana,ad})` · `saydam`, `parilti(p,r,renk,a)`, `huzme(a,b,r1,r2,renk,a)`, `duman(p,r,renk)` · `su(en,boy,o)` yansıtan su. `y.yuz = 'boya'` setin varsayılan yüzeyi.

Seçenekler: `ad`, `ana` (üst grup), `kal` (dış hat kalınlığı, m; 0 = yok), `golgesiz`, `m:{ doku, dokuK:[tekrarX,tekrarY,0,0], kip:'carp'|'parla'|'cikartma', parla, spek, duz, ciz, cift, yan, yuz, olc, pur, met, nor, asn }` (son altısı yüzey: `references/mekan.md`). Bir parçayı gizleyeceksen **grubunu** gizle; tek mesh gizlenince dış hattı kalır.

## Sahne (S)
`S.kar(ad,o)` karakter (döner: `nokta('boy'|'kafa'|'eL'|'dG'|…)`, `avuc(el,x,y,z)`, `tut(el,h)`) · `S.yakala(ad,o,el,nokta,eksen,r)` eli bir kola ya da sapa kapatır · `S.esya(ad,{tur,p,r,q,s})` · `S.surus(ad,[{x,z,yaw}])` aynı pozdan kopyalar · `S.n.ad` set parçası · `S.kam` · `S.isik` · `S.golge({m,r,uz})` ya da `null` · `S.sek` alttan yansıma · `S.kenar` · `S.nokta(0..3,…)` · `S.sis` · `S.gok` · `S.net` · `S.mercek({ f, goz:0, kapali:1 })` · `S.hacim` · `S.hava` · `S.cevre` · `S.kalip` · `S.onde(ad,[sağ,yukarı,ileri],o)` · `S.ton` · `S.ust(c=>…)` 2B katman (sıfır = kare ortası) · `S.ekr([x,y,z])` dünyadan ekrana · `S.t`.

`S.kar` ek alanları: `tur` (aynı kadro tipinden ikinci kişi), `kafasiz:1`, `can` (nefes/salınım 0..1), `kafaYaw`, `rG/rL` ön kol dönmesi.

## Efekt (FX) — hepsi `S.ust` ya da `duz` içinde
`hizCizgi(c,x,y,{t,n,ic,renk})` · `yatayHiz(c,{t,n,renkler})` · `darbe(c,x,y,{zemin,mur})` tam kare, ≤0,1 sn · `parca(c,sure,{x,y,n,v,boy,g,renkler})` · `toz(c,t,{n,renk,a,boy,vx,vy})` · `duman` · `parilti` · `huzme` · `damar` · `halka` · `flas(c,a,renk)` · `gozKapagi(c,0..1,renk)` · `yazi(c,metin,x,y,boy,renk,{kontur,kw,r})` · `vinyet`.

## Yardımcılar
`lerp, clamp, seg(u,a,b)` (0..1) · `E.io, E.in, E.out, E.back, E.sine` · `k(t,[[t,değer],…])` · `nz(t,tohum)` gürültü · `rng(tohum)` · `sarsinti(u,an,güç,süre)` · `V(x,y,z)` · `tup(noktalar,yarıçap)` + `agGeo` organik tüp · `doku(ad,w,h,çiz)` özel doku · `agizAc(FILM,'3',t)` konuşan ağız.

Kare **yalnız zamana** bağlı olmalı: `Math.random`, `Date` ve kareler arası biriken durum yok; plan parçaları ayrı işlenir.
