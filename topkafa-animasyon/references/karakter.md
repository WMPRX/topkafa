# Karakter ve hareket

## Kadro (`kadro: { ben: 'A', usta: 'KAPTAN' }`)

| Ad | Kim | Ayırt eden | Baş merkezi (m) |
|---|---|---|---|
| `A` | **Üç Tel**, baş kahraman | kel krem kafa, üç tel saç, çift krem şeritli yeşil tişört, kıvrık paça mor pantolon, sarı iş botu | 1,36 |
| `B` | **Bulut**, ikinci kahraman | koyu kestane tutam saç, kırmızı biyeli lacivert ceket, kırmızı spor ayakkabı | 1,36 |
| `KAPTAN` | denizci | ak sakal, kasket, uzun lacivert palto | 1,54 |
| `GENC` | genç kız | küt kâkül, kızıl tutam, boyunda kulaklık, turuncu kazak | 1,39 |
| `OTIS` | 1854 mucidi | silindir şapka, bordo redingot, hardal yelek | 1,59 |
| `FIRINCI` | Pompeii fırıncısı | kıvırcık saç, kısa sakal, kiremit önlük | 1,52 |
| `KAZICI` | 1862 kazıcısı | fötr şapka, pos bıyık, yeşil yelek, çizme | 1,59 |
| `GOKBILIMCI` | bilim insanı | geriye taralı gümüş saç, yuvarlak gözlük, petrol yeşili palto | 1,52 |
| `HALK1`…`HALK5` | Antik Çağ halkı | topuzlu kadın · kıvırcık genç · geniş omuzlu usta · uzun saçlı kadın · başlıklı dede | 1,42–1,54 |

Görünüşleri `gorseller/` içinde, kodları `motor/uctel.js` ve `motor/kadro.js`. Baş kahraman kullanıcı başka karakter istemedikçe Üç Tel'dir. İki kahramanın yüzü yalnız göz, kaş, ağızdır, burnu yoktur; yan kadroda burun, çene ve badem göz vardır. Bu fark bilerek konuldu: izleyici kahramanı kalabalıkta hemen bulur.

Mizah **ifadesizlikten** gelir: `bos` ve `supheli` en çok kullanılanlardır, büyük tepkiler nadirdir. Karakterler yetişkindir: iri göz, yanak pembesi, zıplayan sevinç yazma.

Renk değişikliği: `usta: TIPLER.KAPTAN({ pantolon: {…} })`. `giysi` verilirse o kişinin düğme, yaka gibi ekleri kalkar.

Uzunluk birimi **U**: el hedefleri (`SL/SG`) bununla ölçülür. Kahramanlarda 0,24 m, yetişkin yan kadroda 0,26 m; aynı poz herkese uyar.

### Üç tel saç
Saç ifadeyi kendiliğinden izler, ifade değişince yaylanarak yeni duruşuna geçer.

| Duruş | İfade |
|---|---|
| `bos`: kendi hâlinde | notr, bos, kapali |
| `mutlu`: uçları kıvrılır | gulum, mutlu |
| `supheli`: ortadaki soru işareti | supheli, merak |
| `uzgun`: aşağı sarkar | uzgun, endise (yarı yarıya) |
| `saskin`: dimdik | saskin, korku; dalga ve yutkun (kısmen) |
| `sert`: zikzak | sert, bagir |
| `kosu`: geriye yatar | yalnız elle |

Elle: `S.kar('ben', { sac: 'kosu', … })` ya da karışım `sac: ['bos', 'saskin', q]`. Koşuda ve rüzgârda `kosu` yaz.
Saç kafanın 0,1–0,18 m üstüne çıkar. Yakın planda kadraja al: 1,1–1,2 m uzaktan `h` y 1,30–1,36, `fov` 44–50. Yan kadroda `h`'yi tablodaki baş merkezine göre yükselt.

Bulut'un saçı da aynı adları izler: öfkede kalkar, şaşkınlıkta açılır, üzüntüde yüze düşer.

### Başka kılık
`kadro: { ben: ucTel({ giysi:[…], pantolon:{…}, ayak:{…} }) }`: kafa, kulak ve saç kalır. `giysi` verilirse göğüs şeridi ve yaka, `pantolon` verilirse kıvrık paça kalkar. Kask takacaksa `sacSinir: 1.24` ekle (teller camın içine sığar), kaskı çıkardığı planda `S.kar('ben', { kasksiz: 1, … })`. Örnek: `ornekler/03-mars`.

