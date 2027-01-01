---
name: topkafa-animasyon
description: Yuvarlak kafalı, saf yüzlü kahramanın başına gelen olayları ikinci tekil şahısla ("sen") anlatan, boyama dokulu üç boyutlu çizgi-film üslubunda (kalın mürekkep hattı, sert yarı-ışık, çivit gölge, eğik kamera, hızlı kesme) baştan sona Türkçe video üretir - senaryo, seslendirme, sahneler, müzik ve efekt, 1440p render. Kullanıcı "topkafa", "bu stilde video", "mik1/mik2 gibi", "referans videolardaki gibi animasyon", "şöyle olsaydı / bilim / tarih / hayatta kalma anlatımı animasyon" dediğinde ya da bu üslupta yeni konu, yeni mekân, yeni sahne istediğinde kullan.
---

# Topkafa animasyon

Tamamı kodla üretilen film: karakter, mekân, ışık, müzik ve efekt bu klasördeki motorda. Yalnız seslendirme dışarıdan (ElevenLabs) gelir. İki referans videonun ölçülen üslubu `references/stil.md` içindedir; **yeni film yazmadan önce onu, sonra işine göre diğer kaynakları oku.**

| Kaynak | Ne zaman |
|---|---|
| `references/stil.md` | her zaman: çizgi, ışık, renk, kurgu ölçüleri ve yasaklar |
| `references/senaryo.md` | metin yazarken: yapı, ritim, sayı doğrulama |
| `references/kamera.md` | plan listesi çıkarırken: 16 hazır plan ve kamera değerleri |
| `references/karakter.md` | karakter, poz, el, ifade, hareket yazarken |
| `references/mekan.md` | dekor, ışık, gök, palet kurarken |
| `references/motor.md` | `sahne.js` yazarken: bütün çağrılar |
| `references/ses.md` | seslendirme, müzik, efekt |

## Kadro

On üç hazır karakter, 15–30 yaş izleyiciye göre çizildi: yetişkin oranlar, ölçülü yüzler, sade ve belirgin renkli kıyafetler.

- **Üç Tel** (`kadro: { ben: 'A' }`, `gorseller/kahramanlar.jpg`), baş kahraman: kel, tepesinde ifadesine göre şekil değiştiren üç tel saç, yeşil tişört, mor pantolon, sarı iş botu. Kullanıcı başkasını istemedikçe filmlerin kahramanı odur.
- **Bulut** (`'B'`), ikinci kahraman: dağınık koyu tutam saç, lacivert ceket, kırmızı spor ayakkabı.
- **Yan kadro** (`gorseller/yan-kadro.jpg`): `KAPTAN GENC OTIS FIRINCI KAZICI GOKBILIMCI`. **Halk** (`gorseller/halk.jpg`): `HALK1`…`HALK5`. Hepsi bir arada: `gorseller/kadro.jpg`.

Yeni yan kişi gerekiyorsa önce bunlardan birini kullan, olmuyorsa aynı parçalarla kur (`references/karakter.md`, "Yeni yan kişi").

## Beş hazır referans film

Her biri ayrı konu, mekân ve palettir; `video.mp4` sonucu, `pafta.jpg` her planın başı–ortası–sonu (soldaki sayı plan sırası), `sahne.js` bütün planların kodudur. Önce paftaya bak. Yeni filmde **en yakın olanı aç, planlarını örnek al.**

| Klasör | Konu ve mekân | Palet | Buradan alınacaklar |
|---|---|---|---|
| `ornekler/01-mariana-cukuru` | denizaltı kabini, okyanus dibi | çivit, camgöbeği, sarı | kapalı kabin, gösterge panosu, lomboz, yaratık, el-nesne teması |
| `ornekler/02-pompeii` | antik sokak, fırın, yanardağ | kor turuncu, mor gölge | kalabalık, koşu, iki kişinin teması, yıkım, duman |
| `ornekler/03-mars` | Mars yüzeyi, üs içi | pas, turkuaz, mavi batış | uzay giysisi, geniş boşluk, araç, sinyal şeması |
| `ornekler/04-damarin-icinde` | damar içi, hücreler | kızıl, erik, asit yeşili | organik ve biçim değiştiren nesne, avuçta nesne, fırlatma |
| `ornekler/05-karanlik-sehir` | asansör, kuyu, kent, 1854 sergisi | acil kırmızısı, çivit, altın | gece kenti, elektrik kesintisi, el ele iki kişi, Samanyolu, dönem sahnesi |

