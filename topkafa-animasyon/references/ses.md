# Ses

## Seslendirme
`python3 araclar/ses.py <is>`. Anahtar `ELEVENLABS_API_KEY` ortam değişkeninden okunur; dosyaya yazma. Değişmeyen satır yeniden üretilmez. Anlatıcı: tok, sakin, orta yaş erkek ya da kadın; fazla heyecanlı ses üslubu bozar. Ses klonunu yalnız sahibi isterse kullan. Kelime zamanları gelir gelmez `sahne.js` çapaları çalışır.

## Telaffuz
Üretilen anlatımı **dinlemeden** miksaja geçme. Sık çıkan kusurlar ve çözümleri (dinlenerek doğrulandı):

| Duyulan | Çözüm |
|---|---|
| dışardan, içerde (hece düşer) | `"oku": "… Dışarııdan."`, `"oku": "… içeri-de."` |
| rüzger (â kısa ve ince) | `"oku": "Rüz-gâar kapı çalamaz."` ya da `Rüzgyar mı?`; olmazsa başka tohum |
| "O, sendeydi" → "bo" | zamirden sonra virgül koyma: `O sendeydi.` |
| tamlama ortasında durak ("susan, küçük bir gezgin") | virgülü kaldır |
| "bi şey" | öncesine virgül: `unuttuğu, bir şey var` |
| cümle arasında nefes, yutulan ilk ses | aynı yazım, başka `tohum` |

- `oku`: seslendirmeye giden yazım; altyazı ve çapalar `metin`i kullanır, kelime sayısı aynı kalmalı. Bütün filmde geçen söz için dosya düzeyinde `"sozluk": {"rüzgâr": "rüz-gâar"}`.
- `python3 araclar/ses.py <is> --dene 6 4` altıncı satırı dört tohumla okutur; iyisinin numarasını satıra `"tohum": 102` diye yaz.
- "-ecek" eklerinin "ezilicek" gibi daralması doğaldır, düzeltme.
- Render sonrası bir satırı yenilersen `sonra` değerini aradaki fark kadar değiştir: sonraki satırlar kaymaz, yalnız o satırın planları yeniden render edilir.

## miks.json
```json
{ "sure": 50.2,
  "muzik": { "kok": 36, "tempo": 80, "bolumler": [[0,"gerilim",1], ["3-.1","huzun",.9], ["5","sus",0]] },
  "ortam": [[0, "2-.1", "sualti", -8]],
  "efekt": [["6:kestirerek+.15", "balta", 0], ["6:yıl+.3", "can", -15, 0, 7]] }
```
`sure`, `sahne.js` içindeki `bitis` ile aynı olmalı. Efekt: `[an, tür, dB, pan −1..1, yarım ses perde]`.
- Müzik modları: gerilim, merak, nabiz, huzun, acilis, sus. Bölüm değişimini plan kesmesine koy. **Sessizlik** en güçlü araçtır: kapı çalınmadan, ışık sönünce, şakadan hemen önce `sus`.
- Ortam: ruzgar, firtina, sualti, ugultu, kan, ates, sehir, uzay.
- Efekt: darbe, alt, suzul, suzul_uzun, yuksel, pat, tik, kapi, kapi_metal, kapak, cam, tas, kum, kabarcik, buhar, metal, halat, balta, sap, surt, adim, isirik, yudum, yut, jole, kalp, can, kibar, bip, telsiz, telefon, robot, kivilcim, kes, ac, kesik.

## Denge
Film başına 33–50 efekt. Kesmelerin üçte ikisinde bir ses olsun, hepsinde değil. Geniş plana `suzul_uzun` ya da `alt`, sayı rozetine `pat`/`darbe`, görülen her temasa kendi sesi. Çıktı −15 LUFS, tepe −1,5 dBTP.

Seviyeler elle değil **hedefle** ayarlanır (`muzik.py` içinde `DENGE`, anlatıma göre dB):

| | konuşmada | boşlukta |
|---|---|---|
| müzik | −24 | −14 |
| ortam | −25 | −21 |

Filme özel sapma: `miks.json` içine `"denge": {"konusma": -26}`. Referansta anlatım hep önde ve kurudur; müzik iki satır arasında öne çıkar.
- **Müziği sık sık kes.** Çocuğun ya da başka birinin repliği, kuru espri ("Ve sen, ekmek bekliyorsun"), son sorudan önceki an `sus` olsun; film başına 3–5 kez, 1–3 sn. Ölü boşluk olmasın diye ortam sürsün.
- Geçiş vızıltısı ve kabarcık geride kalır (`KIRP`); kapı, fren, darbe, çatlak gibi gerçek temaslar 0…+3 dB yazılabilir. Islık gibi duyulan `metal`i −15'in üstüne çıkarma.
- Tıkırtılı efekti (ates, tas, tik) anlatımın altında art arda dizme; ritim gibi duyulur.
- Görülen vuruşla sesi aynı çapaya bağla; ses görüntüden önce gelmesin. Önemli vuruşu kelimenin üstüne değil hemen ardına koy.
- `python3 araclar/muzik.py <is> --denet` konuşma ve boşluk seviyelerini, müziksiz süreyi ve her satırdaki farkı yazar; 9 dB altında kalan satırda o bölümün efektini kıs.

## Dinleyerek denetim
`node araclar/dinle.mjs <is> --model <sesi duyabilen model>` anlatımı, miksi ve kareleri gerçekten duyan bir modele verir: `telaffuz`, `miks`, `izle` raporları `<is>/_render/denetim/` içine düşer. `--tur miks --referans ornek.mp3` ile referansla karşılaştırır, `--tur dene` `ses.py --dene` okumalarını puanlar. Codex CLI kurulu ve oturumu açık olmalı; yoksa dosyaları kullanıcıya dinlet. Rapordaki her düzeltmeyi uygula, yeniden dinlet, puan düşerse geri al. `--tur gorsel` her plandan bir kare alır ve derinlik, uzaklık pusu, malzeme, ışık, su yansıması, odak ve çizim hatalarını puanlar; önce `render.mjs` çalışmış olmalı.
