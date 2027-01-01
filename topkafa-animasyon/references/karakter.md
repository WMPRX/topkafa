# Karakter ve hareket

## Kahramanlar (`kadro: { ben: 'A' }`)
Birim R = kafa yarıçapı (0,235 m). Boy 6,7 R, kafa boyun %30'u.
- **A**: kel, tek kıvrım; yırtık yakalı sarı gömlek, göğüste ve kollarda altın damar, pembe bileklik, lacivert yırtık pantolon, çıplak ayak.
- **B**: gür koyu lüle saç, hardal atlet, üst kolda iki altın halka, lacivert kısa pantolon.

Yüz yalnız göz, kaş, ağızdır; burun ve kulak yok. Mizah **ifadesizlikten** gelir: `bos` ve `supheli` en çok kullanılanlardır, büyük tepkiler nadirdir.

## Kendi kahramanın
`kadro` içine nesne yaz: `{ tip:'kahraman', kivrim:0, sac:1, sacR:['#8A3A2A','#3E1424'], giysi:[{ renk:['#4AA0C8','#1E3E7E'], alt:-.3, kol:.85, yaka:'v', bol:.8 }], pantolon:{ renk:['#3A3A4A','#1A1A26'], boy:1 } }`. Yayınlanacak işte kıvrımı ve sarı-altın birleşimini değiştir.

## İnsanlar
`{ tip:'insan'|'kadin'|'cocuk', ten:[açık,gölge], sac:[…], sacTip, sakal:1, biyik:1, goz, dudak, giysi:[…], pantolon:{renk,boy}, ayak:{renk,boy}, etek }`
- `sacTip`: kisa, dagin, geri, topuz, orgu, uzun, kel, yasli, kivircik, ortu.
- `giysi`: `renk`, `alt` (eteğin bittiği yer; −.2 bel, −1 diz üstü), `kol` (0 kolsuz, 1 dirsek, 1.9 bilek), `bol`, `yaka` (u, v, dik, acik), `kalin`, `kemer`. Katman için diziye ekle.

## Poz
`S.kar(ad, { x, y, z, yaw, pitch, tilt, poz, ifade, bak:[x,y], agiz })`; yaw 0 kameraya, 3.14 sırtı dönük, artı = ekranın sağı. `bak` değerleri −1…1 arası: x artı = ekranın sağı, y artı = aşağı (el ve parmak yönleriyle aynı).
Hazır: dur, sakin, uzan, avuc, siper, sarkik, otur, comel, sus, sari, selam, dusun, it, gogus; döngüler `yuru(t*1.1)`, `kosu(t*1.7)`.

Kendi pozun, hazır bir pozun üstüne: `{ ...POZ.dur, SG:[.3,.4,1.9], eSG:'acik' }`
- `SL/SG` el hedefi, boyun köküne göre `[x, y (aşağı +), z (ileri)]`, birim R (insanda gövdeye göre ölçeklenir). G = kameraya bakarken ekranın sağındaki el. Kol boyu 2,1 R; daha uzağı isteme.
- `dL/dG` dirseğin yönü (y + = aşağı; genelde `[±.7, 1, 0]`). `pL/pG` avucun yönü, `fL/fG` parmakların yönü (bunlarda da y + = aşağı: avuç yukarı baksın diye `pL:[0,-1,.1]`).
- `eSL/eSG`: gevsek, acik, bitisik, yumruk, tut, genis, isaret, cimdik, pence, yasla; **nesne tutan el için `{ kavra: r }` ya da `{ kistir: r }`** (aşağıda "Nesne tutma").
- `egim` öne, `yat` yana, `don` göğüs burulması, `kalX`+`legen` ağırlık, `omL/omG` omuz kalkması, `AL/AG` ayaklar.

İfadeler: notr, bos, supheli, sert, endise, uzgun, gulum, kapali, mutlu, bagir, merak, yutkun, saskin, korku.

## İnsan gibi hareket
1. **Asla tek poz.** `poz: oyna([[0, A], [.4, B, .3], [.9, C, .5]]), t: u`. Hazırlık, taşma, elin ve başın gecikmesi, jest sonrası kolun yavaşça inmesi kendiliğinden gelir.
2. Güçlü hareket üç anahtar ister: *geri çekil → omuz öne geçer → el gelir → kol gövdenin önünden aşağı süzülür*. Fırlatma: gövde `don` .9 → .15 → −.7 → −.85.
3. Çekme ve taşıma: gövde yükün **tersine** eğilir (`egim`), çekilenin omzu öne gelir, dirsek tam açılmaz.
4. Temas eden iki karakterde önce hedefi kur, elini oku, sonra ötekini ona göre çöz:
```js
const f = S.kar('fir', {...}), h = f.nokta('dG');                       // tutulacak nokta (dünya)
const ek = f.nokta('dG').sub(f.nokta('eG'));                              // kolun ekseni
S.yakala('ben', { ...b, sabit:1, poz: { ...P, SG:[x,y,z] } }, 1, h, ek, .052);  // eli çevirir, yaklaştırır, kolun çevresine kapatır (r = .052 m)
```
   `SG` yalnız başlangıç tahminidir. El kola değmeden önceki karelerde sıradan `S.kar` kullan.