## Yeni yan kişi
`KADRO.olgun(kafa, kişi)`; hazır beden ve parçalar `KADRO` içindedir. Boyu film ölçüsünde yaz (`boy` .19–.21).
```js
const D = KADRO, SAC = ['#4A2E2A','#1C0E18'], KZK = ['#3E7A8A','#1A2A50'];          // [ışık, gölge]
const USTA = D.olgun({ bas:.75, en:.86, cene:.12, uz:.1, yuz:{ kas:'#341E20', kalin:.05, goz:'#5A3A24' } }, {
  boy:.205, oran: D.beden.ERK, ten:['#D09A70','#70425A'],
  giysi:[{ renk:KZK, alt:-.3, kol:1.86, koluc:.07, yaka:'yuvarlak', bol:.6, kalin:.07 }],
  pantolon:{ renk:['#4A4660','#1C1A32'], boy:.94, kalin:.06 }, ayak:{ renk:['#5A3428','#24121C'], boy:.3 },
  kafaEk:(K,k) => { D.kulak(K,k,.9); D.burO(K,k,{ L:.16, r:.1, kemer:.04 });
    D.kep(K, SAC, { kal:.08, hat:[[-1.2,-.66],[-.4,-.52],[-.15,.08],[.08,.02],[.22,.1],[.36,.46],[1,.6]], yuz:[.95,.86,-.2] });
    D.biyik(K, SAC, [[.03,-.37,1.02,.8],[.18,-.39,1,.9],[.3,-.47,.95,.6]], .08); },
  ek: k => { D.bilek(k); D.kolMans(k,1.86,.1,KZK,.07); D.yakaH(k,KZK); D.paca(k,.94,['#5A567A','#24203E'],.05); } });
// kadro: { ben:'A', usta: USTA }
```
- Kafa: `en` genişlik, `uz` uzunluk, `cene` köşeli çene, `dar` sivri çene, `bas` ölçek. Yüz: `kas` `kalin` `goz` rengi, `kadin:1`, `yas:1` çizgiler, `kirli:.8` kirli sakal, `iz:1` yara izi.
- `beden`: `ERK` orta, `GENIS` iri, `UZUN` ince uzun, `KADN` kadın, `KAHR` kahraman.
- Saç ve yüz: `kep` saç kabuğu (`hat` alt sınır, `yuz` alın açıklığı), `tutam` tek tek tutam, `kure`+`topla` kıvırcık, `sakal`, `biyik`. Kıyafet: `dikYaka`, `bogaz`, `dugme`, `dikis`, `kemer`, `kabuk` (cep, önlük), `tunik`, `sandal`, `cizme`. Örnek kullanım `motor/kadro.js`.
- `giysi`: `alt` eteğin bittiği yer (−.3 kalça, −1.35 diz üstü palto, −3.2 ayak bileği), `kol` (0 kolsuz, .7 kısa, 1.86 bilek), `bol`, `yaka` (yuvarlak, u, v, dik, acik), `kalin`. Katman için diziye ekle. `alt` −.45'ten aşağıdaysa etek bacakla hareket eder; kalçayı geçmeyen tişört ve cekette `serbest:3` yaz, kumaş bacağı yakından izler.
- Kıyafet sade kalsın: bir ana renk, bir aksan, en çok bir ayırt edici parça.

## Poz
`S.kar(ad, { x, y, z, yaw, pitch, tilt, poz, ifade, bak:[x,y], agiz })`; yaw 0 kameraya, 3.14 sırtı dönük, artı = ekranın sağı. `bak` değerleri −1…1 arası: x artı = ekranın sağı, y artı = aşağı (el ve parmak yönleriyle aynı).
Hazır: dur, sakin, uzan, avuc, siper, sarkik, otur, comel, sus, sari, selam, dusun, it, gogus; döngüler `yuru(t*1.1)`, `kosu(t*1.7)`.

Kendi pozun, hazır bir pozun üstüne: `{ ...POZ.dur, SG:[.3,.4,1.9], eSG:'acik' }`
- `SL/SG` el hedefi, boyun köküne göre `[x, y (aşağı +), z (ileri)]`, birim U. G = kameraya bakarken ekranın sağındaki el. Kol boyu 2,1 U; daha uzağı isteme. Kahramanda ağız y −.6, göz −.9, alın −1.2 dolayındadır; el yüze gidiyorsa `--kareler` ile bak.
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