## İş akışı

Komutlar bu skill klasöründen çalışır. Gerekenler: Node ≥ 18 + Playwright Chromium, ffmpeg, Python ≥ 3.10 + `numpy scipy`.

1. **Konu ve metin.** `cp -r sablon <is-klasoru>`. `senaryo.json` içine 9–11 satır yaz (`references/senaryo.md`). Sayı ve tarihleri kaynaktan doğrula, doğrulayamadığını kullanıcıya söyle.
2. **Seslendirme.** `python3 araclar/ses.py <is>` → `ses.json` (kelime zamanları) + `anlatim.wav`. Dinle ve telaffuzu düzelt (`references/ses.md`, "Telaffuz"). Taslakta ücret harcamamak için `--sessiz`.
3. **Plan listesi.** Her satıra 2–4 plan, kesmeler kelimelere bağlı (`on: '6:kestirerek-.1'`). Ortalama 1,7 sn. Önce liste: *ölçek, açı, kim ne yapıyor, hangi kelimede ne değişiyor*.
4. **Sahne kodu.** `sahne.js`: `kadro`, `esya`, `setler`, `planlar`.
5. **Bakarak düzelt.** `node araclar/render.mjs <is> --plankare` bütün planların tek paftasını `<is>/_render/pafta.jpg` olarak verir. Paftayı gerçekten aç ve incele. Sorunlu planın hareketini sık kareyle denetle: `--kareler 12.1,12.2,12.3,…`.
6. **Ses.** `miks.json` yaz, `python3 araclar/muzik.py <is>` → `ses.m4a` (−15 LUFS). `--denet` ile dengeyi ölç, `node araclar/dinle.mjs <is>` ile dinlet (`references/ses.md`); render sonrası `--tur gorsel,izle` ile görüntüyü de denetlet.
7. **Render.** `node araclar/render.mjs <is> --isci 3` → `video.mp4`, 2560×1440. Başka boy: `--kalite 1080` (taslak, en hızlısı) ya da `--kalite 2160` (4K). 50 sn film dört çekirdekte (ekran kartsız) 1440p'de yaklaşık 35 dakika sürer; arka planda çalıştır, `--isci` sayısını çekirdek sayısından bir eksik tut. Yarıda kesilirse `--devam`. Sonradan düzelen planları tek başına yenile: `--planlar 7,12`.

## Teslimden önce her planda bak

- Omuz, dirsek, bilek kesintisiz mi? El, tuttuğu şeye **değiyor** mu? Bardak, sap, kulp: `{ kavra: r }` + `tut()` (`references/karakter.md`, "Nesne tutma"); gözle tahmin etme.
- Karakter kazık gibi mi duruyor? Ağırlık tek bacakta, omuz ve leğen ters eğik, iki kol farklı yükseklikte olmalı.
- Jestin hazırlığı, taşması ve sönmesi var mı? Planın başı, ortası ve sonu yan yana konduğunda siluet değişmeli; değişmiyorsa `oyna()` ile en az üç anahtar yaz.
- Derinlik katmanları var mı: önde bulanık bir şey, ortada net özne, arkada dekor, ufukta pusa karışan kütle?
- Metal, taş, tahta, kumaş ve ten birbirinden ayrılıyor mu? Hepsi aynı parlıyorsa `yz(...)` eksiktir.
- Odak gözde mi? Su çevresini yansıtıyor mu? Işık demeti görünüyor ama yüzü patlatmıyor mu?
- Yüz yarı ışıkta mı, saç ve kafa zeminden ayrılıyor mu (krem kenar ışığı)?
- Kare köşelerinde boş siyah alan, içinden görünen duvar, kesilmiş baş var mı?
- Arka arkaya iki plan aynı ölçek ve açıdaysa birini değiştir.

## Uyarı

Karakterlerin hepsi bu skill için tasarlandı; referans kanalın karakterini isim ya da görünüşüyle kopyalama. Font ve three.js lisansları `motor/LISANSLAR.md` içindedir.
