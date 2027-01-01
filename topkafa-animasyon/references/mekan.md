# Mekân, ışık, gök

`setler: { ad(y) { …kur…; return { hazirla: () => {…her karede sıfırla…} }; } }`. `y` bir `Yapi`; renkler `[ışık, gölge]` çifti. Adlandırılan parçaya `S.n.ad` ile erişilir.

## Kuruluş sırası
1. Zemin ve büyük yüzeyler, **dokulu** (`DOK.tas, tugla, tahta, siva, parke, fayans, dama, serit, pano, pencere`).
2. Tekrarlayan kaburga, kiriş, sütun: ufka kaçan ritim. `MK.tunel, MK.sutun, y.serp`.
3. Kenar pervazı, süpürgelik, boru, perçin: ışığı yakalayan ince parçalar. Çıplak kutu bırakma.
4. Hikâyeyi anlatan 3–5 nesne ve ön planda bulanık kalacak bir şey.
5. `MK.moloz`, `y.duman`, `y.huzme`, `y.parilti`.
6. Arka katmanlar (aşağıda): setin arkası hiçbir kamerada tek düz gök kalmasın.

Kapalı odada tavanı, dört duvarı kur ya da görünmeyen duvarı grup yapıp planına göre aç-kapat; yoksa köşede boşluk görünür.

## Yüzeyler
Renge yüzey adı ekle: `yz('metal', ['#8E96C0', '#343A70'])`. Setin varsayılanı `y.yuz = 'boya'`; `DOK.tas/tahta/siva/fayans…` kullanan parça yüzeyini kendisi alır.

| Yüzey | Görünüşü | Nerede |
|---|---|---|
| `metal` | fırçalı, çizikli, çevreyi yansıtır | ray, boru, kapak, pervaz |
| `pas` | mat, lekeli, yer yer metal | eski demir |
| `boya` | boyalı sac; köşede boya dökülür | gövde, dolap, vinç |
| `tas` `siva` `toprak` | mat, pürüzlü, çatlaklı | duvar, zemin, kaya |
| `tahta` | damarlı, yarı mat | masa, kiriş, güverte |
| `deri` `kumas` | gözenekli / dokumalı, ışığı dağıtır | kemer, çanta, perde |
| `seramik` `cam` | parlak, keskin yansıma | fayans, bardak |
| `et` `ten` `sac` `yaprak` | ışığı biraz içinden geçirir | organik, karakter, bitki |

İnce ayar `m` içinde: `olc` doku büyüklüğü (büyük sayı = ince doku), `pur` pürüz 0..1, `met` metallik 0..1, `nor` kabartma, `asn` aşınma. Geniş zeminde desen hareleniyorsa `nor`u düşür, `olc`u artır. Gösterge panosu ve ekranda `asn: 0`.

## Arka katmanlar
Yakından uzağa 2–4 tanesini farklı `z` ile kur; hava perspektifi gerisini yapar.
`MK.sirt(y, { z, h, w, m })` dağ sırtı · `MK.kutle(y, adet, [x0,x1,z0,z1], [hEnAz,hEnÇok], m)` uzak yapılar · `MK.ot / cali / selvi / cam(y, [[x, z, boy, y?], …])` bitki · `MK.pus(y, [[x,y,z,en,boy,alfa], …], renk)` katmanlar arasına pus.
Ön katman kameraya göre konur: `S.onde('boru'|'dal'|'otlar'|'kiris', [sağ, yukarı, ileri], { r, s })`. `ileri` ≈ .9 m; fov 50'de kadraj kenarı ±.75 sağ, ±.42 yukarıdır. Kendi `esya`n da olur. Yüzü kapatmasın.

## Su
`y.su(en, boy, { p:[0,-5,-1500], derin:'#0F4F86', tepe:'#4FB6CE', dalga:.2, olc:.34, hiz:1, yan:.6, uzan:8 })`: çevreyi gerçek zamanlı yansıtır. `dalga` yansımayı bozar, `yan` yansıma gücü, `uzan` yansımanın dikey uzaması (gece ışıkları için 12–16). Bir planda bir su yüksekliği olsun. Yansıyacak bir şey koy: kıyı, tekne, ışıklı pencere.

## Her planda ışık takımı
```js
S.kam({...});
S.isik({ yon:[.95,.35,.15], renk:'#FFE2C0', golge:'#4A3288', gg:.45, m:[0,1,0], r:3 }); // m,r: gölge haritasının merkezi ve yarıçapı
S.gok(GOK.kor);                       // kor, gece, uzay, gunduz, altin, mor, derin
S.sis({ renk:'#C8603A', bas:8, uz:60, guc:.9 });
S.nokta(0, [0,1.4,.3], 2.6, '#FFC26A', .5);   // 4 yerel ışık: lamba, ekran, ateş
S.kenar({ renk:'#FFF2D8', yon:[-1,.5], px:3 });
S.hacim({ guc:.7, renk:'#FFD9A0', yon:.5, toz:1.4, nokta:.8, uz:5 }); // ışık demetleri
S.hava({ bas:18, uz:230, guc:.7 });   // uzaklık pusu
S.cevre({ ust:'#3E2A4E', ufuk:'#FFB878', alt:'#5A3440' }); // metal ve camda yansıyan ortam
S.net([0,1.2,0], 10, 10);             // odak; yakında yüz varsa göze kilitlenir
S.ton({ vin:.65, vr:'#1E1650' });
S.ust(c => FX.toz(c, S.t, { n:40, renk:'#FFE6C0', a:.7, boy:4 }));
```
- `r` ne kadar küçükse gölge o kadar keskin: yakın planda 1,5–2, geniş planda 5–10.
- `gg` gölge parlaklığı: .35 sert gece, .55 yumuşak gündüz.
- `hacim`: demet ancak gölge haritasının içinde ve ışığı kesen bir şey (kapı, parmaklık, kalıp) varsa görünür. `nokta` yerel ışıkların halesidir; yüz patlıyorsa önce onu düşür. Kent gecesinde `S.hacim(null)`.
- `hava` verilmezse gökten ve sisten kendisi hesaplar. Yoğun `S.sis` olan planda gücünü düşür, ikisi üst üste kareyi yıkar.
- Desenli ışık: `S.kalip({ tip:'pencere'|'panjur'|'yaprak'|'bulut'|'delik'|'su'|'parmaklik', olc:.4, yum:.1, guc:.6 })`. Boş duvarı doldurur, demeti dilimler.
- Duvar beneklenirse ışık yüzeye neredeyse paraleldir: `yon`u birkaç derece çevir.
- Işıyan yüzey: `m:{ parla:1 }`. Pencereli cephe: `DOK.pencere(nx, ny, yananOran, tohum, renk, kapali, duvar)` + `kip:'parla'`.
- Işık duvardan geçmesin istersen o parçaya `golgesiz:1` verme; içi boş kubbede ise ver.
- Kesinti, gündüz-gece: iki hâli iki grupta kur, `visible` ile değiştir (05'teki kent).