5. Eldeki nesne: aşağıdaki "Nesne tutma". Avuçta duran nesne (tabak, mikrop) için `k.avuc(1, .5, -.12)`: `avuc(el, parmak boyunca, avuç dışı +, başparmak yanı +)`; el 0 = L, 1 = G.
6. Göz önce, baş sonra, gövde en son döner. `bak` değerini `k(u,[[0,.5],[.5,-.4]])` ile oynat.
7. **Kısa planda da oynat.** Sabit yazılan her poza motor kendiliğinden can katar: plan başında oturma, ~0,6–0,9 sn sonra ağırlığın öbür bacağa geçmesi, başın ayrı dönmesi. 1,3 sn'den kısa planda bu ikinci hareket yetişmez; orada `oyna` ile en az üç anahtar yaz (.0 hazırlık, ~.1 tepki, ~.65 sönme).
8. El bir şeye **değiyorsa** (düğme, bardak, başka karakter) karaktere `sabit: 1` ver; yoksa can hareketi eli kaydırır. Karakteri tümüyle durdurmak yerine nefesi `can: .3` ile kıs.
9. Karakter "kıpırdamadan" duruyorsa bile rüzgâr, sarsıntı, tekne onu iter: `poz: x => ({ ...POZ.sari, yat: -.05 - .13*(.5+.5*nz(x*2.2,6)) })`.
10. Uzun saç `poz` bir **fonksiyon** ise gövdenin arkasından gecikerek savrulur; koşuda `poz: x => kosu(x*1.7)` yaz.

## Nesne tutma
Nesneyi elin yakınına koyup hazır el şekli seçmek **bozuk kavrama** verir (bardak havada kalır, parmak içinden geçer). Parmakları nesnenin yarıçapına göre motora kapattır, nesneyi de elden al:
```js
const CAY = { kavra: [.044, .037, .031, .031] };   // işaret, orta, yüzük, serçe hizasındaki yarıçap (m); düz silindirde tek sayı
const b = S.kar('ben', { ...BEN, poz: { ...POZ.dur, SG:[.98,.3,1.1], eSG: CAY, pG:[-1,0,.15], fG:[-.25,.12,1], dG:[1,.9,-.2] } });
S.esya('bardak', { ...b.tut(1, .088), s: 1.35 });  // tut(el, kavrama yüksekliği m, ters) → { p, q }; nesnenin +y'si baş parmak yönüne bakar
```
| Nesne | El | Yön |
|---|---|---|
| bardak, şişe, ahize | `{ kavra: r }` | avuç orta hatta (`p:[-1,0,.1]`), parmaklar ileri (`f:[-.25,.1,1]`): baş parmak üstte, nesne dik durur |
| yudum | aynı | el ağız hizasına çıkar (`SG:[.5,-.33,1.12]`), `f`nin y'si −.5'e iner: bardak yüze eğilir; kafa `pitch` −.12 |
| çatal, kalem, ince sap | `{ kavra: .008 }` | yassı nesneyi `rq:[0,1.3,0]` ile kameraya çevir |
| fener, kova, çanta kulpu | `{ kavra: .012 }` | avuç aşağı (`p:[0,1,.15]`), nesneyi `tut(el).p` noktasından sarkıt |
| yüksük, tohum, hap | `{ kistir: r }` | baş ve işaret parmağı ucu; yükseklik küçük tutulur ki nesne parmağın üstünde görünsün |
| ekmek, tepsi, kitap (iki el) | özel: `{ p:[[.3,.3,.2],[.28,.3,.2],[.3,.32,.2],[.34,.36,.22]], b:[.1,.2,.1,1.5], a:.9 }` | parmaklar önde içe (`fL:[1,-.15,.15]`), avuç gövdeye (`pL:[.25,0,-1]`); nesne iki `avuc(el,.75,-.66)` ortasında |
| tabak (altından) | `acik` | avuç yukarı (`p:[0,-1,.12]`), nesne `avuc(0,.6,.02)` üstünde |
| başkasının kolu | `S.yakala` | yukarıda 4 |

`r` nesnenin **ölçeklenmiş** yarıçapıdır. Her tutuşu `--kareler` ile yakından aç: parmaklar ön yüzü sarıyor, baş parmak karşıda, nesne ne havada ne elin içinde.
