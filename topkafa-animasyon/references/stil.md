# Üslup: ölçülen değerler ve kurallar

Kaynak: iki referans video (21 dk + daha uzun bir bölüm). Birincisi rea-video ile kare kare ölçüldü (759 plan), ikisi de baştan sona izlendi.

## Kurgu
- Ortalama plan **1,67 sn**, ortanca 1,4 sn. Planların %31'i 1 sn'den kısa, %11'i 3 sn'den uzun. Geçiş: düz kesme. Bölüm başı ve sonunda göz kapağı biçiminde açılma-kapanma (`FX.gozKapagi`).
- Ölçek zıplar: uçsuz genel plan → aşırı yakın → omuz üstü. Aynı ölçek iki kez üst üste gelmez.
- Her 8–12 planda bir **grafik ek kare**: tek renk zemin + hız çizgisi (2–3 kare, 0,07–0,1 sn), lacivert üstüne ince çizgi şema, ya da siluet.
- Sayı rozeti: `72`, `33 km`, `1854`. Kalın dar yazı, krem dolgu, koyu lacivert kontur, −3…−5° eğik. Ekranda alt yazı akmaz; yalnız anahtar sayı ve ad görünür.

## Çizgi
- Dış hat 1080p'de 5–7 px, koyu lacivert (`#14122E`), saf siyah değil. İç çizgiler 1,5–3 px ve **seyrek**: kumaş kırığı, dirsek, taş derzi.
- Kahraman daha kalın, arka plan daha ince. Uzaktaki nesnede çizgi sise karışır.

## Işık
- İki ton + dar geçiş. **Yüzü ikiye bölen sert gölge sınırı** üslubun imzasıdır: ışığı yandan ve alçak ver (`yon: [.95, .35, .15]`).
- Gölge siyah değil, renklidir: çivit `#2A2A7A`, mor `#5A2A7A`. Isı karşıtlığı: sıcak ışık + soğuk gölge ya da tersi.
- Öznenin bir kenarında 3 px krem kenar ışığı (`S.kenar`), koyu zeminde şarttır.
- Yerde temas gölgesi, köşelerde ortam kapanması, huzme, havada toz: hepsi derinlik içindir.

- Işık **hacimlidir**: kapı, pencere, far ve lamba havada görünür demet bırakır, yüzün ışıklı yanına yumuşak bir parlama verir (`S.hacim`).

## Malzeme
Renk bloğu ve kontur çizgi filmdir; yüzeyin ışığa tepkisi gerçektir. Metal, taş, tahta, deri, kumaş, cam ve ten aynı ışıkta **farklı** parlamalıdır. Yakından bakınca çizik, aşınma ve doku görünür, genel planda kaybolur. Hangi parçaya hangi yüzey: `references/mekan.md`, "Yüzeyler".

## Derinlik
1. Ön: bulanık, kısmen kadraj dışı nesne ya da omuz. 2. Orta: net özne. 3. Arka: en az iki katman. 4. Ufuk: sırt, kent ya da bulut kütlesi.
- **Hava:** uzaklaştıkça karşıtlık ve doygunluk düşer, renk mavi-griye kayar. Uzak ile yakın aynı netlikteyse mekân maket gibi durur.
- **Mercek:** geniş diyafram. Odak kahramanın gözünde, arka ve ön plan uzaklığına göre bulanık. Geniş mercek (fov 54–66), yüz yakınında 42–50.
- **Su** mavi boya değildir: çevresini yansıtır, dalgada bozulur.

## Renk
Bir perde = bir palet. İki komşu perde birbirine benzemez. Zemin 2–3 yakın ton; kahramanın yeşil tişörtü ve krem kafası karede en doygun ve en açık leke olarak kalır.

| Ruh | Zemin / gölge | Işık | Vurgu |
|---|---|---|---|
| derinlik, uzay, gece | `#101440` `#2A2C7A` | `#CFE0FF` | `#5FD0E0` |
| felaket, gün batımı | `#5A1E3A` `#3A1A4A` | `#FF8A3A` | `#FFD24A` |
| beden, tehlike | `#4A0E34` `#8E1C3C` | `#FFD9C8` | `#B8F06A` |
| oda, anı | `#7A4A4A` `#4A2E5A` | `#FFE2A0` | `#4AB88A` |
| kurum, laboratuvar | `#2C2E6E` `#8E92C8` | `#F4F2FF` | `#FF5A4A` |

## Yasaklar
Fotoğraftan alınmış doku, her malzemede aynı plastik parlama, mavi boyalı su, saf siyah gölge, düz renk boş arka plan, simetrik ayakta duruş, göz hizasında ortalanmış art arda planlar, sallanan kukla kolu, zıplayan yazı animasyonu.
